// Shader lint (dev tool, no browser, no GPU): node tools/shader-lint.js [settings]   (settings: 0,1,2,3, default all)
// Builds the Islands scene in node for a graphics setting (tools/islands-harness.js), then assembles the GLSL that
// three.js would compile for every material in the scene (built-in shader + onBeforeCompile patches + #include
// chunks, the game's ShaderChunk patches included) and for every post-processing pass (post.js compiles them all at
// setup), and checks what can be checked without a GPU:
//   - (), {} and [] balance;
//   - every function called is defined in the source (or is a GLSL built-in, a constructor, a struct or a macro);
//   - the game's own patches landed (markers expected for the setting are present).
// It is no compiler: types and undeclared variables are not checked. It catches the usual patch mistakes: a chunk
// anchor that moved, a helper function dropped by an edit, a broken bracket in a long template string.
'use strict';
const H = require('./islands-harness.js');

const BUILTIN = new Set(('radians degrees sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh pow exp log exp2 log2 sqrt ' +
  'inversesqrt abs sign floor trunc round roundEven ceil fract mod modf min max clamp mix step smoothstep isnan isinf floatBitsToInt ' +
  'floatBitsToUint intBitsToFloat uintBitsToFloat packSnorm2x16 unpackSnorm2x16 packUnorm2x16 unpackUnorm2x16 packHalf2x16 unpackHalf2x16 ' +
  'length distance dot cross normalize faceforward reflect refract matrixCompMult outerProduct transpose determinant inverse lessThan ' +
  'lessThanEqual greaterThan greaterThanEqual equal notEqual any all not textureSize texture textureProj textureLod textureOffset texelFetch ' +
  'texelFetchOffset textureProjOffset textureLodOffset textureProjLod textureProjLodOffset textureGrad textureGradOffset textureProjGrad ' +
  'textureProjGradOffset dFdx dFdy fwidth texture2D textureCube texture2DProj texture2DLodEXT textureCubeLodEXT texture2DGradEXT ' +
  'textureCubeGradEXT texture2DLod textureCubeLod ' +
  'float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 mat2x2 mat2x3 mat2x4 mat3x2 ' +
  'mat3x3 mat3x4 mat4x2 mat4x3 mat4x4 if for while switch return defined ' +
  // added by three.js in the program prefix
  'toneMapping linearToOutputTexel').split(/\s+/));

const LIB = { MeshStandardMaterial: 'standard', MeshPhysicalMaterial: 'physical', MeshBasicMaterial: 'basic', MeshLambertMaterial: 'lambert',
  MeshPhongMaterial: 'phong', MeshToonMaterial: 'toon', MeshMatcapMaterial: 'matcap', MeshNormalMaterial: 'normal', MeshDepthMaterial: 'depth',
  MeshDistanceMaterial: 'distanceRGBA', LineBasicMaterial: 'basic', LineDashedMaterial: 'dashed', PointsMaterial: 'points', SpriteMaterial: 'sprite',
  ShadowMaterial: 'shadow' };

function resolve(src, chunks, depth) {
  if (depth > 8) return src;
  return src.replace(/^[ \t]*#include +<([\w.]+)>/gm, (m, name) => {
    if (!(name in chunks)) return '#error missing chunk ' + name;
    return resolve(chunks[name], chunks, depth + 1);
  });
}
function stripComments(s) { return s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ''); }

