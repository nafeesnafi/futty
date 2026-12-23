// Islands: Montasir Mustafa, chairman of the Mustafa Group (the owner's own photos, by his request).
// Places a giant portrait banner on the Mustafa Group HQ facade, a framed portrait with a nameplate in the
// HQ lobby, and photo billboards near the spawn and at the AERD launch site; names the free-roam player.
// Photos: assets/people/*.jpg. Optional module: if anything is missing it does nothing.
(function () {
  const VG = window.VG = window.VG || {};
  const I = VG.Islands = VG.Islands || {};
  const C = VG.Chairman = { NAME: 'Montasir Mustafa', NAME_BN: 'মুনতাসির মুস্তাফা' };
  const DIR = 'assets/people/';
  let root = null, pending = false, waitT = 0, world = null;

  function loadImg(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }
  // photo (cover-fit) with a caption band underneath, in English and Bangla
  async function poster(file, en, bn, w, h, band) {
    const im = await loadImg(DIR + file);
    if (VG.Signs && VG.Signs.ready) { try { await VG.Signs.ready; } catch (_) { /* system fonts */ } }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), ph = Math.round(h * (1 - band));
    const s = Math.max(w / im.width, ph / im.height), dw = im.width * s, dh = im.height * s;
    g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
    g.drawImage(im, (w - dw) / 2, Math.min(0, (ph - dh) * 0.25), dw, dh);
    if (band > 0) {
      const y0 = ph;
      g.fillStyle = '#0b2545'; g.fillRect(0, y0, w, h - y0);
      g.fillStyle = '#d4a017'; g.fillRect(0, y0, w, Math.max(4, h * 0.012));
      g.textAlign = 'center'; g.fillStyle = '#fff';
      const bh = h - y0;
      const fit = (txt, weight, size, y) => { // shrink until the line fits the board
        let px = size; do { g.font = `${weight} ${Math.round(px)}px "Noto Sans Bengali", "Nirmala UI", "Segoe UI", sans-serif`; px *= 0.92; } while (g.measureText(txt).width > w * 0.94 && px > 8);
        g.fillText(txt, w / 2, y);
      };
      fit(bn, 'bold', bh * 0.36, y0 + bh * 0.45);
      g.fillStyle = '#d4a017'; fit(en, '600', bh * 0.24, y0 + bh * 0.82);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function panel(tex, w, h, glow) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow == null ? 0.3 : glow });
    m.userData.noFX = true;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }
  function frame(w, h, d, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.6 }));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // freestanding billboard on two posts, facing yaw
  function billboard(tex, x, z, yaw, w, h) {
    const g = new THREE.Group(), y = (I.heightAt ? I.heightAt(x, z) : 0);
    const post = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.6, metalness: 0.5 });
    for (const sx of [-w * 0.32, w * 0.32]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6, 10), post); p.position.set(sx, 3, -0.2); p.castShadow = true; g.add(p); }
    const fr = frame(w + 0.4, h + 0.4, 0.3, 0x1c1f22); fr.position.set(0, 6 + h / 2, -0.2); g.add(fr);
    const pic = panel(tex, w, h, 0.35); pic.position.set(0, 6 + h / 2, -0.04); g.add(pic);
    g.position.set(x, y, z); g.rotation.y = yaw;
    return g;
  }
  // building-local (x along width, z toward the front) -> world, as in buildings.js
  function xf(b, x, z) {
    const lx = x - b.W / 2, lz = z - b.D / 2;
    switch (b.q) { case 0: return [b.cx + lx, b.cz + lz]; case 1: return [b.cx + lz, b.cz - lx]; case 2: return [b.cx - lx, b.cz - lz]; default: return [b.cx - lz, b.cz + lx]; }
  }
  const YAW = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

  async function place() {
    const B = VG.Buildings, marks = (B && B.landmarks) || [];
    const hqMark = marks.find(m => m.key === 'hq');
    const hq = hqMark && (B.list || []).find(b => b.id === hqMark.id);
    if (!hq) return false;
    const scene = world.scene, R = root = new THREE.Group(); R.name = 'isChairman'; scene.add(R);
    const [portrait, warehouse, rocket] = await Promise.all([
      poster('montasir-portrait.jpg', 'Montasir Mustafa · Chairman, Mustafa Group of Industries', C.NAME_BN + ' · চেয়ারম্যান', 1024, 1280, 0.18),
      poster('montasir-warehouse.jpg', 'Mustafa Group of Industries · Chairman ' + C.NAME, 'মুস্তাফা গ্রুপ অব ইন্ডাস্ট্রিজ', 1280, 1024, 0.2),
      poster('montasir-rocketry.jpg', 'AERD · Amateur Experimental Rocketry Dhaka · ' + C.NAME, 'এআরডি · মহাকাশের পথে বাংলাদেশ', 960, 1280, 0.2),
    ]);
    if (root !== R) return true; // mode stopped meanwhile
    const yaw = YAW[hq.q], y0 = hq.y0 || 0;
    // giant banner on the HQ front facade
    { const [x, z] = xf(hq, hq.W / 2, hq.D + 0.75); const s = Math.min(hq.W * 0.55, 16);
      const fr = frame(s + 0.6, s * 1.25 + 0.6, 0.25, 0xd4a017); fr.position.set(x, y0 + 14 + s * 0.625, z); fr.rotation.y = yaw; R.add(fr);
      const p = panel(portrait, s, s * 1.25, 0.45); const [px, pz] = xf(hq, hq.W / 2, hq.D + 0.9); p.position.set(px, y0 + 14 + s * 0.625, pz); p.rotation.y = yaw; R.add(p); }
    // framed portrait inside the lobby, on the back wall facing the door
    { const [x, z] = xf(hq, hq.W / 2, 0.45);
      const fr = frame(2.3, 2.8, 0.08, 0xb8860b); fr.position.set(x, y0 + 2.4, z); fr.rotation.y = yaw; R.add(fr);
      const p = panel(portrait, 2, 2.5, 0.25); const [px, pz] = xf(hq, hq.W / 2, 0.5); p.position.set(px, y0 + 2.4, pz); p.rotation.y = yaw; R.add(p); }
    // billboard near the spawn, facing it
    const sp = I.spawn || (typeof I.spawnAt === 'function' ? I.spawnAt() : null);
    if (sp) { const a = (sp.yaw || 0) + 0.5, x = sp.x - Math.sin(a) * 26, z = sp.z - Math.cos(a) * 26; R.add(billboard(warehouse, x, z, Math.atan2(sp.x - x, sp.z - z), 10, 8)); }
    // billboard at the AERD launch site
    const lp = (I.zones || []).find(q => q.kind === 'launchpad');
    if (lp) { // first dry, fairly flat spot on a ring around the pad
      let best = null;
      for (let r = 45; r <= 120 && !best; r += 15) for (let k = 0; k < 24 && !best; k++) {
        const a = k / 24 * Math.PI * 2, x = lp.x + Math.cos(a) * r, z = lp.z + Math.sin(a) * r;
        if (I.isWater && I.isWater(x, z)) continue;
        const h = I.heightAt ? I.heightAt(x, z) : 0;
        if (h < 1 || Math.abs((I.heightAt ? I.heightAt(x + 4, z) : 0) - h) > 1.5) continue;
        best = { x, z };
      }
      if (best) R.add(billboard(rocket, best.x, best.z, Math.atan2(lp.x - best.x, lp.z - best.z) + Math.PI, 7.5, 10));
    }
    return true;
  }

  function tick(dt) {
    const G = VG.Game;
    if (world && G && G.player && G.player.name === 'You' && G.built === 'islands') G.player.name = C.NAME; // islands names the player 'You' after hooks run
    if (!pending) return;
    waitT += dt;
    if (waitT > 60) { pending = false; return; }
    const B = VG.Buildings;
    if (B && B.landmarks && B.landmarks.length && B.list && B.list.length) {
      pending = false;
      place().catch(e => console.warn('[chairman]', e));
    }
  }
  function start(w) {
    world = w; pending = true; waitT = 0;
    const G = VG.Game;
    if (G && G.player) G.player.name = C.NAME;
    if (VG.ticks && VG.ticks.indexOf(tick) < 0) VG.ticks.push(tick);
  }
  function stop() {
    pending = false; world = null;
    if (root) {
      if (root.parent) root.parent.remove(root);
      root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      root = null;
    }
    const G = VG.Game; if (G && G.player && G.player.name === C.NAME) G.player.name = 'You';
  }
  I.hooks = I.hooks || [];
  I.hooks.push({ name: 'chairman', start, stop });
})();
