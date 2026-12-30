// Global material weathering for MeshStandardMaterial / MeshPhysicalMaterial (task 1):
//   - wetness: porous surfaces darken, roughness drops, puddles on upward faces (flat mirror-like normals,
//     raindrop ripples on High+),
//   - moving cloud shadows: world-space noise projected along the sun dims direct light only,
//   - grime: walls darken toward the ground with a ragged edge,
//   - world-space colour variation that breaks visible texture tiling,
//   - (Medium+) subsurface scattering: wrap light + reddish scatter for skin, back-lit transmission for leaves
//     (material.userData.sss = 'skin' | 'leaf'; uses the shadowed sun from lights_fragment_begin),
//   - (Medium+) animated procedural water caustics on surfaces just above / below the waterline (fxWaterY),
//   - (High+) procedural detail normals at close range (screen-space bump from world-space noise),
//   - (High+, MSAA 4x) alpha to coverage for alpha-tested materials (leaves, grass, railings): their cut-out edges
//     get the multisample anti-aliasing instead of a hard, shimmering stair-step.
// Feature code is compiled out on Low (FX_Q 0); on Medium+ each feature also has a shared strength uniform so
// render.js can switch it off at once when auto-quality drops the graphics level (materials are not recompiled).
// One shader patch (onBeforeCompile) with SHARED uniform objects: VG.Sky drives VG.MatFX.U every frame and no
// material needs touching again. Existing onBeforeCompile hooks (soldier rim light) and cache keys are chained.
// VG.MatFX.patchScene(scene, {quality}) is idempotent and cheap to call again for newly added materials.
// A material opts out with material.userData.noFX = true.
(function (root) {
  const VG = root.VG = root.VG || {};
  const FX = VG.MatFX = VG.MatFX || {};
  if (typeof root.THREE === 'undefined') return;
  const THREE = root.THREE;

  const U = FX.U = {
    fxTime: { value: 0 }, fxWet: { value: 0 }, fxRain: { value: 0 },
    fxCloud: { value: 0 }, fxCloudScale: { value: 0.011 }, fxWind: { value: new THREE.Vector2(2.2, 0.9) },
    fxSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, fxDirt: { value: 1 }, fxVar: { value: 1 },
    fxNoiseTex: { value: null },
    fxShore: { value: new THREE.Vector3(0, 0, 1e4) }, fxWaterY: { value: 0 }, fxCaustK: { value: 0 }, fxSSS: { value: 0 }, fxDetail: { value: 0 },
  };
  // shared tiling noise texture (cheap on phones and software renderers: one tap instead of ALU noise)
  function noiseTexture(n) {
    const data = new Uint8Array(n * n * 4);
    let seed = 1234567;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    [4, 8, 16, 32].forEach((cells, ch) => {
      const lat = new Float32Array(cells * cells).map(rand);
      const at = (i, j) => lat[((j + cells) % cells) * cells + ((i + cells) % cells)];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / n * cells, fy = y / n * cells, i = Math.floor(fx), j = Math.floor(fy);
        let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
        data[(y * n + x) * 4 + ch] = Math.round((a + (b - a) * v) * 255);
      }
    });
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  U.fxNoiseTex.value = noiseTexture(128);
  let quality = 2; // 0 low (phones), 1 medium, 2+ high

  const VERT_PARS = '#include <common>\nvarying vec3 vFxW;\nvarying vec3 vFxN;';
  const VERT = `#include <fog_vertex>
  {
    vec4 fxW = vec4( transformed, 1.0 );
    vec3 fxN = objectNormal;
    #ifdef USE_BATCHING
      fxW = batchingMatrix * fxW; fxN = mat3( batchingMatrix ) * fxN;
    #endif
    #ifdef USE_INSTANCING
      fxW = instanceMatrix * fxW; fxN = mat3( instanceMatrix ) * fxN;
    #endif
    fxW = modelMatrix * fxW;
    vFxW = fxW.xyz;
    vFxN = normalize( mat3( modelMatrix ) * fxN );
  }`;

  const FRAG_PARS = `#include <common>
  uniform float fxTime, fxWet, fxRain, fxCloud, fxCloudScale, fxDirt, fxVar;
  uniform vec2 fxWind; uniform vec3 fxSun; uniform sampler2D fxNoiseTex;
  uniform float fxWaterY, fxCaustK, fxSSS, fxDetail; uniform vec3 fxShore;
  varying vec3 vFxW; varying vec3 vFxN;
  float fxHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
  // one tap = four tiling value-noise octaves (r: 4, g: 8, b: 16, a: 32 cells per tile)
  vec4 fxN( vec2 p ) { return texture2D( fxNoiseTex, p ); }
  float fxFbm( vec2 p ) { return dot( fxN( p ).rgb, vec3( 0.5, 0.3, 0.2 ) ); }
  #if FX_Q >= 1
  // caustics: two drifting, domain-warped noise fields; where they cross, thin bright ridges (a light network)
  float fxCaustic( vec2 p, float t ) {
    vec2 w = ( fxN( p * 0.021 + vec2( t * 0.004, -t * 0.003 ) ).rg - 0.5 ) * 0.9;
    float a = fxN( p * 0.047 + w + vec2( t * 0.011, t * 0.004 ) ).b;
    float b = fxN( p * 0.061 - w + vec2( -t * 0.006, t * 0.012 ) + 0.43 ).b;
    float r = 1.0 - abs( a - b ) * 5.5;
    return clamp( r, 0.0, 1.0 ) * clamp( r, 0.0, 1.0 ) * clamp( r, 0.0, 1.0 );
  }
  #endif
  `;

  // after metalness: albedo / roughness changes
  const FRAG_SURF = `#include <metalnessmap_fragment>
  float fxPud = 0.0;
  {
    float fxUp = vFxN.y;
    // tiling break-up: two scales of soft world-space blotches
    float v = fxFbm( vFxW.xz * 0.011 + vFxW.y * 0.008 + 0.37 );
    diffuseColor.rgb *= 1.0 + fxVar * ( v - 0.5 ) * vec3( 0.30, 0.27, 0.22 );
    // grime: vertical faces get darker and rougher toward the ground
    float side = 1.0 - smoothstep( 0.5, 0.85, abs( fxUp ) );
    vec4 gn = fxN( vec2( ( vFxW.x + vFxW.z ) * 0.028, ( vFxW.x - vFxW.z ) * 0.011 + 0.61 ) );
    float gh = 0.2 + 1.1 * gn.a + 0.3 * gn.b;
    float grime = side * ( 1.0 - smoothstep( 0.0, gh, vFxW.y ) ) * fxDirt;
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.74, 0.67, 0.58 ), grime * 0.75 );
    roughnessFactor = mix( roughnessFactor, 1.0, grime * 0.25 );
    if ( fxWet > 0.001 ) {
      float up = smoothstep( 0.55, 0.95, fxUp );
      fxPud = up * smoothstep( 0.5, 0.6, fxFbm( vFxW.xz * 0.042 + 0.13 ) ) * fxWet;
      float wetM = fxWet * mix( 0.6, 1.0, up );
      diffuseColor.rgb *= mix( 1.0, mix( 0.62, 0.5, fxPud ), wetM * ( 1.0 - metalnessFactor ) );
      roughnessFactor = mix( roughnessFactor, mix( roughnessFactor * 0.42, 0.04, fxPud ), wetM );
    }
  }`;

  // after normal maps: puddles are flat (plus ripples while it rains)
  const FRAG_NORMAL = `#include <normal_fragment_maps>
  if ( fxPud > 0.001 ) {
    normal = normalize( mix( normal, nonPerturbedNormal, fxPud ) );
    #if FX_OCT > 2
    if ( fxRain > 0.01 ) {
      vec2 cell = floor( vFxW.xz * 2.5 ), lp = fract( vFxW.xz * 2.5 ) - 0.5;
      float h = fxHash( cell ), t = fract( fxTime * 1.3 + h );
      vec2 c = ( vec2( fxHash( cell + 7.1 ), fxHash( cell + 3.3 ) ) - 0.5 ) * 0.5;
      vec2 dv = lp - c; float d = length( dv );
      float ring = sin( ( d - t * 0.45 ) * 70.0 ) * ( 1.0 - t ) * smoothstep( 0.1, 0.0, abs( d - t * 0.45 ) );
      vec3 wn = vec3( dv.x / max( d, 1e-3 ) * ring * 0.35, 0.0, dv.y / max( d, 1e-3 ) * ring * 0.35 );
      normal = normalize( normal + ( viewMatrix * vec4( wn, 0.0 ) ).xyz * fxPud * fxRain );
    }
    #endif
  }
  #if FX_Q >= 2 && !defined( FX_SSS )
  if ( fxDetail > 0.001 ) { // derivatives: no per-pixel branch around this block
    float fxDd = length( vViewPosition );
    float fxK = fxDetail * ( 1.0 - smoothstep( 6.0, 28.0, fxDd ) ) * ( 1.0 - fxPud );
    vec3 fxA = abs( vFxN );
    vec2 fxP = fxA.y > 0.7 ? vFxW.xz : ( fxA.x > fxA.z ? vFxW.zy : vFxW.xy );
    float fxH = ( fxN( fxP * 0.9 ).a * 0.0025 + fxN( fxP * 0.23 + 0.31 ).a * 0.009 ) * fxK;
    vec2 fxG = vec2( dFdx( fxH ), dFdy( fxH ) );
    vec3 fxSx = dFdx( -vViewPosition ), fxSy = dFdy( -vViewPosition );
    vec3 fxR1 = cross( fxSy, normal ), fxR2 = cross( normal, fxSx );
    float fxDet = dot( fxSx, fxR1 );
    if ( abs( fxDet ) > 1e-12 ) normal = normalize( abs( fxDet ) * normal - sign( fxDet ) * ( fxG.x * fxR1 + fxG.y * fxR2 ) );
  }
  #endif`;

  // after direct lights: cloud shadows only dim the sun (and other direct lights), not the sky light
  const FRAG_LIGHT = `#include <lights_fragment_begin>
  if ( fxCloud > 0.001 ) {
    vec2 cp = vFxW.xz + fxSun.xz / max( fxSun.y, 0.2 ) * ( 400.0 - vFxW.y ) - fxWind * fxTime;
    float cs = fxFbm( cp * fxCloudScale * 0.25 );
    float sh = 1.0 - fxCloud * smoothstep( 0.44, 0.64, cs );
    reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh;
  }
  #if FX_Q >= 1 && defined( FX_SSS ) && NUM_DIR_LIGHTS > 0
  if ( fxSSS > 0.001 ) { // directLight = the last directional light (the sun), already shadowed
    float ndl = dot( geometryNormal, directLight.direction );
    float back = pow( clamp( dot( geometryViewDir, -directLight.direction ), 0.0, 1.0 ), 4.0 );
    #if FX_SSS == 1
    // skin: light wraps past the terminator and comes back reddish; thin parts glow when back-lit
    float wrap = clamp( ( ndl + 0.45 ) / 1.45, 0.0, 1.0 ) - clamp( ndl, 0.0, 1.0 );
    reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3( 1.0, 0.42, 0.26 ) * ( wrap * 0.75 + back * 0.18 ) * fxSSS;
    #else
    // leaves and grass: light through the blade, strongest looking toward the sun
    float thru = back * 0.85 + clamp( -ndl, 0.0, 1.0 ) * 0.35;
    reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3( 0.95, 1.1, 0.55 ) * thru * fxSSS;
    #endif
  }
  #endif
  #if FX_Q >= 1
  if ( fxCaustK > 0.001 ) {
    float fxDp = fxWaterY - vFxW.y; // > 0 under water
    float fxBand = smoothstep( -0.45, 0.05, fxDp ) * ( 1.0 - smoothstep( 2.0, 9.0, fxDp ) ) * smoothstep( 0.3, 0.6, vFxN.y + 0.4 );
    fxBand *= 1.0 - smoothstep( 45.0, 110.0, length( vFxW - cameraPosition ) );
    fxBand *= smoothstep( -5.0, 0.5, dot( vFxW.xz, fxShore.xy ) + fxShore.z ); // only near / beyond the shore line
    if ( fxBand > 0.001 ) {
      vec2 cp = vFxW.xz - fxSun.xz / max( fxSun.y, 0.3 ) * max( fxDp, 0.0 );
      float c = fxCaustic( cp * 4.0, fxTime * 4.0 );
      float k = fxBand * fxCaustK * mix( 0.7, 1.0, smoothstep( 0.0, 1.5, fxDp ) );
      reflectedLight.directDiffuse *= 1.0 + k * ( c * 3.2 - 0.25 ) * vec3( 0.9, 1.0, 1.05 );
    }
  }
  #endif`;

  // alpha to coverage: a soft alpha over about one pixel around the cut-out threshold drives the MSAA coverage
  const A2C_TEST = `#ifdef USE_ALPHATEST
    float vgA2C = clamp( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 1e-4 ) + 0.5, 0.0, 1.0 );
    if ( vgA2C <= 0.0 ) discard;
  #else
    float vgA2C = 1.0;
  #endif`;
  const SSS = { skin: 1, leaf: 2 };
  function inject(sh, q, sss, a2c) {
    for (const k in U) sh.uniforms[k] = U[k];
    const oct = q <= 0 ? 2 : 3; // 3: raindrop ripples in puddles
    const defs = '#define FX_OCT ' + oct + '\n' + (q > 0 ? '#define FX_Q ' + q + '\n' + (sss ? '#define FX_SSS ' + sss + '\n' : '') : '#define FX_Q 0\n');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <fog_vertex>', VERT);
    sh.fragmentShader = defs + sh.fragmentShader
      .replace('#include <common>', FRAG_PARS)
      .replace('#include <metalnessmap_fragment>', FRAG_SURF)
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      .replace('#include <lights_fragment_begin>', FRAG_LIGHT);
    if (a2c) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', A2C_TEST)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a = vgA2C;');
  }

  const noop = THREE.Material.prototype.onBeforeCompile;
  function patchMaterial(m) {
    if (!m || !m.isMeshStandardMaterial || (m.userData && (m.userData.vgfx || m.userData.noFX))) return false;
    if (m.transparent && m.opacity < 0.99) return false; // glass, decals: leave alone
    m.userData.vgfx = true;
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, q = quality, sss = SSS[m.userData.sss] || 0;
    const a2c = q >= 2 && m.alphaTest > 0 && !m.transparent && !m.userData.noA2C;
    if (a2c) m.alphaToCoverage = true;
    const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && prev !== noop;
    m.onBeforeCompile = function (sh, r) { if (own) prev.call(this, sh, r); inject(sh, q, sss, a2c); };
    const ownKey = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    m.customProgramCacheKey = function () { return (ownKey ? prevKey.call(this) : '') + '|vgfx2q' + q + 's' + sss + (a2c ? 'a' : ''); };
    m.needsUpdate = true;
    return true;
  }
  FX.patchMaterial = patchMaterial;

  // Patch every standard material in the scene once. opts.quality: 0 (Low) .. 3 (Ultra), kept from the first call.
  FX.patchScene = function (scene, opts) {
    if (!scene) return 0;
    if (opts && opts.quality !== undefined) quality = +opts.quality;
    let n = 0;
    scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      if (Array.isArray(m)) { for (const x of m) if (patchMaterial(x)) n++; } else if (patchMaterial(m)) n++;
    });
    return n;
  };
  FX.setQuality = (q) => { quality = +q; };
})(typeof window !== 'undefined' ? window : globalThis);