// problems in one GLSL source: { braces: {'()': diff, ...}, missing: Set, chunk: string|null }
function scan(src) {
  const s = stripComments(src);
  const code = s.replace(/^[ \t]*#(?!define).*$/gm, ''); // preprocessor conditions are not calls
  const braces = {};
  for (const [o, c] of [['(', ')'], ['{', '}'], ['[', ']']]) braces[o + c] = (code.split(o).length - 1) - (code.split(c).length - 1);
  const defined = new Set();
  for (const m of s.matchAll(/\b(?:void|float|int|uint|bool|[biu]?vec[234]|mat[234](?:x[234])?|[A-Z]\w*)\s+(\w+)\s*\(/g)) defined.add(m[1]);
  for (const m of s.matchAll(/#define\s+(\w+)\s*\(/g)) defined.add(m[1]);
  for (const m of s.matchAll(/#define\s+(\w+)\s+(\w+)\b/g)) defined.add(m[1]);
  for (const m of s.matchAll(/\bstruct\s+(\w+)/g)) defined.add(m[1]);
  const missing = new Set();
  for (const m of code.matchAll(/(?<![\w.])([A-Za-z_]\w*)\s*\(/g)) if (!BUILTIN.has(m[1]) && !defined.has(m[1])) missing.add(m[1]);
  const ch = s.match(/#error missing chunk \S+/);
  return { braces, missing, chunk: ch ? ch[0] : null };
}
// problems of a source, ignoring what the unpatched built-in shader (base) already shows: three's own chunks keep
// braces and calls inside #if branches this tool does not evaluate
function lint(src, base) {
  const a = scan(src), b = base ? scan(base) : { braces: { '()': 0, '{}': 0, '[]': 0 }, missing: new Set() };
  const out = [];
  if (a.chunk) out.push(a.chunk);
  for (const k in a.braces) if (a.braces[k] !== b.braces[k]) out.push(`unbalanced ${k}: ${a.braces[k] - b.braces[k] > 0 ? 'more opening' : 'more closing'} (${a.braces[k] - b.braces[k]})`);
  const miss = [...a.missing].filter(n => !b.missing.has(n));
  if (miss.length) out.push('called but not defined: ' + miss.join(', '));
  return out;
}
// the source three.js would compile for a material (fragment and vertex), with onBeforeCompile applied
function assemble(THREE, m, fr) {
  let vs, fs;
  if (m.isShaderMaterial) { vs = m.vertexShader; fs = m.fragmentShader; }
  else {
    const lib = THREE.ShaderLib[LIB[m.type]];
    if (!lib) return null;
    vs = lib.vertexShader; fs = lib.fragmentShader;
  }
  const sh = { vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, m.uniforms || {}), defines: Object.assign({}, m.defines || {}) };
  if (typeof m.onBeforeCompile === 'function') m.onBeforeCompile(sh, fr);
  const C = THREE.ShaderChunk;
  return { vs: resolve(sh.vertexShader, C, 0), fs: resolve(sh.fragmentShader, C, 0), patched: sh.vertexShader !== vs || sh.fragmentShader !== fs,
    baseVs: m.isShaderMaterial ? null : resolve(vs, C, 0), baseFs: m.isShaderMaterial ? null : resolve(fs, C, 0) };
}

function run(gfx) {
  const r = H.build(gfx, false, { wx: 'golden' });
  const { THREE, VG, G } = r;
  const post = [];
  const fr = {
    shadowMap: { enabled: gfx > 0, autoUpdate: true, type: THREE.PCFSoftShadowMap }, autoClear: true, toneMapping: 0, toneMappingExposure: 1,
    capabilities: { isWebGL2: true, maxSamples: 4 }, _pr: 1, getPixelRatio() { return this._pr; }, setPixelRatio(p) { this._pr = p; }, setSize() {},
    getDrawingBufferSize: (v) => v.set(1920, 1080), getSize: (v) => v.set(1920, 1080), setRenderTarget() {}, getRenderTarget: () => null,
    getClearColor: (c) => c, getClearAlpha: () => 1, setClearColor() {}, clear() {}, render() {}, dispose() {},
    compile(o) { if (o && o.material) post.push(o.material); },
  };
  VG.Post.init(fr, gfx);
  if (VG.Render.init) VG.Render.init(fr, gfx, G);
  r.settle(2, 1 / 30);
  const mats = new Map();
  r.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m && !mats.has(m)) mats.set(m, o.name || o.type); });
  const problems = [], seen = new Set();
  let n = 0;
  const check = (label, m) => {
    const a = assemble(THREE, m, fr);
    if (!a) return null;
    const key = a.vs + '\u0000' + a.fs;
    if (seen.has(key)) return a;
    seen.add(key); n++;
    for (const [stage, src, base] of [['vertex', a.vs, a.baseVs], ['fragment', a.fs, a.baseFs]]) for (const p of lint(src, base)) problems.push(`${label} (${m.type}${m.name ? ' "' + m.name + '"' : ''}) ${stage}: ${p}`);
    return a;
  };
  const found = {};
  for (const [m, label] of mats) {
    const a = check(label, m);
    if (!a) continue;
    if (/vgA2C/.test(a.fs)) found.a2c = true;
    if (/wiHash/.test(a.fs)) found.winInt = true;
    if (/wMark/.test(a.fs)) found.water = true;
    if (/vgShadowEdge/.test(a.fs)) found.shadowEdge = true;
  }
  post.forEach((m, i) => { const a = check('post#' + i, m); if (a && /\bSTEPS\b/.test(a.fs) && /waterY/.test(a.fs)) found.ssr = true; });
  // markers each setting must have (graphics pass 2)
  const want = { water: true, shadowEdge: gfx >= 1, a2c: gfx >= 2, winInt: gfx >= 2, ssr: gfx >= 2 };
  for (const k in want) if (want[k] && !found[k]) problems.push(`marker missing on gfx ${gfx}: ${k}`);
  return { gfx, materials: n, post: post.length, problems, errors: r.errors.slice(0, 5) };
}

module.exports = { run, lint, assemble };

if (require.main === module) {
  const sets = (process.argv[2] || '0,1,2,3').split(',').map(Number);
  let bad = 0;
  for (const g of sets) {
    const res = run(g);
    console.log(`gfx ${g}: ${res.materials} shader sources, ${res.post} post passes, ${res.problems.length} problems`);
    for (const p of res.problems) console.log('  ' + p);
    bad += res.problems.length;
  }
  process.exitCode = bad ? 1 : 0;
}
