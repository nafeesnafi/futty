// Photographic PBR materials (colour, normal and roughness maps) from Poly Haven, CC0 1.0 (public domain).
// Each set lives in assets/pbr/<set>/ with a LICENSE.txt. If a file cannot be loaded, the procedural
// texture stays in place, so the game never breaks because of a missing image.
(function () {
  const VG = window.VG;
  const loader = new THREE.TextureLoader();
  const cache = {};
  const BASE = 'assets/pbr/';

  // Load one map. srgb: true for colour, false for normal and roughness data.
  function load(set, name, srgb, repeat) {
    const key = set + '/' + name + '/' + repeat;
    if (cache[key]) return cache[key];
    const t = loader.load(BASE + set + '/' + name + '.jpg', undefined, undefined, function () { /* keep procedural */ });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache[key] = t;
    return t;
  }

  // A full PBR set for a material: { map, normalMap, roughnessMap }. repeat = tiles per metre-ish.
  VG.PBR = {
    set(name, repeat) {
      return {
        map: load(name, 'diff', true, repeat),
        normalMap: load(name, 'nor_gl', false, repeat),
        roughnessMap: load(name, 'rough', false, repeat),
      };
    },
  };
})();
