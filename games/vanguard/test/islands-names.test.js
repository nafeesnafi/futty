// Island names (run: node --test games/vanguard/test/islands-names.test.js)
// The seven islands carry Bangladesh's division names as in Mustafa City (Mymensingh left out), Chattogram the
// capital; every island has an English and a Bangla name and a role; the old invented names are gone from the game.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
require('../js/islands/world.js');
const I = globalThis.VG.Islands;

const DIVISIONS = {
  city: ['Chattogram', 'চট্টগ্রাম'], airport: ['Dhaka', 'ঢাকা'], jungle: ['Sylhet', 'সিলেট'], beach: ['Rajshahi', 'রাজশাহী'],
  port: ['Khulna', 'খুলনা'], village: ['Barishal', 'বরিশাল'], army: ['Rangpur', 'রংপুর'],
};
const OLD = ['Nil Nagar', 'Bandar Char', 'Megh Bandar', 'Sonali Saikat', 'Sabuj Pahar', 'Jele Para', 'Durjoy Ghati',
  'নীল নগর', 'বন্দর চর', 'মেঘ বন্দর', 'সোনালি সৈকত', 'সবুজ পাহাড়', 'জেলে পাড়া', 'দুর্জয় ঘাঁটি',
  'Durjoy', 'দুর্জয়', 'Megh Stunt', 'মেঘ স্টান্ট', 'Saikat Snack', 'Saikat ferry'];
// a line Montasir recorded himself (assets/voice/recorded, id 65b200c8): its text is the key of the recording,
// so it keeps the old name until it is recorded again
const RECORDED_KEEP = ['নৌকাত উডন, বন্দর চর যাইবান না?', 'Climb aboard, going to Bandar Char?'];

test('the seven islands are the divisions, Chattogram the capital', () => {
  assert.strictEqual(I.ISLANDS.length, 7);
  const got = Object.fromEntries(I.ISLANDS.map(i => [i.id, [i.name, i.bn]]));
  assert.deepStrictEqual(got, DIVISIONS);
  assert.ok(!I.ISLANDS.some(i => /Mymensingh|ময়মনসিংহ/.test(i.name + i.bn)), 'Mymensingh is left out');
  const city = I.byId.city;
  assert.ok(I.ISLANDS.every(i => i.R <= city.R), 'Chattogram is the biggest island');
  assert.ok(/Capital/.test(city.role) && /রাজধানী/.test(city.roleBn), 'Chattogram is the capital');
});

test('every island has an English and a Bangla name and role', () => {
  for (const isl of I.ISLANDS) {
    assert.ok(/^[A-Z][a-z]+$/.test(isl.name), isl.id + ' English name');
    assert.ok(/^[\u0980-\u09FF]+$/.test(isl.bn), isl.id + ' Bangla name');
    assert.ok(isl.role && isl.role.length > 10, isl.id + ' role');
    assert.ok(/[\u0980-\u09FF]/.test(isl.roleBn || ''), isl.id + ' Bangla role');
  }
});

test('each island zone is named after its division', () => {
  for (const z of I.zones.filter(z => z.kind === z.island)) {
    const [en, bn] = DIVISIONS[z.island];
    assert.ok(z.name.indexOf(en) >= 0, z.name + ' names ' + en);
    assert.ok(z.bn.indexOf(bn) >= 0, z.bn + ' names ' + bn);
  }
});

test('no old island name is left in the game', () => {
  const root = path.join(__dirname, '..');
  const files = fs.readdirSync(path.join(root, 'js', 'islands')).map(f => path.join('js', 'islands', f))
    .concat(fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => path.join('js', f)), ['index.html']);
  for (const f of files) {
    let t = fs.readFileSync(path.join(root, f), 'utf8');
    for (const k of RECORDED_KEEP) t = t.split(k).join('');
    for (const o of OLD) assert.ok(t.indexOf(o) < 0, `${f} still says ${o}`);
  }
});

test('AERD (Amateur Experimental Rocketry Dhaka) stands on Dhaka', () => {
  for (const k of ['aerd', 'launchpad']) {
    const z = I.zones.find(q => q.kind === k);
    assert.strictEqual(z.island, 'airport', k + ' zone on Dhaka');
    assert.strictEqual(I.islandAt(z.x, z.z).id, 'airport', k + ' on Dhaka land');
  }
  assert.strictEqual(I.islandAt(I.LAUNCH.x, I.LAUNCH.z).id, 'airport');
  const rw = I.RUNWAY, L = I.LAUNCH;
  assert.ok(L.z - L.r > rw.z1 + 150, 'the pad is well clear of the runway');
});
