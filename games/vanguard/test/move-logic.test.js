// node --test games/vanguard/test/move*.test.js
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./move-helpers');

const VG = load(['physics.js', 'player.js']);
const M = VG.Move;

// the defaults and migration options game.js uses
const DEF = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', crouch: 'KeyC', crouchHold: 'ControlLeft',
  jump: 'Space', leanL: 'KeyQ', leanR: 'KeyE', fire: 'Mouse0', ads: 'Mouse2', reload: 'KeyR', w1: 'Digit1', w2: 'Digit2', w3: 'Digit3',
  uav: 'Digit4', air: 'Digit5', board: 'Tab', fps: 'Backquote', talk: 'KeyV', light: 'KeyL', nv: 'KeyN', use: 'KeyF',
};
const OPTS = { moved: { use: 'KeyE', fps: 'KeyF' }, marker: ['leanL', 'leanR'], fallback: { leanL: ['KeyZ'], leanR: ['KeyX'], use: ['KeyG'], fps: ['F2'] } };
// what the previous build saved: every action, with the old defaults
const OLD = Object.assign({}, DEF, { use: 'KeyE', fps: 'KeyF' }); delete OLD.leanL; delete OLD.leanR;

const noDupes = (b) => {
  const seen = new Map();
  for (const a in b) if (b[a]) { assert.ok(!seen.has(b[a]), `${b[a]} bound to ${seen.get(b[a])} and ${a}`); seen.set(b[a], a); }
};

test('no save: the defaults', () => {
  const b = M.migrateBinds(DEF, null, OPTS);
  assert.deepStrictEqual({ ...b }, DEF);
});

test('untouched save from the old build moves examine to F and the FPS counter to backquote', () => {
  const b = M.migrateBinds(DEF, OLD, OPTS);
  assert.strictEqual(b.use, 'KeyF');
  assert.strictEqual(b.fps, 'Backquote');
  assert.strictEqual(b.leanL, 'KeyQ');
  assert.strictEqual(b.leanR, 'KeyE');
  noDupes(b);
});

test('a stored custom key wins over a new default; the new action falls back or stays unbound', () => {
  const st = Object.assign({}, OLD, { reload: 'KeyQ', use: 'KeyE' }); // E is still the old default for use -> migrates
  const b = M.migrateBinds(DEF, st, OPTS);
  assert.strictEqual(b.reload, 'KeyQ');
  assert.strictEqual(b.leanL, 'KeyZ');
  assert.strictEqual(b.leanR, 'KeyE');
  noDupes(b);
  // spare key taken too: unbound
  const b2 = M.migrateBinds(DEF, Object.assign({}, st, { crouch: 'KeyZ' }), OPTS);
  assert.strictEqual(b2.leanL, null);
  noDupes(b2);
});

test('a user who moved fire to E keeps it; lean right goes to its spare key', () => {
  const b = M.migrateBinds(DEF, Object.assign({}, OLD, { fire: 'KeyE', use: 'Mouse0' }), OPTS);
  assert.strictEqual(b.fire, 'KeyE');
  assert.strictEqual(b.use, 'Mouse0');
  assert.strictEqual(b.leanR, 'KeyX');
  noDupes(b);
});

test('old save where something else already sits on F: examine falls back', () => {
  const b = M.migrateBinds(DEF, Object.assign({}, OLD, { reload: 'KeyF', fps: 'KeyP' }), OPTS);
  assert.strictEqual(b.reload, 'KeyF');
  assert.strictEqual(b.fps, 'KeyP');
  assert.strictEqual(b.use, 'KeyG');
  noDupes(b);
});

test('after migration the save is trusted: a deliberate examine = E stays', () => {
  const cur = M.migrateBinds(DEF, OLD, OPTS);
  // user swaps examine and lean right in the controls screen
  cur.use = 'KeyE'; cur.leanR = 'KeyF';
  const b = M.migrateBinds(DEF, JSON.parse(JSON.stringify(cur)), OPTS);
  assert.strictEqual(b.use, 'KeyE');
  assert.strictEqual(b.leanR, 'KeyF');
  noDupes(b);
});

test('unbound (null) entries survive, junk is ignored, duplicates in a save are dropped', () => {
  const b = M.migrateBinds(DEF, Object.assign({}, DEF, { talk: null, nv: 42, bogus: 'KeyK', light: 'KeyW' }), OPTS);
  assert.strictEqual(b.talk, null);
  assert.strictEqual(b.nv, 'KeyN');
  assert.ok(!('bogus' in b));
  assert.strictEqual(b.forward, 'KeyW');
  assert.notStrictEqual(b.light, 'KeyW');
  noDupes(b);
});

test('tactical sprint: lasts TAC_DUR, then recharges TAC_CD before it can start again', () => {
  const s = M.tacNew();
  assert.ok(M.tacTryStart(s));
  assert.ok(!M.tacTryStart(s), 'already on');
  let t = 0;
  while (s.on && t < 10) { M.tacStep(s, 0.05, true); t += 0.05; }
  assert.ok(Math.abs(t - M.TAC_DUR) < 0.06, 'ran ' + t);
  assert.ok(Math.abs(s.cd - M.TAC_CD) < 1e-9);
  assert.ok(!M.tacTryStart(s), 'recharging');
  let r = 0;
  while (s.cd > 0 && r < 10) { M.tacStep(s, 0.05, false); r += 0.05; }
  assert.ok(Math.abs(r - M.TAC_CD) < 0.06, 'recharged in ' + r);
  assert.ok(M.tacTryStart(s));
});

test('tactical sprint ends when the sprint ends (fire / ADS / stop); a short burst costs a shorter recharge', () => {
  const s = M.tacNew();
  M.tacTryStart(s);
  for (let i = 0; i < 10; i++) M.tacStep(s, 0.05, true); // 0.5 s
  M.tacStep(s, 0.05, false);
  assert.strictEqual(s.on, false);
  assert.ok(s.cd > 0 && s.cd < M.TAC_CD, 'cd ' + s.cd);
  assert.ok(s.cd >= M.TAC_CD * 0.35 - 1e-9);
});

test('tuning matches the spec', () => {
  assert.ok(M.TAC_MUL >= 1.2 && M.TAC_MUL <= 1.3);
  assert.ok(M.VAULT_H === 1.3 && M.MANTLE_H === 2.7);
  assert.ok(VG.Phys.LEDGE_CAP < 6);
});
