// What three.js r160 would draw for one frame, without WebGL: walks the scene the way WebGLRenderer.projectObject
// and WebGLShadowMap.renderObject do (visibility, layers, frustum culling, material groups, instancing) and counts
// draw calls, triangles, shadow-pass draw calls (per shadow-casting light / cube face), lights, transparent draws
// and distinct shader programs (approximate key). Pure counting: nothing in the scene is changed except LOD levels,
// which the renderer would also update.
'use strict';

function makeCounter(THREE) {
  const frustum = new THREE.Frustum(), m4 = new THREE.Matrix4(), sphere = new THREE.Sphere();

  function tris(obj, geo, group) {
    if (!(obj.isMesh)) return 0;
    const idx = geo.index, pos = geo.attributes && geo.attributes.position;
    const total = idx ? idx.count : pos ? pos.count : 0;
    let start = geo.drawRange.start, count = Math.min(geo.drawRange.count, total - start);
    if (group) { const s = Math.max(start, group.start), e = Math.min(start + count, group.start + group.count); start = s; count = Math.max(0, e - s); }
    let t = count / 3;
    if (obj.isInstancedMesh) t *= obj.count;
    else if (geo.isInstancedBufferGeometry) t *= Math.min(geo.instanceCount, Infinity);
    return t;
  }
  // programs: material type + the features that change the shader
  function progKey(obj, mat) {
    const k = [mat.type, !!mat.map, !!mat.normalMap, !!mat.roughnessMap, !!mat.metalnessMap, !!mat.emissiveMap, !!mat.aoMap, !!mat.alphaMap, !!mat.envMap,
      mat.vertexColors, !!obj.isInstancedMesh, !!(obj.isInstancedMesh && obj.instanceColor), !!obj.isSkinnedMesh, mat.transparent, mat.alphaTest > 0, mat.side, mat.flatShading,
      mat.fog, !!obj.receiveShadow];
    if (mat.customProgramCacheKey) { try { k.push(mat.customProgramCacheKey()); } catch (_) { /* ignore */ } }
    if (mat.isShaderMaterial) k.push(mat.vertexShader.length + ':' + mat.fragmentShader.length + ':' + JSON.stringify(mat.defines || {}));
    return k.join('|');
  }
  function visibleMats(obj) {
    const geo = obj.geometry, mat = obj.material;
    if (Array.isArray(mat)) {
      const out = [];
      for (const g of geo.groups) { const m = mat[g.materialIndex]; if (m && m.visible) out.push([m, g]); }
      return out;
    }
    if (!mat || !mat.visible) return [];
    return [[mat, null]];
  }

  // camera pass: { calls, tris, transparent, programs:Set, lights, shadowLights, byName: Map(name -> calls) }
  function camPass(scene, camera) {
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(m4);
    const r = { calls: 0, tris: 0, transparent: 0, programs: new Set(), lights: 0, shadowLights: [], objects: [], instances: 0 };
    (function walk(o) {
      if (o.visible === false) return;
      const ok = o.layers.test(camera.layers);
      if (ok) {
        if (o.isLight) { r.lights++; if (o.castShadow && o.shadow) r.shadowLights.push(o); }
        else if (o.isLOD) { if (o.autoUpdate) o.update(camera); }
        else if (o.isSprite) {
          if (!o.frustumCulled || frustum.intersectsSprite(o)) if (o.material.visible) { r.calls++; r.tris += 2; if (o.material.transparent) r.transparent++; r.programs.add(progKey(o, o.material)); r.objects.push([o, 1, 2]); }
        } else if (o.isMesh || o.isLine || o.isPoints) {
          if (!o.frustumCulled || frustum.intersectsObject(o)) {
            let c = 0, t = 0;
            for (const [m, g] of visibleMats(o)) {
              c++; const tt = tris(o, o.geometry, g); t += tt;
              if (m.transparent) r.transparent++;
              r.programs.add(progKey(o, m));
            }
            if (o.isInstancedMesh) r.instances += o.count;
            r.calls += c; r.tris += t; if (c) r.objects.push([o, c, t]);
          }
        }
      }
      for (const ch of o.children) walk(ch);
    })(scene);
    return r;
  }

  // shadow pass for one light: { calls, tris, faces }
  function shadowPass(scene, light, camera) {
    const sh = light.shadow, r = { calls: 0, tris: 0, faces: 1, objects: [] };
    light.updateMatrixWorld(true); if (light.target) light.target.updateMatrixWorld(true);
    const faces = light.isPointLight ? 6 : 1;
    r.faces = faces;
    for (let f = 0; f < faces; f++) {
      sh.updateMatrices(light, f);
      const fr = sh.getFrustum();
      (function walk(o) {
        if (o.visible === false) return;
        if (o.layers.test(sh.camera.layers) && (o.isMesh || o.isLine || o.isPoints) && o.castShadow) {
          if (!o.frustumCulled || fr.intersectsObject(o)) {
            let c = 0, t = 0;
            for (const [, g] of visibleMats(o)) { c++; t += tris(o, o.geometry, g); }
            r.calls += c; r.tris += t; if (c) r.objects.push([o, c, t]);
          }
        }
        for (const ch of o.children) walk(ch);
      })(scene);
    }
    return r;
  }

  function frame(scene, camera, renderer) {
    const cp = camPass(scene, camera);
    const shadowOn = renderer ? renderer.shadowMap.enabled : true;
    const sp = { calls: 0, tris: 0, lights: 0, objects: [] };
    if (shadowOn) for (const l of cp.shadowLights) {
      const s = shadowPass(scene, l, camera);
      sp.calls += s.calls; sp.tris += s.tris; sp.lights++; sp.objects.push(...s.objects);
    }
    return { calls: cp.calls, tris: Math.round(cp.tris), transparent: cp.transparent, programs: cp.programs.size, lights: cp.lights,
      shadowCalls: sp.calls, shadowTris: Math.round(sp.tris), shadowLights: sp.lights, instances: cp.instances, objects: cp.objects, shadowObjects: sp.objects };
  }

  // biggest contributors by name (calls, tris), for finding offenders
  function top(objects, n, key, cat) {
    const by = new Map();
    for (const [o, c, t] of objects) {
      let nm = o.name || '', p = o.parent;
      while (!nm && p) { nm = p.name ? p.name + '>' : ''; p = p.parent; }
      nm = (nm || '(unnamed ' + o.type + ')').replace(/#\d+$/, '#');
      if (cat) nm = nm.replace(/[-|#>].*$/, '');
      const e = by.get(nm) || { name: nm, calls: 0, tris: 0, n: 0 };
      e.calls += c; e.tris += t; e.n++; by.set(nm, e);
    }
    return [...by.values()].sort((a, b) => b[key || 'calls'] - a[key || 'calls']).slice(0, n || 20);
  }
  return { camPass, shadowPass, frame, top };
}

module.exports = { makeCounter };
