// Post-processing for Medium/High/Ultra graphics, written against core three.js (the vendored r160 build has no
// EffectComposer). Pipeline per frame (quality table: VG.Render.PRESETS):
//   world  -> rtScene (HDR, depth texture, MSAA)            [scene fog thinned: the rest is done here]
//   gun    -> rtVM    (HDR, transparent, own depth) so world effects never see or smear it
//   depth  -> rtAO    (half res, depth-plane SSAO)
//   vol    -> rtVol   (High 1/4, Ultra 1/2 res): raymarched fog lit by the sun through the shadow map, plus light
//             cones of street lamps / spot lights; blue-noise jittered and blended with last frame (reprojected)
//   ssr    -> rtSSR   (High/Ultra, half res): screen-space reflections on water (the sea marks its pixels with
//             alpha 0.5 in rtScene); a ray from each water pixel marched through the depth buffer
//   atmos  -> rtWorld (full res): AO (depth-aware upsample on High+), wet-street reflection (render.js mirror),
//             water reflections (ssr), aerial perspective (distance desaturation, Medium+),
//             volumetric light, height fog with sun inscatter
//   lum    -> 64² -> 16² -> 4² -> 1² log luminance, adapted over time (auto exposure, eye adaptation)
//   bloom  -> soft-knee bright pass, then Medium: separable blur (quarter res); High/Ultra: dual-filter mip chain
//             (4-5 levels down to 1/64, tent upsample), Ultra: lens dirt lit by the widest level
//   shafts -> sky mask around the sun -> two radial blurs (quarter res), only when the sun is near the screen
//   final  -> camera motion blur (world only), sharpen, composite gun, bloom, shafts, ADS blur, exposure, ACES,
//             white balance / grade (VG.Post.setGrade), campaign grade (PP.u.sat/sepia/...), vignette, CA, grain
// Low graphics never touches this file: the game renders straight to the canvas as before.
(function () {
  const VG = window.VG = window.VG || {};
  const PP = VG.Post = { active: false };
  let renderer = null, rtScene, rtVM, rtAO, rtWorld, rtBright, rtBlurA, rtBlurB, rtWideA, rtWideB, rtShA, rtShB, rtL = [], rtAd = [], rtMip = [], rtUp = [], rtVol = [], rtSSR = null, volPing = 0, volHist = false, frameN = 0, dirtTex = null,
    quad, cam, mats = {}, quality = -1, Q = null, adPing = 0, aeReset = true, lastT = 0, lastScene = null, errLogged = false;
  const size = new THREE.Vector2();

  const FALLBACK = [{}, { msaa: 2, aoSamples: 7, aoStr: 1.3, fog: true, shafts: true, shaftSamples: 20, ae: true, mb: 0, sharpen: 0 },
    { msaa: 4, aoSamples: 12, aoStr: 1.6, fog: true, shafts: true, shaftSamples: 28, ae: true, mb: 8, sharpen: 0.18 },
    { msaa: 4, aoSamples: 16, aoStr: 1.7, bloomHalf: true, fog: true, shafts: true, shaftSamples: 40, ae: true, mb: 12, sharpen: 0.26 }];
  function presetFor(q) { return (VG.Render && VG.Render.preset) ? VG.Render.preset(q) : FALLBACK[q]; }
  PP.stats = { passes: 0, vol: false, mips: 0 };

  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const COMMON = `
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  `;

  // Alchemy-style AO: view-space positions from depth, normals from screen derivatives, occlusion = how much
  // nearby geometry rises above the surface's hemisphere. Flat ground stays clean; corners and contacts darken.
  const SSAO = COMMON + `
    uniform sampler2D tDepth; uniform vec2 res, projXY; uniform float cNear, cFar, focal, radius, strength;
    float lin(float d) { return cNear * cFar / (cFar - d * (cFar - cNear)); }
    vec3 vpos(vec2 uv) { float z = lin(texture2D(tDepth, uv).x); return vec3((uv * 2.0 - 1.0) * z / projXY, -z); }
    void main() {
      vec3 P = vpos(vUv);
      if (-P.z > 140.0) { gl_FragColor = vec4(1.0); return; }
      vec3 N = normalize(cross(dFdx(P), dFdy(P)));
      if (dot(N, P) > 0.0) N = -N;
      vec2 px = 1.0 / res;
      float rpx = clamp(radius * focal / -P.z, 4.0, 90.0);
      float ang = hash(gl_FragCoord.xy) * 6.2831, jit = hash(gl_FragCoord.yx + 7.0);
      float occ = 0.0, r2 = radius * radius;
      for (int i = 0; i < SAMPLES; i++) {
        float fi = float(i);
        float a = ang + fi * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * rpx * (0.15 + 0.85 * fract(fi * 0.618 + jit));
        vec3 v = vpos(vUv + o * px) - P;
        float vv = dot(v, v);
        occ += max(0.0, dot(v, N) - 0.03 - 0.004 * -P.z) / (vv + 0.08) * (1.0 - smoothstep(r2, r2 * 4.0, vv));
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - strength * 0.75 * occ / float(SAMPLES), 0.0, 1.0)), 1.0);
    }`;

  // World pass: AO, puddle reflections and aerial perspective. Height fog: density a*exp(-f*y), integrated
  // analytically along the view ray; inscatter = fog colour + sun colour shaped by a Henyey-Greenstein lobe,
  // so the haze glows warm toward the sun and is thickest near the ground.
  const ATMOS = COMMON + `
    uniform sampler2D tScene, tDepth, tAO, tRefl, tVol, tSSR; uniform vec2 aoTexel; uniform float useVol, useSSR, cNear, cFar;
    uniform mat4 invVP, reflVP; uniform vec3 camPos, fogCol, sunDir, sunCol;
    uniform float useAO, fogA, fogF, fogSky, linNear, linFar, linGlow, sunGlow, useRefl, groundY, wet, time, apK, apAmt;
    float linZ(float d) { return cNear * cFar / (cFar - d * (cFar - cNear)); }
    float aoAt(vec2 uv) {
      if (useAO < 0.5) return 1.0;
      vec2 t = aoTexel;
      #ifdef AO_BI
      // depth-aware: half-res AO taps across a depth edge (a wall in front of the street) are ignored
      float zc = linZ(texture2D(tDepth, uv).x), s = 0.0, w = 0.0;
      for (int i = 0; i < 5; i++) {
        vec2 o = i == 0 ? vec2(0.0) : vec2(i == 1 || i == 3 ? t.x : -t.x, i < 3 ? t.y : -t.y);
        float wi = exp(-abs(linZ(texture2D(tDepth, uv + o).x) - zc) / max(zc, 0.1) * 35.0) + 1e-4;
        s += texture2D(tAO, uv + o).r * wi; w += wi;
      }
      return s / w;
      #endif
      return 0.25 * (texture2D(tAO, uv + vec2(t.x, t.y)).r + texture2D(tAO, uv + vec2(-t.x, t.y)).r +
                     texture2D(tAO, uv + vec2(t.x, -t.y)).r + texture2D(tAO, uv + vec2(-t.x, -t.y)).r);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      vec3 col = texture2D(tScene, vUv).rgb;
      vec4 wp = invVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec3 P = wp.xyz / wp.w, V = P - camPos;
      float dist = length(V);
      vec3 dir = V / max(dist, 1e-4);
      bool sky = d >= 0.99999;
      if (!sky) col *= aoAt(vUv);
      if (useSSR > 0.5 && !sky) { vec4 r = texture2D(tSSR, vUv); col = col * (1.0 - r.a) + r.rgb; }
      if (useVol > 0.5) col += texture2D(tVol, vUv).rgb;
      // wet street: mirror image where the depth buffer says "ground plane"
      if (useRefl > 0.5 && !sky && abs(P.y - groundY) < 0.035 && dist < 160.0) {
        float puddle = smoothstep(0.38, 0.62, vnoise(P.xz * 0.21) * 0.7 + vnoise(P.xz * 0.9) * 0.3);
        vec2 rip = (vec2(vnoise(P.xz * 6.0 + time), vnoise(P.xz * 6.0 - time + 9.0)) - 0.5) * 0.006 * (1.0 - puddle * 0.7);
        vec4 rc = reflVP * vec4(P, 1.0);
        vec2 ruv = rc.xy / rc.w * 0.5 + 0.5 + rip;
        if (rc.w > 0.0 && ruv.x > 0.0 && ruv.x < 1.0 && ruv.y > 0.0 && ruv.y < 1.0) {
          float cosV = clamp(-dir.y, 0.0, 1.0);
          float F = 0.03 + 0.97 * pow(1.0 - cosV, 5.0);
          float k = clamp(F * wet * mix(0.35, 1.0, puddle) * 1.25, 0.0, 0.92);
          vec3 r = texture2D(tRefl, ruv).rgb;
          col = mix(col, r, k);
        }
      }
      // aerial perspective: far surfaces lose saturation toward the sky's hue before the haze covers them (depth
      // reads even in clear air: green hills turn blue-grey, a sunset city turns amber)
      if (apAmt > 0.0 && !sky) {
        float ap = (1.0 - exp(-dist * apK)) * apAmt;
        vec3 lw = vec3(0.2126, 0.7152, 0.0722);
        col = mix(col, dot(col, lw) * fogCol / max(dot(fogCol, lw), 1e-4), ap);
      }
      float cosT = dot(dir, sunDir);
      float hg = 0.0144 / pow(1.0 + 0.7225 - 1.7 * cosT, 1.5); // HG g=0.85, scaled (peak ~1.6)
      vec3 inscat = fogCol + sunCol * (hg * sunGlow + 0.06 * sunGlow);
      if (fogA > 0.0) {
        float tau;
        float cy = camPos.y;
        if (sky) {
          tau = fogA * exp(-fogF * cy) / (fogF * max(dir.y, 0.015));
        } else {
          float dy = V.y;
          float h = abs(fogF * dy) > 1e-3 ? (1.0 - exp(-fogF * dy)) / (fogF * dy) : 1.0;
          tau = fogA * exp(-fogF * cy) * dist * h;
        }
        float fa = 1.0 - exp(-tau);
        if (sky) fa *= fogSky;
        col = mix(col, inscat, fa);
      }
      if (linGlow > 0.0) { // linear scene fog (campaign): no extra extinction, just the light in the haze
        float fl = sky ? 1.0 : clamp((dist - linNear) / max(linFar - linNear, 1.0), 0.0, 1.0);
        col += sunCol * hg * linGlow * fl;
      }
      gl_FragColor = vec4(col, 1.0);
    }`;

  // Volumetric light: march from the camera through height fog (density * noise), in-scattering sunlight where the
  // shadow map says it is lit (Henyey-Greenstein, forward lobe) and the light of up to 8 cones (lamps, spot lights).
  // Step offsets follow interleaved gradient noise rotated per frame; the result is blended with last frame's,
  // fetched where the ray's end point was on screen (reprojection), so 8 steps look like ~40.
  const VOL = COMMON + `
    #include <packing>
    uniform sampler2D tDepth, tHist, tShadow, tNoise;
    uniform mat4 invVP, prevVP, shadowM;
    uniform vec3 camPos, sunDir, sunCol, ambCol;
    uniform float useShadow, dens, far, frame, hist, time, coneN;
    uniform vec4 coneP[8], coneD[8]; uniform vec3 coneC[8];
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      vec4 wp = invVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec3 P = wp.xyz / wp.w, V = P - camPos;
      float dist = length(V);
      vec3 dir = V / max(dist, 1e-4);
      float tmax = d >= 0.99999 ? far : min(dist, far);
      float j = fract(ign(gl_FragCoord.xy) + frame * 0.618034);
      float dt = tmax / float(STEPS);
      float cosT = dot(dir, sunDir);
      float hg = 0.0557 / pow(1.3025 - 1.1 * cosT, 1.5); // HG g = 0.55, / 4 pi
      vec3 sunL = sunCol * hg, acc = vec3(0.0);
      float T = 1.0;
      for (int i = 0; i < STEPS; i++) {
        float t = (float(i) + j) * dt;
        vec3 p = camPos + dir * t;
        float n = texture2D(tNoise, p.xz * 0.031 + p.y * 0.021 + time * vec2(0.011, 0.005)).g;
        float sig = dens * exp(-max(p.y, 0.0) * 0.05) * (0.35 + 1.3 * n);
        float lit = 1.0;
        if (useShadow > 0.5) {
          vec4 sc = shadowM * vec4(p, 1.0); sc.xyz /= sc.w;
          if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0)
            lit = step(sc.z - 0.0015, unpackRGBAToDepth(texture2D(tShadow, sc.xy)));
        }
        vec3 Ls = sunL * lit + ambCol;
        for (int k = 0; k < 8; k++) {
          if (float(k) >= coneN) break;
          vec3 q = p - coneP[k].xyz;
          float l2 = dot(q, q) + 0.05;
          float c = dot(q, coneD[k].xyz) * inversesqrt(l2);
          float cone = smoothstep(coneP[k].w, mix(coneP[k].w, 1.0, 0.35), c);
          Ls += coneC[k] * coneD[k].w * (cone * 9.0 + 0.5) / (1.0 + l2 * 0.3);
        }
        acc += T * Ls * sig * dt;
        T *= exp(-sig * dt);
      }
      if (hist > 0.5) {
        vec4 pc = prevVP * vec4(camPos + dir * tmax, 1.0);
        vec2 puv = pc.xy / pc.w * 0.5 + 0.5;
        if (pc.w > 0.0 && puv.x > 0.0 && puv.x < 1.0 && puv.y > 0.0 && puv.y < 1.0) {
          vec3 h = texture2D(tHist, puv).rgb;
          acc = mix(acc, min(h, acc * 3.0 + 0.02), 0.75); // clamp: history can't hold light that is gone
        }
      }
      gl_FragColor = vec4(acc, 1.0);
    }`;

  // Screen-space reflections on water (High/Ultra, half resolution). Water pixels carry alpha 0.5 in the scene
  // target (VG.Water writes it while PP.ssr is on); a ray reflected off a gently rippled up-normal is marched in
  // growing world-space steps, each step projected to the screen and compared with the depth buffer, then refined
  // by bisection. Output is premultiplied: rgb = reflected colour x weight, a = weight (Fresnel, confidence, fades).
  const SSR = COMMON + `
    uniform sampler2D tScene, tDepth, tNoise; uniform mat4 invVP, VP;
    uniform vec3 camPos; uniform float cNear, cFar, waterY, time, grow, strength;
    float linZ(float d) { return cNear * cFar / (cFar - d * (cFar - cNear)); }
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      vec4 sc = texture2D(tScene, vUv);
      float wm = 1.0 - smoothstep(0.03, 0.12, abs(sc.a - 0.5)); // only the water's marker (leaf edges also write alpha < 1)
      float d = texture2D(tDepth, vUv).x;
      gl_FragColor = vec4(0.0);
      if (wm < 0.01 || d >= 0.99999) return;
      vec4 wp = invVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      vec3 P = wp.xyz / wp.w;
      if (abs(P.y - waterY) > 1.5) return;
      vec3 V = P - camPos;
      float dist = length(V);
      V /= max(dist, 1e-4);
      if (V.y > -0.002) return; // looking at the surface from below
      vec2 n = texture2D(tNoise, P.xz * 0.045 + time * vec2(0.013, 0.008)).rg - 0.5;
      n += (texture2D(tNoise, P.xz * 0.19 - time * vec2(0.011, 0.021)).ba - 0.5) * 0.6;
      float rip = 0.07 * (1.0 - 0.6 * smoothstep(30.0, 250.0, dist));
      vec3 N = normalize(vec3(n.x * rip, 1.0, n.y * rip));
      vec3 R = reflect(V, N);
      R.y = max(R.y, 0.002);
      float t = (0.5 + dist * 0.008) * (1.0 + 0.35 * ign(gl_FragCoord.xy)), t0 = 0.0;
      vec2 huv = vec2(0.0); float hit = 0.0;
      for (int i = 0; i < STEPS; i++) {
        vec4 c = VP * vec4(P + R * t, 1.0);
        if (c.w <= cNear) break;
        vec2 uv = c.xy / c.w * 0.5 + 0.5;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
        float diff = c.w - linZ(texture2D(tDepth, uv).x);
        if (diff > 0.0 && diff < (t - t0) * 1.6 + 0.4) {
          float a = t0, b = t; // bisection between the last step in front and this one behind
          for (int k = 0; k < 4; k++) {
            float m = 0.5 * (a + b);
            vec4 cm = VP * vec4(P + R * m, 1.0);
            vec2 um = cm.xy / cm.w * 0.5 + 0.5;
            if (cm.w - linZ(texture2D(tDepth, um).x) > 0.0) { b = m; uv = um; } else a = m;
          }
          huv = uv; hit = 1.0; t = b;
          break;
        }
        t0 = t; t *= grow;
      }
      if (hit < 0.5) return;
      float hd = texture2D(tDepth, huv).x;
      if (hd >= 0.99999) return;
      vec2 e = smoothstep(0.0, 0.08, huv) * (1.0 - smoothstep(0.92, 1.0, huv));
      float cosV = clamp(dot(-V, N), 0.0, 1.0);
      float F = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
      float w = wm * e.x * e.y * (1.0 - smoothstep(120.0, 260.0, t)) * clamp(F * 1.6, 0.0, 1.0) * strength;
      vec3 rc = min(texture2D(tScene, huv).rgb, vec3(30.0));
      gl_FragColor = vec4(rc * w, w);
    }`;

  // dual-filter (Kawase) bloom: 5-tap down, 8-tap tent up added to the level above
  const KDOWN = COMMON + `
    uniform sampler2D tIn; uniform vec2 hp;
    void main() {
      vec3 c = texture2D(tIn, vUv).rgb * 4.0;
      c += texture2D(tIn, vUv - hp).rgb + texture2D(tIn, vUv + hp).rgb;
      c += texture2D(tIn, vUv + vec2(hp.x, -hp.y)).rgb + texture2D(tIn, vUv - vec2(hp.x, -hp.y)).rgb;
      gl_FragColor = vec4(c * 0.125, 1.0);
    }`;
  const KUP = COMMON + `
    uniform sampler2D tIn, tCur; uniform vec2 hp; uniform float curW;
    void main() {
      vec3 c = texture2D(tIn, vUv + vec2(-hp.x * 2.0, 0.0)).rgb + texture2D(tIn, vUv + vec2(hp.x * 2.0, 0.0)).rgb;
      c += texture2D(tIn, vUv + vec2(0.0, hp.y * 2.0)).rgb + texture2D(tIn, vUv + vec2(0.0, -hp.y * 2.0)).rgb;
      c += (texture2D(tIn, vUv + hp).rgb + texture2D(tIn, vUv - hp).rgb + texture2D(tIn, vUv + vec2(hp.x, -hp.y)).rgb + texture2D(tIn, vUv - vec2(hp.x, -hp.y)).rgb) * 2.0;
      gl_FragColor = vec4(c / 12.0 + texture2D(tCur, vUv).rgb * curW, 1.0);
    }`;

  // log-luminance of the world, centre weighted (an eye looks at the middle of the screen)
  const LUM0 = COMMON + `
    uniform sampler2D tIn; uniform vec2 cell;
    void main() {
      float s = 0.0, w = 0.0;
      for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
        vec2 uv = vUv + (vec2(float(x), float(y)) - 1.0) * cell * 0.33;
        vec3 c = texture2D(tIn, uv).rgb;
        s += log(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4));
        w += 1.0;
      }
      float cw = 1.0 - 0.6 * smoothstep(0.1, 0.7, length(vUv - 0.5));
      gl_FragColor = vec4(s / w * cw, cw, 0.0, 1.0);
    }`;
  const DOWN4 = COMMON + `
    uniform sampler2D tIn; uniform vec2 texel;
    void main() {
      vec4 s = vec4(0.0);
      for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += texture2D(tIn, vUv + (vec2(float(x), float(y)) - 1.5) * texel);
      gl_FragColor = s / 16.0;
    }`;
  const ADAPT = COMMON + `
    uniform sampler2D tPrev, tCur; uniform float dt, reset;
    void main() {
      vec4 c = texture2D(tCur, vec2(0.5));
      float cur = c.x / max(c.y, 1e-4);
      float prev = texture2D(tPrev, vec2(0.5)).x;
      // eyes open up slowly in the dark, close faster in the light
      float k = reset > 0.5 ? 1.0 : 1.0 - exp(-dt * (cur > prev ? 2.6 : 1.3));
      gl_FragColor = vec4(mix(prev, cur, k), 0.0, 0.0, 1.0);
    }`;
  const EYE = `
    uniform sampler2D tAdapt; uniform float useAE, aeKey, aeStr, aeMin, aeMax;
    float eye() {
      if (useAE < 0.5) return 1.0;
      float L = exp(texture2D(tAdapt, vec2(0.5)).x);
      return clamp(pow(aeKey / max(L, 1e-4), aeStr), aeMin, aeMax);
    }`;

  const BRIGHT = COMMON + EYE + `
    uniform sampler2D tScene, tVM; uniform float threshold, exposure;
    void main() {
      vec4 v = texture2D(tVM, vUv);
      vec3 c = (texture2D(tScene, vUv).rgb * (1.0 - v.a) + v.rgb) * exposure * eye();
      c = min(c, vec3(60.0)); // no single-pixel fireflies
      float l = max(c.r, max(c.g, c.b)), knee = threshold * 0.25;
      float rq = clamp(l - threshold + knee, 0.0, 2.0 * knee); rq = rq * rq / (4.0 * knee + 1e-4);
      gl_FragColor = vec4(c * max(rq, l - threshold) / max(l, 1e-4), 1.0);
    }`;

  const BLUR = COMMON + `
    uniform sampler2D tIn; uniform vec2 dir;
    void main() {
      vec3 c = texture2D(tIn, vUv).rgb * 0.227;
      c += (texture2D(tIn, vUv + dir * 1.385).rgb + texture2D(tIn, vUv - dir * 1.385).rgb) * 0.316;
      c += (texture2D(tIn, vUv + dir * 3.231).rgb + texture2D(tIn, vUv - dir * 3.231).rgb) * 0.070;
      gl_FragColor = vec4(c, 1.0);
    }`;

  // sun shafts: open sky near the sun (not hidden by the gun), then smeared away from the sun twice
  const SHMASK = COMMON + `
    uniform sampler2D tDepth, tVM; uniform vec2 sunUV; uniform float aspect;
    void main() {
      float sky = step(0.99999, texture2D(tDepth, vUv).x) * (1.0 - texture2D(tVM, vUv).a);
      vec2 d = (vUv - sunUV) * vec2(aspect, 1.0);
      float r = length(d);
      gl_FragColor = vec4(vec3(sky * (0.25 * exp(-r * 2.5) + exp(-r * 14.0))), 1.0);
    }`;
  const SHBLUR = COMMON + `
    uniform sampler2D tIn; uniform vec2 sunUV; uniform float len;
    void main() {
      vec2 step1 = (sunUV - vUv) * len / float(SAMPLES);
      vec2 uv = vUv + step1 * hash(gl_FragCoord.xy);
      float decay = 1.0, s = 0.0, w = 0.0;
      for (int i = 0; i < SAMPLES; i++) { s += texture2D(tIn, uv).r * decay; w += decay; decay *= 0.965; uv += step1; }
      gl_FragColor = vec4(vec3(s / w), 1.0);
    }`;

  const FINAL = COMMON + EYE + `
    uniform sampler2D tScene, tVM, tBloom, tBloom2, tShaft, tDepth, tDirt; uniform vec2 res; uniform float dirtStr;
    uniform float bloomStr, bloom2Str, exposure, time, ads, sat, sepia, contrast, bright, vig, ca, grain, aspect, debugAO;
    uniform float mbScale, mbMax, sharpen, shaftStr;
    uniform vec3 shaftCol, wb, lift, gain; uniform vec2 sunUV; uniform float flareStr;
    #ifdef FLARE
    // lens ghosts (High/Ultra): soft tinted discs on the line from the sun through the screen centre, only while the
    // sun itself is unobstructed (the sun-shaft mask at the sun's pixel says so)
    float flDisc(vec2 p, float r) { return 1.0 - smoothstep(r * 0.6, r, length(p)); }
    vec3 flare(vec2 uv) {
      float vis = clamp(texture2D(tShaft, sunUV).r * 0.8, 0.0, 1.0);
      if (vis < 0.01) return vec3(0.0);
      vec2 asp = vec2(aspect, 1.0), ax = sunUV - 0.5;
      vec3 c = vec3(1.0, 0.75, 0.45) * flDisc((uv - 0.5 + ax * 0.45) * asp, 0.05) * 0.10;
      c += vec3(0.6, 0.9, 0.7) * flDisc((uv - 0.5 + ax * 0.8) * asp, 0.025) * 0.12;
      c += vec3(0.55, 0.6, 1.0) * flDisc((uv - 0.5 + ax * 1.15) * asp, 0.09) * 0.05;
      c += vec3(1.0, 0.9, 0.6) * flDisc((uv - 0.5 - ax * 0.35) * asp, 0.035) * 0.08;
      c += vec3(0.9, 0.6, 0.9) * flDisc((uv - 0.5 + ax * 1.6) * asp, 0.16) * 0.03;
      return c * vis;
    }
    #endif
    uniform float gSat, gCon, hueKeep;
    uniform vec3 shTint, hiTint;
    uniform mat4 invVP, prevVP;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    // tone curve (VG.Render.toneMap is the same in JS, tested): per-channel ACES blended with the curve applied to
    // the brightest channel (hue and saturation kept: a sunset stays orange, tail lights stay red); that branch
    // whitens past 2x over-exposure so hot lights still bloom to white
    vec3 tone(vec3 x) {
      x = max(x, 0.0);
      vec3 a = aces(x);
      float m = max(max(x.r, x.g), max(x.b, 1e-5)), tm = aces(vec3(m)).x;
      vec3 b = mix(x * (tm / m), vec3(tm), smoothstep(2.0, 16.0, m));
      return clamp(mix(a, b, hueKeep), 0.0, 1.0);
    }
    vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec3 comp(vec2 uv) { vec4 v = texture2D(tVM, uv); return texture2D(tScene, uv).rgb * (1.0 - v.a) + v.rgb; }
    void main() {
      vec2 uv = vUv, d = uv - 0.5;
      vec3 world = texture2D(tScene, uv).rgb;
      // mild sharpening (recovers detail lost to MSAA resolve and the soft upscale of dynamic resolution)
      if (sharpen > 0.0) {
        vec2 px = 1.0 / res;
        vec3 n = texture2D(tScene, uv + vec2(px.x, 0.0)).rgb + texture2D(tScene, uv - vec2(px.x, 0.0)).rgb +
                 texture2D(tScene, uv + vec2(0.0, px.y)).rgb + texture2D(tScene, uv - vec2(0.0, px.y)).rgb;
        world = max(world + (world - n * 0.25) * sharpen * 4.0 / (1.0 + dot(world, vec3(0.3))), 0.0);
      }
      // camera motion blur: where this pixel was last frame, from depth + previous view-projection (world only)
      if (mbScale > 0.0) {
        float z = texture2D(tDepth, uv).x;
        vec4 wp = invVP * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
        vec4 pc = prevVP * vec4(wp.xyz / wp.w, 1.0);
        vec2 vel = (uv - (pc.xy / pc.w * 0.5 + 0.5)) * mbScale;
        float vl = length(vel * res);
        if (pc.w > 0.0 && vl > 1.5) {
          vel *= min(1.0, mbMax / length(vel));
          vec3 acc = vec3(0.0);
          float j = hash(gl_FragCoord.xy) - 0.5;
          for (int i = 0; i < MB_SAMPLES; i++) acc += texture2D(tScene, uv + vel * ((float(i) + 0.5 + j) / float(MB_SAMPLES) - 0.5)).rgb;
          world = mix(world, acc / float(MB_SAMPLES), clamp((vl - 1.5) / 3.0, 0.0, 1.0));
        }
      }
      vec4 vm = texture2D(tVM, uv);
      vec3 col = world * (1.0 - vm.a) + vm.rgb;
      // chromatic aberration toward the edges of the lens
      if (ca > 0.0) {
        vec2 off = d * dot(d, d) * ca;
        col.r = comp(uv + off).r;
        col.b = comp(uv - off).b;
      }
      // aiming down sights: the periphery smears radially, the optic stays sharp
      if (ads > 0.01) {
        vec3 b = vec3(0.0);
        for (int i = 1; i <= 5; i++) b += comp(0.5 + d * (1.0 - float(i) * 0.014));
        col = mix(col, b / 5.0, smoothstep(0.22, 0.62, length(d * vec2(aspect, 1.0))) * ads * 0.7);
      }
      col += texture2D(tBloom, uv).rgb * bloomStr + texture2D(tBloom2, uv).rgb * bloom2Str;
      if (dirtStr > 0.0) col += texture2D(tBloom2, uv).rgb * texture2D(tDirt, uv).rgb * dirtStr;
      if (shaftStr > 0.0) col += shaftCol * texture2D(tShaft, uv).r * shaftStr;
      #ifdef FLARE
      if (flareStr > 0.0) col += shaftCol * flare(uv) * flareStr;
      #endif
      col *= wb;
      col = tone(col * exposure * eye());
      // filmic grade (per scene, VG.Post.setGrade): split toning, lift / gain, saturation, contrast
      col *= mix(shTint, hiTint, smoothstep(0.05, 0.75, dot(col, LUMA)));
      col = col * gain + lift * (1.0 - col);
      float l = dot(col, LUMA);
      col = mix(vec3(l), col, gSat * sat);
      col = mix(col, vec3(l) * vec3(1.07, 0.95, 0.78), sepia);
      col = (col - 0.5) * contrast * gCon + 0.5;
      col *= bright;
      col *= 1.0 - vig * smoothstep(0.35, 0.95, length(d * vec2(aspect, 1.0)));
      col = clamp(col, 0.0, 1.0);
      col += (hash(uv * res + fract(time) * 91.7) - 0.5) * grain;
      if (debugAO > 0.5) col = vec3(texture2D(tScene, uv).r);
      gl_FragColor = vec4(toSRGB(clamp(col, 0.0, 1.0)), 1.0);
    }`;

  function mat(frag, uniforms, defines) {
    return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false });
  }
  function rt(w, h, o) {
    return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, o || {}));
  }
  const U = (v) => ({ value: v });

  // lens dirt (Ultra): soft smudges and a few bokeh rings, generated once (no download)
  function makeDirt() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 288);
    let seed = 77; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() * 288, rad = 4 + r() * r() * 46, a = 0.03 + r() * 0.1, ring = r() < 0.25;
      const gr = g.createRadialGradient(x, y, ring ? rad * 0.7 : 0, x, y, rad);
      const tint = [210 + r() * 45 | 0, 205 + r() * 50 | 0, 190 + r() * 60 | 0].join(',');
      gr.addColorStop(0, 'rgba(' + tint + ',' + (ring ? 0 : a) + ')'); gr.addColorStop(ring ? 0.85 : 0.6, 'rgba(' + tint + ',' + a * 0.8 + ')'); gr.addColorStop(1, 'rgba(' + tint + ',0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 0.05; g.strokeStyle = '#fff';
    for (let i = 0; i < 14; i++) { g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * 512, y = r() * 288; g.moveTo(x, y); g.quadraticCurveTo(x + r() * 80 - 40, y + r() * 60, x + r() * 140 - 70, y + r() * 120 - 20); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    return t;
  }

  // ---------- grade hooks: VG.Post.setGrade({ temperature, tint, saturation, contrast, lift, gain }) ----------
  // temperature/tint -1..1 (warm/cool, magenta/green), lift/gain: number or [r, g, b]. Partial updates merge;
  // setGrade(null) restores the default look. Campaign uniforms (PP.u.sat/sepia/contrast/bright) stack on top.
  // shadows / highlights: split-tone colours (normalised to luminance 1), hue: share of the hue-keeping tone curve
  const GRADE0 = { temperature: 0.04, tint: 0, saturation: 1.02, contrast: 1.04, lift: [0.006, 0.008, 0.013], gain: [1.0, 0.995, 0.975],
    shadows: [1, 1, 1], highlights: [1, 1, 1], hue: 0.3 };
  const normTint = (c) => {
    if (VG.Render && VG.Render.gradeTint) return VG.Render.gradeTint(c);
    c = c || [1, 1, 1]; const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] || 1; return [c[0] / l, c[1] / l, c[2] / l];
  };
  PP.grade = Object.assign({}, GRADE0);
  function applyGrade() {
    if (!mats.final) return;
    const g = PP.grade, u = mats.final.uniforms, v3 = (x) => Array.isArray(x) ? x : [x, x, x];
    const t = g.temperature || 0, n = g.tint || 0;
    u.wb.value.set(1 + 0.12 * t - 0.03 * n, 1 + 0.06 * n, 1 - 0.14 * t - 0.03 * n);
    u.gSat.value = g.saturation == null ? 1 : g.saturation;
    u.gCon.value = g.contrast == null ? 1 : g.contrast;
    u.lift.value.fromArray(v3(g.lift || 0)); u.gain.value.fromArray(v3(g.gain == null ? 1 : g.gain));
    u.shTint.value.fromArray(normTint(g.shadows)); u.hiTint.value.fromArray(normTint(g.highlights));
    u.hueKeep.value = g.hue == null ? GRADE0.hue : Math.max(0, Math.min(1, g.hue));
  }
  PP.setGrade = function (o) { PP.grade = o ? Object.assign(PP.grade, o) : Object.assign({}, GRADE0); applyGrade(); return PP.grade; };

  // quality: 1 Medium, 2 High, 3 Ultra (see VG.Render.PRESETS)
  PP.init = function (r, q) {
    renderer = r;
    if (quality === q && rtScene) { PP.active = q > 0; return; }
    PP.dispose();
    quality = q; PP.active = q > 0;
    if (!PP.active) return;
    Q = presetFor(q);
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false;
    const samples = Q.msaa || 2;
    rtScene = rt(1, 1, { depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType), samples });
    rtVM = rt(1, 1, { depthBuffer: true, samples });
    rtAO = rt(1, 1, { type: THREE.UnsignedByteType });
    rtWorld = rt(1, 1);
    rtBright = rt(1, 1); rtBlurA = rt(1, 1); rtBlurB = rt(1, 1);
    if (Q.bloomHalf) { rtWideA = rt(1, 1); rtWideB = rt(1, 1); }
    rtShA = rt(1, 1, { type: THREE.UnsignedByteType }); rtShB = rt(1, 1, { type: THREE.UnsignedByteType });
    const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    rtL = [rt(64, 64), rt(16, 16, nearest), rt(4, 4, nearest), rt(1, 1, nearest)];
    rtAd = [rt(1, 1, nearest), rt(1, 1, nearest)];
    if (Q.vol) rtVol = [rt(1, 1), rt(1, 1)];
    if (Q.ssr) rtSSR = rt(1, 1);
    PP.ssr = !!Q.ssr; // VG.Water marks its pixels for the SSR pass only while this is on
    for (let i = 0; i < (Q.bloomMips || 0); i++) { rtMip.push(rt(1, 1)); if (i < Q.bloomMips - 1) rtUp.push(rt(1, 1)); }
    if (Q.lensDirt) dirtTex = makeDirt();
    aeReset = true; volHist = false;
    mats.ssao = mat(SSAO, { tDepth: U(null), res: U(new THREE.Vector2()), projXY: U(new THREE.Vector2(1, 1)), cNear: U(0.05), cFar: U(900), focal: U(500), radius: U(0.7), strength: U(Q.aoStr || 1.3) }, { SAMPLES: Q.aoSamples || 7 });
    mats.atmos = mat(ATMOS, {
      tScene: U(null), tDepth: U(null), tAO: U(null), tRefl: U(null), aoTexel: U(new THREE.Vector2()), invVP: U(new THREE.Matrix4()), reflVP: U(new THREE.Matrix4()),
      camPos: U(new THREE.Vector3()), fogCol: U(new THREE.Color()), sunDir: U(new THREE.Vector3(0, 1, 0)), sunCol: U(new THREE.Color()),
      tVol: U(null), useVol: U(0), tSSR: U(null), useSSR: U(0), cNear: U(0.1), cFar: U(900),
      useAO: U(1), fogA: U(0), fogF: U(0.055), fogSky: U(0.55), linNear: U(0), linFar: U(1), linGlow: U(0), sunGlow: U(0), useRefl: U(0), groundY: U(0), wet: U(0), time: U(0),
      apK: U(1 / 700), apAmt: U(0),
    }, Q.aoBilateral ? { AO_BI: 1 } : null);
    if (Q.vol) {
      const v4 = () => Array.from({ length: 8 }, () => new THREE.Vector4());
      mats.vol = mat(VOL, {
        tDepth: U(null), tHist: U(null), tShadow: U(null), tNoise: U(null), invVP: U(new THREE.Matrix4()), prevVP: U(new THREE.Matrix4()), shadowM: U(new THREE.Matrix4()),
        camPos: U(new THREE.Vector3()), sunDir: U(new THREE.Vector3(0, 1, 0)), sunCol: U(new THREE.Color()), ambCol: U(new THREE.Color()),
        useShadow: U(0), dens: U(0.004), far: U(Q.volFar || 56), frame: U(0), hist: U(0), time: U(0), coneN: U(0),
        coneP: U(v4()), coneD: U(v4()), coneC: U(Array.from({ length: 8 }, () => new THREE.Color())),
      }, { STEPS: Q.volSteps || 8 });
    }
    if (Q.ssr) {
      mats.ssr = mat(SSR, {
        tScene: U(null), tDepth: U(null), tNoise: U(null), invVP: U(new THREE.Matrix4()), VP: U(new THREE.Matrix4()), camPos: U(new THREE.Vector3()),
        cNear: U(0.1), cFar: U(900), waterY: U(0), time: U(0), grow: U(Math.pow(260, 1 / Q.ssr)), strength: U(1),
      }, { STEPS: Q.ssr });
    }
    if (Q.bloomMips) {
      mats.kdown = mat(KDOWN, { tIn: U(null), hp: U(new THREE.Vector2()) });
      mats.kup = mat(KUP, { tIn: U(null), tCur: U(null), hp: U(new THREE.Vector2()), curW: U(1) });
    }
    mats.lum0 = mat(LUM0, { tIn: U(null), cell: U(new THREE.Vector2(1 / 64, 1 / 64)) });
    mats.down = mat(DOWN4, { tIn: U(null), texel: U(new THREE.Vector2()) });
    mats.adapt = mat(ADAPT, { tPrev: U(null), tCur: U(null), dt: U(0.016), reset: U(1) });
    const eyeU = () => ({ tAdapt: U(null), useAE: U(Q.ae ? 1 : 0), aeKey: U(0.16), aeStr: U(0.55), aeMin: U(0.65), aeMax: U(1.9) });
    mats.bright = mat(BRIGHT, Object.assign(eyeU(), { tScene: U(null), tVM: U(null), threshold: U(0.9), exposure: U(1.15) }));
    mats.blur = mat(BLUR, { tIn: U(null), dir: U(new THREE.Vector2()) });
    mats.shmask = mat(SHMASK, { tDepth: U(null), tVM: U(null), sunUV: U(new THREE.Vector2()), aspect: U(1.7) });
    mats.shblur = mat(SHBLUR, { tIn: U(null), sunUV: U(new THREE.Vector2()), len: U(0.9) }, { SAMPLES: Q.shaftSamples || 20 });
    mats.final = mat(FINAL, Object.assign(eyeU(), {
      tScene: U(null), tVM: U(null), tBloom: U(null), tBloom2: U(null), tShaft: U(null), tDepth: U(null), res: U(new THREE.Vector2()),
      debugAO: U(0), bloomStr: U(0.5), bloom2Str: U(0), exposure: U(1.15), time: U(0), ads: U(0), aspect: U(1.7),
      sat: U(1.0), sepia: U(0), contrast: U(1.03), bright: U(1), vig: U(0.28), ca: U(0.003), grain: U(0.012),
      mbScale: U(0), mbMax: U(0.03), sharpen: U(Q.sharpen || 0), shaftStr: U(0), shaftCol: U(new THREE.Color()), sunUV: U(new THREE.Vector2()),
      wb: U(new THREE.Vector3(1, 1, 1)), lift: U(new THREE.Vector3()), gain: U(new THREE.Vector3(1, 1, 1)), gSat: U(1), gCon: U(1),
      flareStr: U(0), hueKeep: U(GRADE0.hue), shTint: U(new THREE.Vector3(1, 1, 1)), hiTint: U(new THREE.Vector3(1, 1, 1)),
      invVP: U(new THREE.Matrix4()), prevVP: U(new THREE.Matrix4()), tDirt: U(dirtTex), dirtStr: U(0),
    }), Object.assign({ MB_SAMPLES: Q.mb || 1 }, Q.flare ? { FLARE: 1 } : {}));
    PP.u = mats.final.uniforms;
    applyGrade();
    PP.resize();
    // compile every post shader now (settings change / match start), not on the first frame that needs it: the
    // water reflection, sun shaft and lens passes only run when water or the sun come into view, mid-game
    if (renderer.compile) for (const k in mats) { try { quad.material = mats[k]; renderer.compile(quad, cam); } catch (e) { console.warn('[post] precompile ' + k, e); break; } }
  };
  PP.dispose = function () {
    for (const t of [rtScene, rtVM, rtAO, rtWorld, rtBright, rtBlurA, rtBlurB, rtWideA, rtWideB, rtShA, rtShB].concat(rtL, rtAd, rtVol, rtMip, rtUp, [rtSSR])) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    for (const k in mats) mats[k].dispose();
    if (dirtTex) { dirtTex.dispose(); dirtTex = null; }
    rtScene = rtVM = rtWideA = rtWideB = rtSSR = null; PP.ssr = false; rtL = []; rtAd = []; rtVol = []; rtMip = []; rtUp = []; mats = {}; PP.active = false; quality = -1;
  };
  PP.resize = function () {
    if (!PP.active) return;
    renderer.getDrawingBufferSize(size);
    const w = size.x, h = size.y, bw = Q.bloomHalf ? w >> 1 : w >> 2, bh = Q.bloomHalf ? h >> 1 : h >> 2;
    rtScene.setSize(w, h); rtVM.setSize(w, h); rtWorld.setSize(w, h);
    rtAO.setSize(w >> 1, h >> 1); rtBright.setSize(w >> 1, h >> 1); rtBlurA.setSize(bw, bh); rtBlurB.setSize(bw, bh);
    if (rtWideA) { rtWideA.setSize(w >> 3, h >> 3); rtWideB.setSize(w >> 3, h >> 3); }
    rtShA.setSize(w >> 2, h >> 2); rtShB.setSize(w >> 2, h >> 2);
    if (rtSSR) { const k = Q.ssrDiv || 2; rtSSR.setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); }
    if (rtVol.length) { const k = Q.volDiv || 4; for (const t of rtVol) t.setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); volHist = false; }
    rtMip.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2))));
    rtUp.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2))));
    mats.ssao.uniforms.res.value.set(w, h);
    mats.final.uniforms.res.value.set(w, h);
    mats.atmos.uniforms.aoTexel.value.set(1 / (w >> 1), 1 / (h >> 1));
    mats.final.uniforms.aspect.value = mats.shmask.uniforms.aspect.value = w / h;
  };

  function pass(material, target) {
    PP.stats.passes++;
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, cam);
  }
  function blur2(src, a, b, scale) {
    const bl = mats.blur.uniforms;
    bl.tIn.value = src.texture; bl.dir.value.set(scale / a.width, 0); pass(mats.blur, a);
    bl.tIn.value = a.texture; bl.dir.value.set(0, scale / a.height); pass(mats.blur, b);
  }

  // ---------- light & atmosphere inputs: VG.Sky.state when the sky module publishes it, else the scene ----------
  const L = { sunDir: new THREE.Vector3(0, 1, 0), sunCol: new THREE.Color(1, 1, 1), sunI: 0, fogCol: new THREE.Color(), exp2: 0, linNear: 0, linFar: 0, night: false, exposure: 1 };
  const tmpC = new THREE.Color();
  function readLight(scene) {
    const st = VG.Sky && VG.Sky.state, G = VG.Game, fog = scene.fog;
    L.exp2 = 0; L.linNear = L.linFar = 0;
    if (fog) { L.fogCol.copy(fog.color); if (fog.isFogExp2) L.exp2 = fog.density; else { L.linNear = fog.near; L.linFar = fog.far; } }
    else L.fogCol.setRGB(0, 0, 0);
    const sun = G && G.sun;
    if (st && st.sunDir) {
      L.sunDir.copy(st.sunDir).normalize();
      L.sunCol.copy(st.sunColor || tmpC.setRGB(1, 1, 1)); L.sunI = st.sunIntensity == null ? 2.5 : st.sunIntensity;
      if (st.fogColor) L.fogCol.copy(st.fogColor);
      if (st.fogDensity != null && (!fog || fog.isFogExp2)) L.exp2 = st.fogDensity;
      L.night = !!st.night; L.exposure = VG.Render && VG.Render.ownsExposure ? (st.exposure || 1) : 1; // else VG.Sky already wrote it into u.exposure
    } else if (sun) {
      L.sunDir.subVectors(sun.position, sun.target.position).normalize();
      L.sunCol.copy(sun.color); L.sunI = sun.intensity; L.night = false; L.exposure = 1;
    } else { L.sunI = 0; L.night = true; L.exposure = 1; }
    if (L.sunDir.y < -0.05) L.sunI = 0;
    // [space] a scene can ask for no haze at all (the space view, the island world seen from high up) and bring its own sun
    const nf = scene.userData && scene.userData.vgNoFog;
    if (nf) { L.exp2 = 0; L.linNear = L.linFar = 0; if (nf.sunDir) { L.sunDir.copy(nf.sunDir); L.sunCol.copy(nf.sunCol); L.sunI = nf.sunI; L.night = false; } }
  }

  // drop-in replacement for the two renderer.render calls in the frame loop
  const clearCol = new THREE.Color(), emptyScene = new THREE.Scene();
  const invVP = new THREE.Matrix4(), curVP = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), prevPos = new THREE.Vector3(), vd = new THREE.Vector3();
  let hasPrev = false;
  PP.FOG_KEEP = 0.5; // share of FogExp2 density left to the scene; the rest becomes height fog with scattering
  PP.render = function (scene, camera, vmScene, vmCamera, showVM, opts) {
    renderer.getDrawingBufferSize(size);
    if (size.x !== rtScene.width || size.y !== rtScene.height) PP.resize();
    const now = performance.now() / 1000, dt = lastT ? Math.min(0.25, Math.max(0, now - lastT)) : 0.016; lastT = now;
    if (scene !== lastScene) { lastScene = scene; aeReset = true; hasPrev = false; volHist = false; }
    PP.stats.passes = 0; frameN++;
    const u = mats.final.uniforms, a = mats.atmos.uniforms, G = VG.Game;
    readLight(scene);
    // thin the scene's exponential fog while the world renders (restored right after: other modules own it)
    const fog = scene.fog, thin = Q.fog && fog && fog.isFogExp2, dens = thin ? fog.density : 0;
    if (thin) fog.density = dens * PP.FOG_KEEP;
    try {
      if (VG.Render && VG.Render.preRender) VG.Render.preRender(scene, camera);
      renderer.autoClear = true;
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
    } finally { if (thin) fog.density = dens; }
    // viewmodel into its own transparent target
    renderer.setRenderTarget(rtVM);
    const cc = renderer.getClearColor(clearCol), ca = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false);
    // a multisampled target only resolves into its texture on render(), so an empty scene is drawn
    // when the gun is hidden (scoped); otherwise the last gun frame would stay on screen
    renderer.render(showVM ? vmScene : emptyScene, vmCamera);
    renderer.setClearColor(cc, ca);
    curVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    invVP.copy(curVP).invert();
    // SSAO
    const useAO = opts.ao !== false;
    if (useAO) {
      const s = mats.ssao.uniforms;
      s.tDepth.value = rtScene.depthTexture; s.cNear.value = camera.near; s.cFar.value = camera.far;
      s.focal.value = size.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      s.projXY.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
      pass(mats.ssao, rtAO);
    }
    PP.stats.vol = !!(Q.vol && mats.vol) && !(scene.userData && scene.userData.vgNoFog); // [space] no fog to light up there
    a.useVol.value = 0; a.cNear.value = camera.near; a.cFar.value = camera.far;
    if (PP.stats.vol) volume(camera, G, L.night ? 0.12 : 1, now);
    a.useSSR.value = 0;
    PP.stats.ssr = false;
    if (mats.ssr && !(scene.userData && scene.userData.vgNoFog)) reflectWater(camera, now);
    // world: AO + reflections + aerial perspective
    const dayGlow = L.night ? 0.12 : 1;
    const sunScale = Math.min(1.6, L.sunI / 2.6) * dayGlow;
    a.tScene.value = rtScene.texture; a.tDepth.value = rtScene.depthTexture; a.tAO.value = rtAO.texture; a.useAO.value = useAO ? 1 : 0;
    a.invVP.value.copy(invVP); camera.getWorldPosition(a.camPos.value);
    a.fogCol.value.copy(L.fogCol); a.sunDir.value.copy(L.sunDir); a.sunCol.value.copy(L.sunCol);
    a.fogA.value = Q.fog ? L.exp2 * (1 - PP.FOG_KEEP) * 1.1 : 0;
    a.sunGlow.value = Q.fog ? sunScale * 0.55 : 0;
    a.linGlow.value = Q.fog && L.linFar > 0 ? sunScale * 0.25 : 0; a.linNear.value = L.linNear; a.linFar.value = L.linFar;
    a.apAmt.value = Q.aerial && L.exp2 > 0 ? (L.night ? 0.22 : 0.4) : 0; // only with haze (exp fog): not indoors / space
    const rf = VG.Render && VG.Render.refl;
    a.useRefl.value = rf && rf.active ? 1 : 0;
    if (rf && rf.active) { a.tRefl.value = rf.texture; a.reflVP.value.copy(rf.vp); a.groundY.value = rf.groundY; a.wet.value = rf.wet; }
    a.time.value = now % 1000;
    pass(mats.atmos, rtWorld);
    // auto exposure: log-average luminance -> 1x1, adapted toward over time on the GPU
    if (Q.ae) {
      const l0 = mats.lum0.uniforms; l0.tIn.value = rtWorld.texture; pass(mats.lum0, rtL[0]);
      for (let i = 1; i < 4; i++) { const d = mats.down.uniforms; d.tIn.value = rtL[i - 1].texture; d.texel.value.set(1 / rtL[i - 1].width, 1 / rtL[i - 1].height); pass(mats.down, rtL[i]); }
      const ad = mats.adapt.uniforms, src = rtAd[adPing], dst = rtAd[adPing ^ 1];
      ad.tPrev.value = src.texture; ad.tCur.value = rtL[3].texture; ad.dt.value = dt; ad.reset.value = aeReset ? 1 : 0;
      pass(mats.adapt, dst); adPing ^= 1; aeReset = false;
      // night scenes stay dark: the eye opens less
      const mx = L.night ? 1.35 : 1.9;
      u.tAdapt.value = mats.bright.uniforms.tAdapt.value = dst.texture;
      u.aeMax.value = mats.bright.uniforms.aeMax.value = mx;
    }
    const expo = u.exposure.value * L.exposure;
    // bloom
    mats.bright.uniforms.tScene.value = rtWorld.texture; mats.bright.uniforms.tVM.value = rtVM.texture;
    mats.bright.uniforms.exposure.value = expo;
    pass(mats.bright, rtBright);
    let bloomTex, bloomK = 1;
    if (rtMip.length) {
      // dual-filter mip bloom: down to 1/64, back up adding each level (wide glow around bright emitters)
      let src = rtBright;
      const kd = mats.kdown.uniforms, ku = mats.kup.uniforms, n = rtMip.length;
      for (let i = 0; i < n; i++) { kd.tIn.value = src.texture; kd.hp.value.set(1 / src.width, 1 / src.height); pass(mats.kdown, rtMip[i]); src = rtMip[i]; }
      let low = rtMip[n - 1];
      for (let i = n - 2; i >= 0; i--) { ku.tIn.value = low.texture; ku.tCur.value = rtMip[i].texture; ku.hp.value.set(0.5 / low.width, 0.5 / low.height); pass(mats.kup, rtUp[i]); low = rtUp[i]; }
      bloomTex = rtUp[0].texture; bloomK = 2.0 / n; PP.stats.mips = n;
      u.tBloom2.value = rtUp[Math.min(2, rtUp.length - 1)].texture; u.bloom2Str.value = 0;
      u.dirtStr.value = dirtTex ? 1.1 / n : 0;
    } else {
      blur2(rtBright, rtBlurA, rtBlurB, 1); blur2(rtBlurB, rtBlurA, rtBlurB, 2);
      if (rtWideA) { blur2(rtBlurB, rtWideA, rtWideB, 1); blur2(rtWideB, rtWideA, rtWideB, 2); }
      u.tBloom2.value = rtWideA ? rtWideB.texture : rtBlurB.texture; u.bloom2Str.value = rtWideA ? 0.35 : 0;
      bloomTex = rtBlurB.texture;
    }
    if (L.night) bloomK *= 1.15; // lamps, windows and signs carry the night
    // sun shafts, only while the sun is in front of the camera and near the screen
    u.shaftStr.value = 0; u.flareStr.value = 0;
    if (Q.shafts && sunScale > 0.15 && L.sunDir.y > 0.02) {
      vd.copy(L.sunDir).transformDirection(camera.matrixWorldInverse);
      if (vd.z < -0.05) {
        const e = camera.projectionMatrix.elements, w = -vd.z;
        const nx = (e[0] * vd.x + e[8] * vd.z) / w, ny = (e[5] * vd.y + e[9] * vd.z) / w;
        const edge = Math.max(Math.abs(nx), Math.abs(ny));
        const fade = 1 - Math.min(1, Math.max(0, (edge - 0.9) / 0.8));
        if (fade > 0) {
          const sm = mats.shmask.uniforms, sb = mats.shblur.uniforms;
          sm.sunUV.value.set(nx * 0.5 + 0.5, ny * 0.5 + 0.5); sb.sunUV.value.copy(sm.sunUV.value); u.sunUV.value.copy(sm.sunUV.value);
          sm.tDepth.value = rtScene.depthTexture; sm.tVM.value = rtVM.texture; pass(mats.shmask, rtShA);
          sb.tIn.value = rtShA.texture; sb.len.value = 0.85; pass(mats.shblur, rtShB);
          sb.tIn.value = rtShB.texture; sb.len.value = 0.3; pass(mats.shblur, rtShA);
          u.tShaft.value = rtShA.texture; u.shaftStr.value = fade * sunScale * (PP.stats.vol ? 0.3 : 0.55);
          u.shaftCol.value.copy(L.sunCol).lerp(L.fogCol, 0.25);
          if (Q.flare && !L.night) u.flareStr.value = fade * Math.min(1, sunScale) * (opts.ads > 0.5 ? 0.3 : 1);
        }
      }
    }
    // camera motion blur: off while paused, scoped or right after a teleport / respawn
    camera.getWorldPosition(vd);
    const p = G && G.player;
    const still = !G || G.paused || (p && (p.scopedNow || !p.alive || p.ads > 0.6));
    const jump = hasPrev && vd.distanceTo(prevPos) > 3;
    u.mbScale.value = Q.mb && hasPrev && !still && !jump ? Math.min(1, 0.5 * (1 / 60) / Math.max(dt, 1 / 240)) * 1.0 : 0;
    u.invVP.value.copy(invVP); u.prevVP.value.copy(hasPrev ? prevVP : curVP); u.tDepth.value = rtScene.depthTexture;
    prevVP.copy(curVP); prevPos.copy(vd); hasPrev = true;
    // final
    u.tScene.value = rtWorld.texture; u.tVM.value = rtVM.texture; u.tBloom.value = bloomTex;
    if (!u.tShaft.value) u.tShaft.value = rtShA.texture;
    u.time.value = now;
    u.ads.value = opts.ads || 0;
    const e0 = u.exposure.value, b0 = u.bloomStr.value; u.exposure.value = expo; u.bloomStr.value = b0 * bloomK;
    pass(mats.final, null);
    u.exposure.value = e0; u.bloomStr.value = b0;
  };

  // water reflections (High/Ultra): only while a water surface reported this frame-ish and the camera is near it
  function reflectWater(camera, now) {
    const R = VG.Render, w = R && R.waterNow ? R.waterNow() : null;
    camera.getWorldPosition(vd);
    if (!w || vd.y < w.y - 0.5 || vd.y > w.y + 400) return;
    const s = mats.ssr.uniforms, a = mats.atmos.uniforms;
    s.tScene.value = rtScene.texture; s.tDepth.value = rtScene.depthTexture;
    s.tNoise.value = VG.MatFX && VG.MatFX.U ? VG.MatFX.U.fxNoiseTex.value : rtAO.texture;
    s.invVP.value.copy(invVP); s.VP.value.copy(curVP); s.camPos.value.copy(vd);
    s.cNear.value = camera.near; s.cFar.value = camera.far; s.waterY.value = w.y; s.time.value = now % 1000;
    s.strength.value = L.night ? 0.85 : 1;
    pass(mats.ssr, rtSSR);
    a.tSSR.value = rtSSR.texture; a.useSSR.value = 1; PP.stats.ssr = true;
  }

  // volumetric light pass (High/Ultra), output composited by the atmos pass
  const volPrevPos = new THREE.Vector3(), volPos = new THREE.Vector3();
  function volume(camera, G, dayGlow, now) {
    const v = mats.vol.uniforms, a = mats.atmos.uniforms, R = VG.Render;
    camera.getWorldPosition(volPos);
    const wet = R && R.wetness ? R.wetness() : 0;
    // thicker in rain and at night, never zero (a little haze makes the sun's shadows visible in the air)
    v.dens.value = Math.min(0.03, Math.max(0.0028, L.exp2 * 2.2)) * (1 + wet * 2.2) * (L.night ? 1.7 : 1);
    v.sunDir.value.copy(L.sunDir);
    v.sunCol.value.copy(L.sunCol).multiplyScalar(L.sunI * dayGlow * 0.9);
    v.ambCol.value.copy(L.fogCol).multiplyScalar(L.night ? 0.25 : 0.04);
    const sun = G && G.sun, sm = sun && sun.castShadow && renderer.shadowMap.enabled && sun.shadow && sun.shadow.map;
    v.useShadow.value = sm && L.sunI > 0 ? 1 : 0;
    if (v.useShadow.value) { v.tShadow.value = sun.shadow.map.texture; v.shadowM.value.copy(sun.shadow.matrix); }
    else v.tShadow.value = rtAO.texture; // any texture: never sampled
    v.tNoise.value = VG.MatFX && VG.MatFX.U ? VG.MatFX.U.fxNoiseTex.value : rtAO.texture;
    const cones = (R && R.cones) || [];
    let n = 0;
    for (const c of cones) {
      if (n >= 8) break;
      const k = (L.night ? 1 : 0.2) * c.i;
      if (k <= 0.01) continue;
      v.coneP.value[n].set(c.p[0], c.p[1], c.p[2], c.cos); v.coneD.value[n].set(c.d[0], c.d[1], c.d[2], k); v.coneC.value[n].copy(c.c);
      n++;
    }
    v.coneN.value = n;
    v.invVP.value.copy(invVP); v.prevVP.value.copy(hasPrev ? prevVP : curVP); v.camPos.value.copy(volPos);
    v.frame.value = frameN % 64; v.time.value = now % 1000;
    v.hist.value = volHist && hasPrev && volPos.distanceTo(volPrevPos) < 3 ? 1 : 0;
    const src = rtVol[volPing], dst = rtVol[volPing ^ 1];
    v.tHist.value = src.texture; v.tDepth.value = rtScene.depthTexture;
    pass(mats.vol, dst);
    volPing ^= 1; volHist = true; volPrevPos.copy(volPos);
    a.tVol.value = dst.texture; a.useVol.value = 1;
  }

  // debug: current adapted luminance (reads back one pixel; never called by the game)
  PP.readLum = function () {
    if (!PP.active || !rtAd.length) return null;
    const b = new Uint16Array(4);
    renderer.readRenderTargetPixels(rtAd[adPing], 0, 0, 1, 1, b);
    return Math.exp(THREE.DataUtils.fromHalfFloat(b[0]));
  };

  // ---------- image-based lighting: a procedural sky baked into a PMREM environment map ----------
  const envCache = {};
  // o: { zenith, horizon, ground, sun: [x, y, z], sunColor, sunPower }
  PP.makeEnv = function (r, o, key) {
    if (envCache[key]) return envCache[key];
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: {
        zen: { value: new THREE.Color(o.zenith) }, hor: { value: new THREE.Color(o.horizon) }, gnd: { value: new THREE.Color(o.ground) },
        sunDir: { value: new THREE.Vector3().fromArray(o.sun || [0.4, 0.6, 0.3]).normalize() }, sunCol: { value: new THREE.Color(o.sunColor || 0xffffff) }, sunPow: { value: o.sunPower || 0 },
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 zen, hor, gnd, sunDir, sunCol; uniform float sunPow; varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 c = y > 0.0 ? mix(hor, zen, pow(y, 0.6)) : mix(hor, gnd, pow(-y, 0.4));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          c += sunCol * (pow(s, 600.0) * sunPow + pow(s, 8.0) * sunPow * 0.02);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const sc = new THREE.Scene(); sc.add(sky);
    const pm = new THREE.PMREMGenerator(r);
    const tex = pm.fromScene(sc, 0, 0.1, 100).texture;
    pm.dispose(); sky.geometry.dispose(); sky.material.dispose();
    return (envCache[key] = tex);
  };
})();
