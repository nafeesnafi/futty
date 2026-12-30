// Islands economy (task 7): taka (৳) wallet and bank, shops (street food, a restaurant, an arms counter, a
// clothes shop, a vehicle dealer), ATMs, property and businesses that earn income, cash finds, and activities
// (a boat race with checkpoints, a street-cricket over). Every shop, brand and place name is invented.
//
// Public: VG.Islands.Econ (works before the mode starts, and in node for the pure parts)
//   balance() -> cash on hand, add(amount, reason) -> new balance, spend(amount, reason) -> bool,
//   canAfford(amount), owned(id) -> bool (property id, 'veh-<kind>' or 'outfit-<id>'), properties (defs),
//   onChange(fn) -> remover, fn(balance, delta, reason); unlock(itemId), isUnlocked(itemId);
//   bank(), outfit(), state(); open(shopId) / close() the purchase menu; intercept(building, use, player) for
//   buildings.js (hospital fee, arms counter menu, garage rental) -> true when handled.
//   choose({title, rows, grid?}) a panel of choices in the same window (lift floors, the caretaker, your bed);
//   openAt / useSite / siteLabel for the street counters of buildings.js; flat(id), rentFlat, buyFlat, sellFlat,
//   onHome(fn) for flats; outfitList(), wear(id) for the wardrobe.
// Pure (tests): newState, addMoney, spendMoney, accrue, collect, buyProp, sellProp, serialize, deserialize,
//   deposit, withdraw, deathLoss, HOME, homeOf, rentHome, buyHome, sellHome, homeTick, repairCost, CATALOG, PROPS, SITES, findSpot, raceCourse, raceNew, raceStep, racePrize,
//   cricketShot, cricketPrize.
// Runtime: Islands hook 'economy' (stalls, shopkeepers, signs, use prompts, map landmarks, wallet HUD, menus,
//   cash pickups, race buoys, cricket overlay). Saves to localStorage 'fsg.vanguard.islands.econ'.
(function (root) {
  const VG = root.VG = root.VG || {};
  const I = VG.Islands = VG.Islands || {};
  I.hooks = I.hooks || [];
  const E = I.Econ = I.Econ || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fin = (v) => typeof v === 'number' && isFinite(v);
  const MAX = 99999999;

  E.SAVE_KEY = 'fsg.vanguard.islands.econ';
  E.START_CASH = 2500;
  E.TAKA = '৳';
  const fmt = (n) => E.TAKA + Math.round(n).toLocaleString('en-IN');
  E.fmt = fmt;

  // =====================================================================================================
  // catalog: shops and their items (prices in taka)
  // =====================================================================================================
  // item: {id, name, bn, price, heal?, ammo?: weapon id | 'all' | 'extra', outfit?, vehicle?, boost?, lock?: true}
  // lock: hidden behind a level; missions call Econ.unlock(itemId)
  const CATALOG = {
    fuchka: { name: 'Mama\'s Fuchka Corner', bn: 'মামার ফুচকা কর্নার', kind: 'food', greet: ['ফুচকা খাবেন, মামা?', 'Fuchka, friend?'], items: [
      { id: 'fuchka', name: 'Fuchka plate', bn: 'ফুচকা', price: 60, heal: 25 },
      { id: 'chotpoti', name: 'Chotpoti', bn: 'চটপটি', price: 70, heal: 30 },
      { id: 'jhalmuri', name: 'Jhalmuri', bn: 'ঝালমুড়ি', price: 30, heal: 12 },
      { id: 'lassi', name: 'Sweet lassi', bn: 'মিষ্টি লাচ্ছি', price: 80, heal: 35 },
    ] },
    chaghor: { name: 'Kathal Chattar Cha Ghor', bn: 'কাঁঠাল চত্বর চা ঘর', kind: 'food', greet: ['গরম চা, এক কাপ?', 'Hot tea, one cup?'], items: [
      { id: 'cha', name: 'Milk tea', bn: 'দুধ চা', price: 15, heal: 8 },
      { id: 'lebu-cha', name: 'Lemon tea', bn: 'লেবু চা', price: 15, heal: 8 },
      { id: 'singara', name: 'Singara (2)', bn: 'সিঙ্গারা', price: 20, heal: 15 },
      { id: 'bonruti', name: 'Bun and banana', bn: 'বনরুটি কলা', price: 40, heal: 20 },
    ] },
    pitha: { name: 'Haat Pitha Stall', bn: 'হাটের পিঠা ঘর', kind: 'food', greet: ['গরম ভাপা পিঠা!', 'Hot steamed pitha!'], items: [
      { id: 'bhapa', name: 'Bhapa pitha', bn: 'ভাপা পিঠা', price: 25, heal: 15 },
      { id: 'chitoi', name: 'Chitoi pitha', bn: 'চিতই পিঠা', price: 25, heal: 15 },
      { id: 'daab', name: 'Green coconut', bn: 'ডাবের পানি', price: 60, heal: 30 },
    ] },
    snacks: { name: 'Padma Snack Point', bn: 'পদ্মা স্ন্যাক পয়েন্ট', kind: 'food', greet: ['ভাজা মাছ, টাটকা!', 'Fried fish, fresh!'], items: [
      { id: 'fried-fish', name: 'Fried pomfret', bn: 'রূপচাঁদা ভাজা', price: 180, heal: 55 },
      { id: 'kakra', name: 'Crab fry', bn: 'কাঁকড়া ভাজা', price: 220, heal: 60 },
      { id: 'daab2', name: 'Green coconut', bn: 'ডাবের পানি', price: 60, heal: 30 },
      { id: 'kulfi', name: 'Kulfi', bn: 'কুলফি', price: 40, heal: 15 },
    ] },
    darbar: { name: 'Nil Darbar Restaurant', bn: 'নীল দরবার রেস্তোরাঁ', kind: 'restaurant', greet: ['আসুন, বসুন! কী খাবেন?', 'Come, sit! What will you have?'], items: [
      { id: 'kacchi', name: 'Kacchi biryani', bn: 'কাচ্চি বিরিয়ানি', price: 350, heal: 100 },
      { id: 'bhuna', name: 'Beef bhuna with rice', bn: 'গরুর ভুনা ভাত', price: 280, heal: 90 },
      { id: 'ilish', name: 'Ilish curry with rice', bn: 'ইলিশ ভাত', price: 450, heal: 100 },
      { id: 'dal-bhat', name: 'Dal, bhaji and rice', bn: 'ডাল ভাজি ভাত', price: 120, heal: 60 },
      { id: 'borhani', name: 'Borhani', bn: 'বোরহানি', price: 60, heal: 20 },
      { id: 'feast', name: 'Family feast (2 min tough skin)', bn: 'ভোজ', price: 900, heal: 100, boost: 120, lock: true },
    ] },
    arms: { name: 'Shapla Arms Counter', bn: 'শাপলা অস্ত্র কাউন্টার', kind: 'weapons', greet: ['লাইসেন্স আছে তো?', 'Licence in order?'], items: [
      { id: 'ammo-ar', name: 'Rifle ammo, full', bn: 'রাইফেলের গুলি', price: 220, ammo: 'ar' },
      { id: 'ammo-smg', name: 'SMG ammo, full', bn: 'এসএমজির গুলি', price: 160, ammo: 'smg' },
      { id: 'ammo-sniper', name: 'Sniper rounds, full', bn: 'স্নাইপারের গুলি', price: 300, ammo: 'sniper' },
      { id: 'ammo-all', name: 'Full restock, all guns', bn: 'সব অস্ত্রের গুলি', price: 600, ammo: 'all' },
      { id: 'medkit', name: 'Field medkit', bn: 'মেডিকিট', price: 250, heal: 100 },
      { id: 'ammo-extra', name: 'Double reserve, all guns', bn: 'দ্বিগুণ গুলি', price: 1200, ammo: 'extra', lock: true },
    ] },
    fashion: { name: 'Rongdhonu Fashion House', bn: 'রংধনু ফ্যাশন হাউস', kind: 'clothes', greet: ['নতুন ডিজাইন এসেছে!', 'New designs just in!'], items: [
      { id: 'camo', name: 'Army camo (default)', bn: 'আর্মি ক্যামো', price: 0, outfit: 'camo' },
      { id: 'checkshirt', name: 'Red check shirt', bn: 'লাল চেক শার্ট', price: 450, outfit: 'checkshirt' },
      { id: 'panjabi', name: 'White panjabi', bn: 'সাদা পাঞ্জাবি', price: 900, outfit: 'panjabi' },
      { id: 'jersey', name: 'Green cricket jersey', bn: 'সবুজ ক্রিকেট জার্সি', price: 700, outfit: 'jersey' },
      { id: 'fatua', name: 'Block-print fatua', bn: 'ব্লক প্রিন্ট ফতুয়া', price: 600, outfit: 'fatua' },
      { id: 'leather', name: 'Black leather jacket', bn: 'কালো চামড়ার জ্যাকেট', price: 2500, outfit: 'leather', lock: true },
    ] },
    dutyfree: { name: 'Dhaka Duty Free', bn: 'ঢাকা ডিউটি ফ্রি', kind: 'clothes', greet: ['বিদেশি জিনিস, দেশি দামে!', 'Foreign goods, local prices!'], items: [
      { id: 'jersey2', name: 'Green cricket jersey', bn: 'সবুজ ক্রিকেট জার্সি', price: 750, outfit: 'jersey' },
      { id: 'hawaii', name: 'Flower beach shirt', bn: 'ফুলেল সৈকত শার্ট', price: 800, outfit: 'hawaii' },
      { id: 'leather2', name: 'Black leather jacket', bn: 'কালো চামড়ার জ্যাকেট', price: 2800, outfit: 'leather', lock: true },
      { id: 'coffee', name: 'Airport coffee', bn: 'কফি', price: 220, heal: 25 },
    ] },
    motors: { name: 'Kornofuli Auto Mart', bn: 'কর্ণফুলী অটো মার্ট', kind: 'dealer', greet: ['গাড়ি লাগবে? সেরা দাম!', 'Need wheels? Best price!'], items: [
      { id: 'veh-rickshaw', name: 'Cycle rickshaw', bn: 'রিকশা', price: 1500, vehicle: 'rickshaw' },
      { id: 'veh-cng', name: 'CNG auto-rickshaw', bn: 'সিএনজি', price: 6000, vehicle: 'cng' },
      { id: 'veh-car', name: 'Saloon car', bn: 'গাড়ি', price: 12000, vehicle: 'car' },
      { id: 'veh-pickup', name: 'Pickup', bn: 'পিকআপ', price: 14000, vehicle: 'pickup' },
      { id: 'veh-microbus', name: 'Microbus', bn: 'মাইক্রোবাস', price: 15000, vehicle: 'microbus' },
      { id: 'veh-jeep', name: 'Jeep', bn: 'জিপ', price: 18000, vehicle: 'jeep', lock: true },
      { id: 'veh-luxsuv', name: 'Meghna Raja luxury SUV', bn: 'মেঘনা রাজা এসইউভি', price: 48000, vehicle: 'luxsuv' },
      { id: 'veh-offroader', name: 'Sundarban Bagha 4x4', bn: 'সুন্দরবন বাঘা ৪x৪', price: 62000, vehicle: 'offroader' },
      { id: 'veh-racecar', name: 'Karnaphuli Toofan RS racer', bn: 'কর্ণফুলী তুফান রেসার', price: 85000, vehicle: 'racecar' },
      { id: 'veh-hypercar', name: 'Padma Vayu hypercar', bn: 'পদ্মা বায়ু হাইপারকার', price: 98000, vehicle: 'hypercar' },
    ] },
    boats: { name: 'Ghat Boat Traders', bn: 'ঘাট নৌকা বিপণি', kind: 'dealer', greet: ['ভালো নৌকা, মজবুত ইঞ্জিন!', 'Good boats, strong engines!'], items: [
      { id: 'veh-speedboat', name: 'Speedboat', bn: 'স্পিডবোট', price: 25000, vehicle: 'speedboat', lock: true },
      { id: 'veh-trawler', name: 'Fishing trawler', bn: 'মাছ ধরার ট্রলার', price: 20000, vehicle: 'trawler', lock: true },
      { id: 'veh-nouka', name: 'Country boat (nouka, with boatman)', bn: 'নৌকা (মাঝি সহ)', price: 6000, vehicle: 'nouka' },
      { id: 'veh-ferry', name: 'Ghat ferry', bn: 'ঘাটের ফেরি', price: 90000, vehicle: 'ferry' }
      ,{ id: 'veh-dinghy', name: 'Rent a speedboat for a ride', bn: 'স্পিডবোট ভাড়া', price: 400, rent: 'speedboat' },
    ] },
    atm: { name: 'Padma Bank ATM', bn: 'পদ্মা ব্যাংক এটিএম', kind: 'atm', items: [] },
    // street counters in the ground floors of the city blocks (buildings.js); each counter shows its own shop name
    mudi: { name: 'Mudi Dokan', bn: 'মুদি দোকান', kind: 'food', counter: true, greet: ['কী লাগবে, ভাই?', 'What do you need, brother?'], items: [
      { id: 'water', name: 'Bottle of water', bn: 'পানির বোতল', price: 20, heal: 8 },
      { id: 'biscuit', name: 'Biscuits', bn: 'বিস্কুট', price: 15, heal: 6 },
      { id: 'chanachur', name: 'Chanachur', bn: 'চানাচুর', price: 25, heal: 8 },
      { id: 'kola', name: 'Bananas', bn: 'কলা', price: 40, heal: 15 },
      { id: 'pauruti', name: 'Bread and egg', bn: 'পাউরুটি ডিম', price: 60, heal: 25 },
      { id: 'cold-drink', name: 'Cold drink', bn: 'ঠান্ডা পানীয়', price: 40, heal: 12 },
    ] },
    mishti: { name: 'Mishti Ghor', bn: 'মিষ্টি ঘর', kind: 'food', counter: true, greet: ['টাটকা মিষ্টি, নিয়ে যান!', 'Fresh sweets, take some!'], items: [
      { id: 'rosogolla', name: 'Rosogolla (2)', bn: 'রসগোল্লা', price: 40, heal: 15 },
      { id: 'chomchom', name: 'Chomchom', bn: 'চমচম', price: 30, heal: 12 },
      { id: 'kalojam', name: 'Kalojam', bn: 'কালোজাম', price: 30, heal: 12 },
      { id: 'sandesh', name: 'Sandesh', bn: 'সন্দেশ', price: 50, heal: 18 },
      { id: 'doi', name: 'Mishti doi', bn: 'মিষ্টি দই', price: 80, heal: 30 },
    ] },
    pharmacy: { name: 'Pharmacy', bn: 'ফার্মেসি', kind: 'pharmacy', counter: true, greet: ['প্রেসক্রিপশন আছে?', 'Do you have a prescription?'], items: [
      { id: 'ors', name: 'Oral saline', bn: 'খাবার স্যালাইন', price: 15, heal: 10 },
      { id: 'napa', name: 'Paracetamol', bn: 'প্যারাসিটামল', price: 25, heal: 15 },
      { id: 'bandage', name: 'Bandage and antiseptic', bn: 'ব্যান্ডেজ ও স্যাভলন', price: 120, heal: 40 },
      { id: 'firstaid', name: 'First-aid kit', bn: 'ফার্স্ট এইড কিট', price: 450, heal: 100 },
    ] },
    bhaat: { name: 'Bhaat Hotel', bn: 'ভাতের হোটেল', kind: 'restaurant', counter: true, greet: ['গরম ভাত আছে, বসেন!', 'Hot rice ready, sit down!'], items: [
      { id: 'porota', name: 'Porota and dal', bn: 'পরোটা ডাল', price: 50, heal: 25 },
      { id: 'khichuri', name: 'Khichuri', bn: 'খিচুড়ি', price: 120, heal: 50 },
      { id: 'dim-bhaat', name: 'Egg curry and rice', bn: 'ডিম ভাত', price: 100, heal: 45 },
      { id: 'mach-bhaat', name: 'Rice, dal and fish', bn: 'ভাত ডাল মাছ', price: 150, heal: 60 },
      { id: 'tehari', name: 'Tehari', bn: 'তেহারি', price: 160, heal: 65 },
    ] },
  };
  for (const id in CATALOG) { CATALOG[id].id = id; for (const it of CATALOG[id].items) it.shop = id; }
  if (VG.ARMORY_ITEMS) for (const it of VG.ARMORY_ITEMS) CATALOG.arms.items.push(it); // arsenal.js: guns, rockets, grenades
  const ITEMS = {}; for (const id in CATALOG) for (const it of CATALOG[id].items) ITEMS[it.id] = it;

  // property and businesses: income every `interval` game seconds, piling up to `cap` until collected there
  const PROPS = [
    { id: 'tea-stall', name: 'Kathal Chattar tea stall', bn: 'কাঁঠাল চত্বরের চায়ের দোকান', price: 5000, income: 120, interval: 60, cap: 1500 },
    { id: 'cng-garage', name: 'Lalbagh CNG garage', bn: 'লালবাগ সিএনজি গ্যারেজ', price: 15000, income: 400, interval: 90, cap: 4000 },
    { id: 'fish-boat', name: 'Fishing boat "Mayer Doa"', bn: 'মাছ ধরার নৌকা "মায়ের দোয়া"', price: 22000, income: 650, interval: 120, cap: 5000 },
    { id: 'beach-hut', name: 'Padma char cottages', bn: 'পদ্মার চর কটেজ', price: 40000, income: 1100, interval: 150, cap: 9000 },
    { id: 'fish-depot', name: 'Khulna fish depot', bn: 'খুলনা মাছের আড়ত', price: 65000, income: 1600, interval: 150, cap: 14000 },
  ];
  const PROP = {}; for (const p of PROPS) PROP[p.id] = p;

  // unlock ids that missions.js hands out per level -> what they open here (the id itself is kept too)
  const UNLOCK_MAP = {
    'boat-license': ['veh-speedboat'], 'cng-deluxe': ['feast'], 'heli-license': ['leather', 'leather2'],
    'armory-discount': ['ammo-extra'], 'jeep-army': ['veh-jeep'], 'trawler-own': ['veh-trawler'],
  };
  const DISCOUNT = { 'armory-discount': { shop: 'arms', k: 0.9 }, 'property-discount': { prop: true, k: 0.85 } };
  function itemPrice(st, it) {
    let k = 1;
    for (const id in DISCOUNT) if (st.unlocked[id] && DISCOUNT[id].shop === it.shop) k *= DISCOUNT[id].k;
    return Math.round(it.price * k);
  }
  function propPrice(st, def) {
    let k = 1;
    for (const id in DISCOUNT) if (st.unlocked[id] && DISCOUNT[id].prop) k *= DISCOUNT[id].k;
    return Math.round(def.price * k);
  }
  function unlockIn(st, id) {
    if (!id || typeof id !== 'string') return false;
    let any = false;
    for (const k of [id].concat(UNLOCK_MAP[id] || [])) if (!st.unlocked[k]) { st.unlocked[k] = 1; any = true; }
    return any;
  }

  // where things stand: island, fraction of R (like world.js zones), moved to a free road side at runtime
  // kind: shop (catalog id in `shop`), prop (property id), race, cricket
  const SITES = [
    { id: 'fuchka-city', island: 'city', fx: 0.16, fz: 0.1, kind: 'shop', shop: 'fuchka' },
    { id: 'darbar', island: 'city', fx: 0.05, fz: 0.18, kind: 'shop', shop: 'darbar' },
    { id: 'fashion', island: 'city', fx: -0.14, fz: -0.13, kind: 'shop', shop: 'fashion' },
    { id: 'chaghor', island: 'city', fx: 0.36, fz: 0.3, kind: 'shop', shop: 'chaghor' },
    { id: 'tea-stall', island: 'city', fx: 0.4, fz: 0.24, kind: 'prop', prop: 'tea-stall' },
    { id: 'arms-city', island: 'city', fx: -0.24, fz: 0.2, kind: 'shop', shop: 'arms' },
    { id: 'motors', island: 'city', fx: -0.12, fz: -0.3, kind: 'shop', shop: 'motors' },
    { id: 'cng-garage', island: 'city', fx: 0.2, fz: 0.4, kind: 'prop', prop: 'cng-garage' },
    { id: 'atm-city', island: 'city', fx: 0.02, fz: 0.06, kind: 'shop', shop: 'atm' },
    { id: 'atm-hosp', island: 'city', fx: 0.3, fz: -0.12, kind: 'shop', shop: 'atm' },
    { id: 'chaghor-port', island: 'port', fx: 0.2, fz: -0.4, kind: 'shop', shop: 'chaghor' },
    { id: 'fish-depot', island: 'port', fx: 0.36, fz: -0.32, kind: 'prop', prop: 'fish-depot' },
    { id: 'atm-port', island: 'port', fx: -0.1, fz: 0.3, kind: 'shop', shop: 'atm' },
    { id: 'boats-port', island: 'port', fx: -0.3, fz: 0.5, kind: 'shop', shop: 'boats' },
    { id: 'pitha', island: 'village', fx: -0.22, fz: 0.2, kind: 'shop', shop: 'pitha' },
    { id: 'fish-boat', island: 'village', fx: 0.35, fz: 0.45, kind: 'prop', prop: 'fish-boat' },
    { id: 'boats-village', island: 'village', fx: 0.5, fz: 0.25, kind: 'shop', shop: 'boats' },
    { id: 'race', island: 'village', fx: 0.55, fz: 0.5, kind: 'race' },
    { id: 'snacks', island: 'beach', fx: 0.3, fz: -0.62, kind: 'shop', shop: 'snacks' },
    { id: 'beach-hut', island: 'beach', fx: -0.42, fz: -0.55, kind: 'prop', prop: 'beach-hut' },
    { id: 'cricket', island: 'beach', fx: 0.05, fz: -0.72, kind: 'cricket' },
    { id: 'atm-beach', island: 'beach', fx: 0.5, fz: -0.48, kind: 'shop', shop: 'atm' },
    { id: 'dutyfree', island: 'airport', fx: 0.12, fz: 0.14, kind: 'shop', shop: 'dutyfree' },
  ];

  // =====================================================================================================
  // wallet, bank, property (pure)
  // =====================================================================================================
  function newState() {
    return { v: 1, cash: E.START_CASH, bank: 0, props: {}, vehicles: {}, outfit: 'camo', outfits: { camo: 1 }, unlocked: {}, homes: {}, earned: 0, spent: 0, t: 0 };
  }
  function addMoney(st, amount) {
    if (!fin(amount) || amount <= 0) return st.cash;
    const a = Math.min(Math.round(amount), MAX - st.cash);
    st.cash += a; st.earned += a;
    return st.cash;
  }
  function spendMoney(st, amount) {
    if (!fin(amount) || amount < 0) return false;
    const a = Math.round(amount);
    if (a > st.cash) return false;
    st.cash -= a; st.spent += a;
    return true;
  }
  function deposit(st, amount) {
    const a = Math.round(Math.min(fin(amount) ? amount : 0, st.cash, MAX - st.bank));
    if (a <= 0) return 0;
    st.cash -= a; st.bank += a;
    return a;
  }
  function withdraw(st, amount) {
    const a = Math.round(Math.min(fin(amount) ? amount : 0, st.bank, MAX - st.cash));
    if (a <= 0) return 0;
    st.bank -= a; st.cash += a;
    return a;
  }
  // flats (apartment towers): rent for some minutes of play, or buy (sell back at 60%). homes[buildingId] =
  // {own: 1} or {rent: seconds left}; a rent runs out while you play (homeTick) and can be extended
  const HOME = { rent: 1500, rentSecs: 30 * 60, buy: 35000, sellK: 0.6 };
  const homeId = (id) => typeof id === 'string' && /^[a-z]+-\d+$/.test(id);
  function homeOf(st, id) { const h = st.homes && st.homes[id]; return h && (h.own || h.rent > 0) ? h : null; }
  function rentHome(st, id) {
    if (!homeId(id)) return false;
    const h = st.homes[id];
    if (h && h.own) return false;
    if (!spendMoney(st, HOME.rent)) return false;
    st.homes[id] = { rent: Math.min(HOME.rentSecs * 4, ((h && h.rent) || 0) + HOME.rentSecs) };
    return true;
  }
  function buyHome(st, id) {
    if (!homeId(id) || (st.homes[id] && st.homes[id].own)) return false;
    if (!spendMoney(st, HOME.buy)) return false;
    st.homes[id] = { own: 1 };
    return true;
  }
  function sellHome(st, id) {
    const h = st.homes[id];
    if (!h || !h.own) return 0;
    delete st.homes[id];
    return addMoney(st, Math.round(HOME.buy * HOME.sellK)) && Math.round(HOME.buy * HOME.sellK);
  }
  function homeTick(st, dt) { // -> ids whose rent ran out now
    const out = [];
    if (!fin(dt) || dt <= 0) return out;
    for (const id in st.homes) {
      const h = st.homes[id];
      if (h.own || !(h.rent > 0)) continue;
      h.rent -= dt;
      if (h.rent <= 0) { delete st.homes[id]; out.push(id); }
    }
    return out;
  }
  // the garage's repair bay: a price by how much of the vehicle's health is gone (nothing when it is whole)
  function repairCost(health, hp) {
    if (!fin(health) || !fin(hp) || hp <= 0 || health >= hp) return 0;
    const lost = 1 - clamp(health, 0, hp) / hp;
    return Math.max(50, Math.round(lost * 800 / 10) * 10);
  }
  // what a death costs in cash on hand (the bank is safe)
  const deathLoss = (cash) => Math.min(2000, Math.floor(Math.max(0, cash) * 0.1));
  function buyProp(st, def) {
    if (!def || st.props[def.id]) return false;
    if (!spendMoney(st, propPrice(st, def))) return false;
    st.props[def.id] = { acc: 0, pending: 0 };
    return true;
  }
  function sellProp(st, def) {
    const ps = def && st.props[def.id];
    if (!ps) return 0;
    const back = Math.round(def.price * 0.6) + ps.pending;
    delete st.props[def.id];
    addMoney(st, back);
    return back;
  }
  // game time passes: every owned business earns `income` per full interval until `cap` is waiting
  function accrue(st, dt) {
    if (!fin(dt) || dt <= 0) return 0;
    let total = 0;
    for (const id in st.props) {
      const def = PROP[id], ps = st.props[id];
      if (!def) continue;
      if (ps.pending >= def.cap) { ps.acc = 0; continue; }
      ps.acc += dt;
      if (ps.acc >= def.interval) {
        const n = Math.floor(ps.acc / def.interval);
        ps.acc -= n * def.interval;
        const add = Math.min(def.cap - ps.pending, n * def.income);
        ps.pending += add; total += add;
        if (ps.pending >= def.cap) ps.acc = 0;
      }
    }
    return total;
  }
  function collect(st, id) {
    const ps = st.props[id];
    if (!ps || ps.pending <= 0) return 0;
    const a = ps.pending; ps.pending = 0;
    addMoney(st, a);
    return a;
  }
  // save format; time away earns at half rate for at most 8 hours (the cap still applies)
  function serialize(st, now) {
    return JSON.parse(JSON.stringify(Object.assign({}, st, { t: fin(now) ? now : 0 })));
  }
  function deserialize(o, now) {
    const st = newState();
    if (!o || typeof o !== 'object' || o.v !== 1) return st;
    const num = (v, d) => (fin(v) ? clamp(Math.round(v), 0, MAX) : d);
    st.cash = num(o.cash, st.cash); st.bank = num(o.bank, 0); st.earned = num(o.earned, 0); st.spent = num(o.spent, 0);
    if (o.props && typeof o.props === 'object') for (const id in o.props) {
      if (!PROP[id]) continue;
      const ps = o.props[id] || {};
      st.props[id] = { acc: fin(ps.acc) ? clamp(ps.acc, 0, PROP[id].interval) : 0, pending: fin(ps.pending) ? clamp(Math.round(ps.pending), 0, PROP[id].cap) : 0 };
    }
    const flags = (src) => { const out = {}; if (src && typeof src === 'object') for (const k in src) if (src[k]) out[k] = 1; return out; };
    st.vehicles = flags(o.vehicles); st.unlocked = flags(o.unlocked);
    if (o.homes && typeof o.homes === 'object') for (const id in o.homes) {
      const h = o.homes[id];
      if (!homeId(id) || !h || typeof h !== 'object') continue;
      if (h.own) st.homes[id] = { own: 1 };
      else if (fin(h.rent) && h.rent > 0) st.homes[id] = { rent: clamp(h.rent, 0, HOME.rentSecs * 4) };
    }
    st.outfits = Object.assign({ camo: 1 }, flags(o.outfits));
    st.outfit = typeof o.outfit === 'string' && st.outfits[o.outfit] ? o.outfit : 'camo';
    if (fin(o.t) && fin(now) && now > o.t) accrue(st, Math.min(8 * 3600, (now - o.t) / 1000) * 0.5);
    st.t = fin(now) ? now : 0;
    return st;
  }

  // =====================================================================================================
  // placing sites by a road (pure; `blocked(x, z, r)` says whether a spot is taken, e.g. by a building)
  // =====================================================================================================
  let segCache = null;
  function roadSegs() {
    if (segCache) return segCache;
    segCache = {};
    for (const r of I.roads || []) {
      const list = segCache[r.island] || (segCache[r.island] = []);
      for (let i = 0; i < r.pts.length - 1; i++) list.push([r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], r.width / 2]);
    }
    return segCache;
  }
  // distance to the nearest road edge (negative: on the road) and the nearest centre-line point
  function roadNear(x, z, island) {
    let best = 1e9, bx = x, bz = z;
    for (const s of roadSegs()[island] || []) {
      const dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz || 1;
      const t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / L, 0, 1), px = s[0] + dx * t, pz = s[1] + dz * t;
      const d = Math.hypot(x - px, z - pz) - s[4];
      if (d < best) { best = d; bx = px; bz = pz; }
    }
    return { d: best, x: bx, z: bz };
  }
  function findSpot(site, blocked) {
    const isl = I.byId[site.island];
    if (!isl) return null;
    const x0 = isl.x + site.fx * isl.R, z0 = isl.z + site.fz * isl.R;
    const water = site.kind === 'race';
    for (let ring = 0; ring < 16; ring++) {
      const n = ring ? 10 + ring * 3 : 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + ring * 0.37, x = x0 + Math.cos(a) * ring * 7, z = z0 + Math.sin(a) * ring * 7;
        const h = I.heightAt(x, z);
        if (I.deckAt(x, z) !== null) continue;
        if (!water) {
          if (h < 1.2) continue;
          let lo = h, hi = h; // flat enough for a stall
          for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) { const v = I.heightAt(x + ox, z + oz); lo = Math.min(lo, v); hi = Math.max(hi, v); }
          if (hi - lo > 0.9 || lo < 0.8) continue;
          const rn = roadNear(x, z, site.island);
          if (rn.d < 2.4 || rn.d > 16) continue; // beside a road, not on it
          if (blocked && blocked(x, z, 4.5)) continue;
          return { x, z, y: h, yaw: Math.atan2(rn.x - x, rn.z - z), road: rn.d };
        }
        if (h > -3) continue; // race start: open water
        return { x, z, y: 0, yaw: Math.atan2(isl.x - x, isl.z - z) };
      }
    }
    return null;
  }

  // =====================================================================================================
  // boat race (pure): checkpoints around an island in open water
  // =====================================================================================================
  function waterRadius(isl, a, depth) { // first distance from the island centre with water at least `depth` deep
    for (let d = isl.R * 0.6; d < isl.R * 2.2; d += 6) if (I.heightAt(isl.x + Math.cos(a) * d, isl.z + Math.sin(a) * d) < -depth) return d;
    return null;
  }
  function raceCourse(islandId, opts) {
    const o = Object.assign({ n: 9, start: 0, arc: Math.PI * 1.25, depth: 4, off: 60 }, opts);
    const isl = I.byId[islandId];
    const cps = [];
    for (let i = 0; i < o.n; i++) {
      const a = o.start + o.arc * (i / (o.n - 1));
      const r = waterRadius(isl, a, o.depth);
      if (r === null) continue;
      const rr = r + o.off * (i % 2 ? 1.4 : 0.8); // weave in and out
      const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
      if (I.heightAt(x, z) < -o.depth && I.deckAt(x, z) === null) cps.push([Math.round(x), Math.round(z)]);
    }
    return cps;
  }
  function raceNew(cps, opts) {
    const o = Object.assign({ r: 16, par: null, limit: null, speed: 19, from: null }, opts);
    let len = 0;
    const pts = o.from ? [o.from].concat(cps) : cps;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const par = o.par || Math.round(len / o.speed + 6);
    return { cps, idx: 0, t: 0, r: o.r, len, par, limit: o.limit || Math.round(par * 2.2 + 30), state: 'run' };
  }
  // -> null | 'cp' | 'finish' | 'timeout'
  function raceStep(r, x, z, dt) {
    if (r.state !== 'run') return null;
    r.t += dt;
    if (r.t > r.limit) { r.state = 'timeout'; return 'timeout'; }
    const c = r.cps[r.idx];
    if (Math.hypot(x - c[0], z - c[1]) <= r.r) {
      r.idx++;
      if (r.idx >= r.cps.length) { r.state = 'finish'; return 'finish'; }
      return 'cp';
    }
    return null;
  }
  // gold / silver / bronze against par time
  function racePrize(r) {
    if (r.state !== 'finish') return { medal: null, prize: 0 };
    if (r.t <= r.par) return { medal: 'gold', prize: 3000 };
    if (r.t <= r.par * 1.25) return { medal: 'silver', prize: 1500 };
    if (r.t <= r.par * 1.6) return { medal: 'bronze', prize: 700 };
    return { medal: null, prize: 150 };
  }

  // =====================================================================================================
  // street cricket (pure): one over, time each shot
  // =====================================================================================================
  // err: seconds between the press and the perfect moment (null = no shot) -> runs, or -1 for out
  function cricketShot(err) {
    if (err === null || err === undefined || !fin(err)) return -1; // left it: bowled
    const e = Math.abs(err);
    if (e < 0.035) return 6;
    if (e < 0.07) return 4;
    if (e < 0.11) return 2;
    if (e < 0.16) return 1;
    if (e < 0.24) return 0;
    return -1; // way off: caught behind
  }
  const cricketPrize = (runs, outs) => Math.max(0, runs) * 25 + (outs === 0 && runs > 0 ? 250 : 0);

  Object.assign(E, {
    CATALOG, ITEMS, PROPS, PROP, SITES, properties: PROPS, UNLOCK_MAP, itemPrice, propPrice, unlockIn,
    newState, addMoney, spendMoney, deposit, withdraw, deathLoss, buyProp, sellProp, accrue, collect, serialize, deserialize,
    HOME, homeOf, rentHome, buyHome, sellHome, homeTick, repairCost,
    roadNear, findSpot, raceCourse, raceNew, raceStep, racePrize, cricketShot, cricketPrize,
  });

  // =====================================================================================================
  // the live wallet (node and browser): loaded from the store on first use
  // =====================================================================================================
  let ST = null, dirty = false;
  const listeners = [];
  const store = () => (VG.Game && VG.Game.store) || null;
  function st() {
    if (ST) return ST;
    const s = store();
    ST = deserialize(s ? s.get(E.SAVE_KEY, null) : null, Date.now());
    return ST;
  }
  function save() {
    const s = store(); dirty = false;
    if (s && ST) s.set(E.SAVE_KEY, serialize(ST, Date.now()));
  }
  function changed(delta, reason) {
    dirty = true;
    const b = st().cash;
    for (const fn of listeners.slice()) { try { fn(b, delta, reason || ''); } catch (e) { console.error('[econ listener]', e); } }
  }
  E.balance = () => st().cash;
  E.bank = () => st().bank;
  E.canAfford = (a) => fin(a) && a >= 0 && st().cash >= Math.round(a);
  E.add = function (amount, reason) {
    const before = st().cash, b = addMoney(st(), amount);
    if (b !== before) changed(b - before, reason);
    return b;
  };
  E.spend = function (amount, reason) {
    if (!spendMoney(st(), amount)) return false;
    if (Math.round(amount) > 0) changed(-Math.round(amount), reason);
    return true;
  };
  E.owned = function (id) {
    const s = st();
    if (!id || typeof id !== 'string') return false;
    if (PROP[id]) return !!s.props[id];
    if (id.indexOf('veh-') === 0) return !!s.vehicles[id.slice(4)];
    if (id.indexOf('outfit-') === 0) return !!s.outfits[id.slice(7)];
    return false;
  };
  E.onChange = function (fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.push(fn);
    return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  };
  E.unlock = function (itemId) { const ok = unlockIn(st(), itemId); if (ok) dirty = true; return ok; };
  E.isUnlocked = (itemId) => { const it = ITEMS[itemId]; return !it || !it.lock || !!st().unlocked[itemId]; };
  E.outfit = () => st().outfit;
  // flats: E.flat(buildingId) -> {own} | {rent: s} | null; rentFlat / buyFlat / sellFlat (wallet listeners and onHome hear it)
  const homeListeners = [];
  E.onHome = (fn) => { homeListeners.push(fn); return () => { const i = homeListeners.indexOf(fn); if (i >= 0) homeListeners.splice(i, 1); }; };
  const homeChanged = (id) => { dirty = true; for (const f of homeListeners.slice()) { try { f(id); } catch (e) { console.error('[econ home]', e); } } };
  E.flat = (id) => homeOf(st(), id);
  E.rentFlat = (id) => { if (!rentHome(st(), id)) return false; changed(-HOME.rent, 'Rent · ভাড়া'); homeChanged(id); return true; };
  E.buyFlat = (id) => { if (!buyHome(st(), id)) return false; changed(-HOME.buy, 'Flat · ফ্ল্যাট'); homeChanged(id); return true; };
  E.sellFlat = (id) => { const a = sellHome(st(), id); if (a) { changed(a, 'Sold flat'); homeChanged(id); } return a; };
  // the outfits you own, for the wardrobe at home: [{id, name, bn, wearing}]
  E.outfitList = function () {
    const s = st(), out = [];
    for (const id in s.outfits) {
      const it = Object.values(ITEMS).find(x => x.outfit === id);
      out.push({ id, name: it ? it.name : id, bn: it ? it.bn : id, wearing: s.outfit === id });
    }
    return out;
  };
  E.wear = (id) => { const s = st(); if (!s.outfits[id]) return false; s.outfit = id; dirty = true; if (E.applyOutfit) VG.safe ? VG.safe('econ-wear', E.applyOutfit) : E.applyOutfit(); return true; };
  E.state = () => st();
  E.save = save;
  E._reset = function (s) { ST = s || newState(); dirty = true; }; // tests and screenshots
  E._dirty = () => dirty;

  if (typeof root.THREE === 'undefined' || !root.document) return; // node: data and maths only

  // ======================================================================================================
  // runtime (browser)
  // ======================================================================================================
  const THREE = root.THREE;
  const $ = (id) => document.getElementById(id);
  const say = (bn, en, who) => { if (VG.IslandSound && VG.IslandSound.say) VG.safe('econ-say', () => VG.IslandSound.say({ bn, en, who: who || { bn: 'দোকানদার', en: 'Shopkeeper' } })); };
  const beep = () => { if (VG.Audio && VG.Audio.ui) VG.safe('econ-ui', () => VG.Audio.ui()); };
  const banner = (a, b) => { if (VG.HUD && VG.HUD.banner) VG.HUD.banner(a, b); };
  let R = null; // the running state (null when the mode is off)

  // ---------- styles ----------
  function css() {
    if ($('ecoCss')) return;
    const s = document.createElement('style'); s.id = 'ecoCss';
    s.textContent = `
#ecoWallet{position:fixed;right:calc(24px + env(safe-area-inset-right));bottom:222px;z-index:7;pointer-events:none;text-align:right;font-family:Rajdhani,system-ui,sans-serif;display:none;text-shadow:0 1px 3px rgba(0,0,0,.8)}
body.islands #ecoWallet{display:block}
#ecoWallet .cash{font-size:30px;font-weight:700;color:#9fe870;letter-spacing:.5px;line-height:1}
#ecoWallet .bank{font-size:12px;color:#cfe0b8;opacity:.85}
#ecoWallet .pops{position:absolute;right:0;bottom:100%;height:0}
#ecoWallet .pop{position:absolute;right:0;bottom:0;white-space:nowrap;font-size:16px;font-weight:700;animation:ecoPop 4s ease-out forwards}
#ecoWallet .pop.plus{color:#9fe870}#ecoWallet .pop.minus{color:#ff7b6b}
#ecoWallet .pop small{font-size:12px;font-weight:600;color:#e8e8e0;margin-left:6px}
@keyframes ecoPop{0%{opacity:0;transform:translateY(0)}10%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translateY(-34px)}}
#ecoMenu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;width:min(520px,92vw);max-height:84vh;overflow:auto;display:none;
 background:linear-gradient(180deg,rgba(18,30,26,.96),rgba(10,16,14,.96));border:1px solid rgba(159,232,112,.45);border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6);
 color:#eef2e6;font-family:Rajdhani,system-ui,sans-serif;pointer-events:auto;user-select:none}
#ecoMenu.open{display:block}
#ecoMenu .hd{padding:14px 18px 6px;border-bottom:1px solid rgba(255,255,255,.08)}
#ecoMenu .hd b{display:block;font-size:24px;color:#ffd98a;line-height:1.1}
#ecoMenu .hd span{font-size:14px;letter-spacing:1px;text-transform:uppercase;color:#b9c7ad}
#ecoMenu .wl{padding:6px 18px;font-size:14px;color:#9fe870}
#ecoMenu ol{list-style:none;margin:0;padding:4px 8px}
#ecoMenu li{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:6px;cursor:pointer}
#ecoMenu li i{font-style:normal;width:22px;height:22px;border-radius:4px;background:rgba(255,255,255,.1);text-align:center;line-height:22px;font-size:13px;font-weight:700;flex:none}
#ecoMenu li .n{flex:1;font-size:17px;font-weight:600;line-height:1.1}
#ecoMenu li .n small{display:block;font-size:13px;font-weight:500;color:#b9c7ad}
#ecoMenu li .p{font-size:17px;font-weight:700;color:#ffd98a;white-space:nowrap}
#ecoMenu li .p.free{color:#9fe870}
#ecoMenu li.sel{background:rgba(159,232,112,.18);outline:1px solid rgba(159,232,112,.5)}
#ecoMenu li.dis{opacity:.45}
#ecoMenu li.dis .p{color:#ff8b7b}
#ecoMenu .msg{padding:4px 18px;min-height:20px;font-size:15px;color:#ffd98a}
#ecoMenu .ft{padding:8px 18px 12px;font-size:12px;color:#93a088;border-top:1px solid rgba(255,255,255,.08)}
#ecoMenu.grid ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;padding:8px 12px}
#ecoMenu.grid li{flex-direction:column;justify-content:center;gap:2px;min-height:58px;padding:6px 4px;text-align:center;background:rgba(255,255,255,.05)}
#ecoMenu.grid li i{width:auto;min-width:22px;padding:0 4px}
#ecoMenu.grid li .n{flex:none;font-size:16px}
#ecoMenu.grid li .p:empty{display:none}
#ecoMenu.grid li.cur{background:rgba(255,217,138,.16);outline:1px solid rgba(255,217,138,.5)}
#ecoRace{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:7;display:none;pointer-events:none;text-align:center;font-family:Rajdhani,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8)}
#ecoRace.on{display:block}
#ecoRace .big{font-size:30px;font-weight:700;color:#7fd0ff}
#ecoRace .sm{font-size:14px;color:#e8e8e0}
#ecoCricket{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:25;display:none;pointer-events:auto;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
#ecoCricket.on{display:block}
body.touch #ecoWallet{right:10px;bottom:190px;transform:scale(.8);transform-origin:100% 100%}
`;
    document.head.appendChild(s);
  }

  // ---------- wallet HUD ----------
  function walletEl() {
    let el = $('ecoWallet');
    if (!el) {
      el = document.createElement('div'); el.id = 'ecoWallet';
      el.innerHTML = '<div class="cash"></div><div class="bank"></div><div class="pops"></div>';
      document.body.appendChild(el);
    }
    return el;
  }
  let shownCash = -1, shownBank = -1;
  function drawWallet(force) {
    const s = st(), el = walletEl();
    if (!force && s.cash === shownCash && s.bank === shownBank) return;
    shownCash = s.cash; shownBank = s.bank;
    el.children[0].textContent = fmt(s.cash);
    el.children[1].textContent = 'ব্যাংক · BANK ' + fmt(s.bank);
  }
  function popup(delta, reason) {
    const el = walletEl().children[2];
    const d = document.createElement('div');
    d.className = 'pop ' + (delta >= 0 ? 'plus' : 'minus');
    d.style.bottom = (4 + el.children.length * 20) + 'px';
    d.textContent = (delta >= 0 ? '+' : '−') + fmt(Math.abs(delta));
    if (reason) { const sm = document.createElement('small'); sm.textContent = reason; d.appendChild(sm); }
    el.appendChild(d);
    while (el.children.length > 4) el.removeChild(el.firstChild);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 4100);
  }

  // ---------- meshes ----------
  const COLS = {
    wood: [0.45, 0.31, 0.19], darkWood: [0.28, 0.19, 0.12], metal: [0.35, 0.37, 0.38], tin: [0.55, 0.57, 0.56], skin: [0.55, 0.38, 0.26],
    white: [0.9, 0.9, 0.86], black: [0.08, 0.08, 0.09], blue: [0.1, 0.32, 0.62], screen: [0.05, 0.12, 0.16], sand: [0.82, 0.74, 0.56],
  };
  const AWN = { food: [[0.85, 0.2, 0.15], [0.95, 0.85, 0.7]], restaurant: [[0.1, 0.4, 0.25], [0.95, 0.85, 0.6]], weapons: [[0.3, 0.33, 0.22], [0.15, 0.15, 0.13]],
    clothes: [[0.6, 0.2, 0.55], [0.95, 0.8, 0.2]], dealer: [[0.12, 0.35, 0.65], [0.9, 0.9, 0.9]], prop: [[0.85, 0.6, 0.15], [0.3, 0.2, 0.1]] };
  function boxG(parts, w, h, d, x, y, z, col, ry) {
    const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); parts.push([g, col]);
  }
  function cylG(parts, r0, r1, h, x, y, z, col, seg) {
    const g = new THREE.CylinderGeometry(r0, r1, h, seg || 8); g.translate(x, y, z); parts.push([g, col]);
  }
  function person(parts, x, z, shirt, rot) {
    cylG(parts, 0.24, 0.27, 0.62, x, 0.31, z, [0.25, 0.3, 0.5]); // lungi
    cylG(parts, 0.2, 0.23, 0.62, x, 0.93, z, shirt);
    const h = new THREE.SphereGeometry(0.13, 10, 8); h.translate(x, 1.4, z); parts.push([h, COLS.skin]);
    const hair = new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); hair.translate(x, 1.42, z); parts.push([hair, COLS.black]);
    if (rot) for (let i = parts.length - 4; i < parts.length; i++) parts[i][0].rotateY(0);
  }
  function stallParts(kind, seed) {
    const p = [], a = AWN[kind] || AWN.food, r = I.rng(seed);
    boxG(p, 3.0, 1.0, 0.8, 0, 0.5, 0.6, COLS.wood);           // counter
    boxG(p, 3.1, 0.06, 0.9, 0, 1.03, 0.6, COLS.darkWood);      // counter top
    boxG(p, 3.0, 1.7, 0.5, 0, 0.85, -1.3, COLS.darkWood);      // back shelves
    for (const [x, z] of [[-1.5, 1.05], [1.5, 1.05], [-1.5, -1.5], [1.5, -1.5]]) boxG(p, 0.08, 2.6, 0.08, x, 1.3, z, COLS.metal);
    for (let i = 0; i < 6; i++) { // striped awning, sloping to the front
      const g = new THREE.BoxGeometry(0.58, 0.06, 3.0); g.rotateX(0.18); g.translate(-1.45 + i * 0.58 + 0.29, 2.62, -0.2); p.push([g, a[i % 2]]);
    }
    person(p, 0, -0.55, [0.85, 0.85, 0.8]);
    // goods on the counter
    for (let i = 0; i < 5; i++) {
      const x = -1.2 + i * 0.6, c = kind === 'food' || kind === 'restaurant' ? [0.6 + r() * 0.3, 0.45 + r() * 0.2, 0.2] : kind === 'clothes' ? [r(), r() * 0.6, r()] : kind === 'weapons' ? [0.22, 0.24, 0.18] : [0.8, 0.8, 0.8];
      if (kind === 'food' || kind === 'restaurant') cylG(p, 0.18, 0.15, 0.22, x, 1.17, 0.6, c, 10);
      else boxG(p, 0.4, 0.14 + r() * 0.2, 0.35, x, 1.15, 0.6, c);
    }
    for (let i = 0; i < 4; i++) boxG(p, 0.5, 0.3, 0.3, -1.1 + i * 0.75, 1.25 + (i % 2) * 0.45, -1.2, kind === 'clothes' ? [r(), r(), r() * 0.5] : [0.5 + r() * 0.3, 0.4, 0.3]);
    if (kind === 'restaurant') for (const sx of [-3.4, 3.4]) { // tables and stools beside the stall
      boxG(p, 1.4, 0.06, 0.9, sx, 0.76, 0.4, COLS.white);
      for (const [lx, lz] of [[-0.6, 0], [0.6, 0.8]]) boxG(p, 0.06, 0.74, 0.06, sx + lx, 0.37, lz, COLS.metal);
      boxG(p, 0.06, 0.74, 0.06, sx - 0.6, 0.37, 0.8, COLS.metal); boxG(p, 0.06, 0.74, 0.06, sx + 0.6, 0.37, 0, COLS.metal);
      for (const sz of [-0.35, 1.15]) cylG(p, 0.2, 0.2, 0.45, sx, 0.23, sz, [0.75, 0.15, 0.12], 8);
    }
    return p;
  }
  function atmParts() {
    const p = [];
    boxG(p, 1.3, 2.4, 1.1, 0, 1.2, 0, COLS.blue);
    boxG(p, 0.9, 0.6, 0.05, 0, 1.45, 0.56, COLS.screen);
    boxG(p, 0.7, 0.12, 0.25, 0, 1.0, 0.62, COLS.metal);
    boxG(p, 1.4, 0.35, 1.2, 0, 2.55, 0, [0.95, 0.75, 0.1]);
    return p;
  }
  function shedParts(seed) {
    const p = [], r = I.rng(seed);
    boxG(p, 5.0, 2.8, 0.2, 0, 1.4, -2.2, COLS.tin);
    boxG(p, 0.2, 2.8, 4.4, -2.5, 1.4, 0, COLS.tin); boxG(p, 0.2, 2.8, 4.4, 2.5, 1.4, 0, COLS.tin);
    const roof = new THREE.BoxGeometry(5.6, 0.08, 5.0); roof.rotateX(0.12); roof.translate(0, 3.0, 0); p.push([roof, [0.5, 0.25, 0.15]]);
    boxG(p, 2.4, 1.0, 0.7, 0, 0.5, 1.2, COLS.wood);
    for (let i = 0; i < 5; i++) boxG(p, 0.6, 0.5 + r() * 0.6, 0.6, -1.8 + i * 0.9, 0.4, -1.6, [0.3 + r() * 0.4, 0.3 + r() * 0.3, 0.2]);
    person(p, 1.6, 0.2, [0.3, 0.55, 0.75]);
    boxG(p, 0.1, 1.8, 0.1, -2.9, 0.9, 2.4, COLS.darkWood); // sign post
    return p;
  }
  function raceParts() {
    const p = [];
    boxG(p, 0.12, 4.5, 0.12, 0, 2.25, 0, COLS.white);
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute([0.06, 4.4, 0, 1.6, 4.0, 0, 0.06, 3.5, 0, 0.06, 4.4, 0, 0.06, 3.5, 0, 1.6, 4.0, 0], 3));
    f.computeVertexNormals(); p.push([f, [0.1, 0.55, 0.85]]);
    boxG(p, 3.0, 0.3, 1.2, 0, 0.15, 1.5, COLS.wood); // little jetty plank
    return p;
  }
  function cricketParts() {
    const p = [];
    boxG(p, 2.2, 0.04, 16, 0, 0.02, -6, COLS.sand);
    for (const z of [0, -12]) for (const x of [-0.12, 0, 0.12]) boxG(p, 0.04, 0.72, 0.04, x, 0.36, z, COLS.white);
    for (const z of [0, -12]) boxG(p, 0.3, 0.03, 0.03, 0, 0.73, z, COLS.wood);
    boxG(p, 0.12, 0.86, 0.06, 0.6, 0.43, 0.6, COLS.wood); // a bat leaning on a crate
    boxG(p, 0.7, 0.5, 0.5, 1.2, 0.25, 0.8, [0.6, 0.45, 0.25]);
    person(p, -2.2, -7, [0.2, 0.6, 0.3]);
    return p;
  }
  function signTex(lines, bg, fg) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 50px "Noto Sans Bengali", "Hind Siliguri", sans-serif'; g.fillText(lines[0], 256, 48, 480);
    g.font = '700 28px Rajdhani, Arial, sans-serif'; g.fillText(lines[1].toUpperCase(), 256, 98, 480);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function addSign(site, lines, bg, fg, w, h, x, y, z) {
    const tex = signTex(lines, bg, fg);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }));
    m.position.set(x, y, z); site.group.add(m); site.sign = m;
    return m;
  }
  function setSign(site, lines, bg, fg) {
    if (!site.sign) return;
    const old = site.sign.material.map;
    site.sign.material.map = site.sign.material.emissiveMap = signTex(lines, bg, fg);
    site.sign.material.needsUpdate = true;
    if (old) old.dispose();
  }

  // ---------- placing the sites ----------
  function blockedFn() {
    const rects = (VG.Buildings && VG.Buildings.list || []).map(b => b.rect).filter(Boolean);
    const P = VG.Phys;
    return (x, z, r) => {
      for (const q of rects) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true;
      if (P && P.query) {
        const g = I.groundAt(x, z);
        for (const b of P.query(x - r, z - r, x + r, z + r)) if (!b.tree && b.y1 > g + 0.4 && b.y0 < g + 3) return true;
      }
      return false;
    };
  }
  function landNear(x, z, toX, toZ) { // walk from the water towards a point until there is dry land
    const d = Math.hypot(toX - x, toZ - z) || 1;
    for (let s = 0; s < d; s += 2) { const px = x + (toX - x) / d * s, pz = z + (toZ - z) / d * s; if (I.heightAt(px, pz) > 1.0) return [px, pz]; }
    return [toX, toZ];
  }
  const ICONS = { food: ['#ffb347', 'F'], restaurant: ['#ff7f50', 'R'], weapons: ['#ffcc4d', 'W'], clothes: ['#d98cff', 'C'], dealer: ['#6fc3ff', 'V'],
    atm: ['#7ee081', '$'], property: ['#ffe08a', 'P'], race: ['#7fd0ff', 'B'], cricket: ['#c3e88d', 'K'] };
  function placeSites(scene) {
    const blocked = blockedFn();
    const M = I.Map;
    if (M && M.ICON) for (const k in ICONS) if (!M.ICON[k]) M.ICON[k] = ICONS[k];
    for (const def of SITES) {
      const sp = findSpot(def, blocked);
      if (!sp) continue;
      const site = { def, x: sp.x, z: sp.z, yaw: sp.yaw, y: I.groundAt(sp.x, sp.z), group: new THREE.Group(), robbedT: 0, removers: [] };
      site.group.name = 'ecoSite-' + def.id;
      let kind = def.kind, title = null, parts, useLocal = [0, 1.6], shop = def.shop && CATALOG[def.shop];
      if (def.kind === 'race') {
        const isl = I.byId[def.island], land = landNear(sp.x, sp.z, isl.x, isl.z);
        site.water = [sp.x, sp.z];
        site.x = land[0]; site.z = land[1]; site.y = I.groundAt(land[0], land[1]); site.yaw = Math.atan2(sp.x - land[0], sp.z - land[1]);
        parts = raceParts(); title = ['নৌকা বাইচ', 'Nil Sagar boat race']; useLocal = [0, 0.8];
      } else if (def.kind === 'cricket') { parts = cricketParts(); title = ['রাস্তার ক্রিকেট', 'Street cricket']; useLocal = [0.4, 1.4]; }
      else if (def.kind === 'prop') { parts = shedParts(def.id.length * 13); title = [PROP[def.prop].bn, PROP[def.prop].name]; useLocal = [0, 2.0]; kind = 'property'; }
      else if (shop.kind === 'atm') { parts = atmParts(); title = [shop.bn, shop.name]; useLocal = [0, 1.2]; kind = 'atm'; }
      else { parts = stallParts(shop.kind, def.id.length * 7 + 3); title = [shop.bn, shop.name]; kind = shop.kind; }
      site.kind = kind;
      const mesh = new THREE.Mesh(I.mergeColored(parts), R.mats.body);
      for (const [g] of parts) g.dispose();
      mesh.castShadow = R.gfx >= 2; mesh.receiveShadow = true;
      site.group.add(mesh);
      const aw = AWN[kind === 'property' ? 'prop' : kind] || AWN.food;
      const hex = (c) => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
      if (kind === 'atm') addSign(site, ['এটিএম', 'Padma Bank ATM'], '#f2c21b', '#0d2c5a', 1.3, 0.33, 0, 2.55, 0.61);
      else if (kind === 'property') addSign(site, propSignLines(def.prop), '#f4ead2', '#5a2d0c', 1.6, 0.42, -2.9, 1.9, 2.46);
      else if (kind === 'race') addSign(site, title, '#0f3d5c', '#e8f6ff', 2.2, 0.55, 0, 1.4, 0.12);
      else if (kind === 'cricket') addSign(site, title, '#1d4d2a', '#f5f0d0', 2.2, 0.55, 1.2, 1.0, 1.06);
      else addSign(site, title, hex(aw[0]), '#fff8e6', 3.0, 0.75, 0, 3.1, 1.25);
      site.group.position.set(site.x, site.y, site.z); site.group.rotation.y = site.yaw;
      site.group.updateMatrixWorld(true);
      R.root.add(site.group);
      // where you stand to use it
      const s = Math.sin(site.yaw), c = Math.cos(site.yaw);
      site.ux = site.x + s * useLocal[1] + c * useLocal[0]; site.uz = site.z + c * useLocal[1] - s * useLocal[0];
      // a collision box for the counter / booth
      if (VG.Phys && kind !== 'race' && kind !== 'cricket') {
        const hw = kind === 'atm' ? 0.65 : kind === 'property' ? 2.6 : 1.6, b = VG.Phys.add({ x0: site.x - hw, x1: site.x + hw, z0: site.z - hw, z1: site.z + hw, y0: site.y, y1: site.y + 1.05, mat: 'wood' });
        R.boxes.push(b);
      }
      site.removers.push(I.use({
        x: site.ux, y: site.y + 1, z: site.uz, r: 2.8, h: 2.2,
        get label() { return useLabel(site); },
        fn: () => useSite(site),
      }));
      if (M && M.addLandmark) M.addLandmark({ id: 'eco-' + def.id, kind, x: Math.round(site.x), z: Math.round(site.z), r: 30, name: title[1], bn: title[0], island: def.island });
      R.sites.push(site);
    }
  }
  function propSignLines(id) {
    return st().props[id] ? ['আপনার ব্যবসা', 'Yours · ' + PROP[id].name] : ['বিক্রি হবে · ' + fmt(propPrice(st(), PROP[id])), 'For sale'];
  }
  function useLabel(site) {
    const d = site.def;
    if (site.robbedT > 0) return 'Closed for now · বন্ধ';
    if (d.kind === 'race') return 'Boat race, entry ' + fmt(RACE_FEE) + ' · নৌকা বাইচ';
    if (d.kind === 'cricket') return 'Street cricket, entry ' + fmt(CRICKET_FEE) + ' · ক্রিকেট';
    if (d.kind === 'prop') {
      const ps = st().props[d.prop];
      return ps ? `Collect ${fmt(ps.pending)} · ${PROP[d.prop].name}` : `Buy ${PROP[d.prop].name}, ${fmt(propPrice(st(), PROP[d.prop]))} · কিনুন`;
    }
    const shop = CATALOG[d.shop], nm = site.title ? site.title[1] : shop.name, bn = site.title ? site.title[0] : shop.bn;
    return (shop.kind === 'atm' ? 'Use ATM' : shop.kind === 'restaurant' ? 'Eat at ' + nm : 'Shop at ' + nm) + ' · ' + bn;
  }
  function useSite(site) {
    if (site.robbedT > 0) { say('পরে আসেন, দোকান বন্ধ!', 'Come back later, we are closed!'); return; }
    if (site.def.kind === 'race') { startRace(site); return; }
    if (site.def.kind === 'cricket') { startCricket(site); return; }
    open(site.def.kind === 'prop' ? 'prop:' + site.def.prop : site.def.shop, site);
  }

  // ---------- applying what was bought ----------
  function heal(p, n) { if (p && p.alive) p.health = Math.min(100, p.health + n); }
  function giveAmmo(p, which) {
    if (!p || !p.ammo) return;
    for (const id of (VG.WEAPON_ORDER || Object.keys(p.ammo))) {
      const d = VG.WEAPONS && VG.WEAPONS[id], a = p.ammo[id];
      if (!d || !a) continue;
      if (which === 'all' || which === id) { a.mag = d.mag; a.reserve = Math.max(a.reserve, d.reserve); }
      if (which === 'extra') { a.mag = d.mag; a.reserve = Math.max(a.reserve, d.reserve * 2); }
    }
  }
  function deliver(kind, site) {
    const V = VG.Vehicles; if (!V || !V.spawnNear) return null;
    const old = R.delivered[kind];
    if (old && !old.removed && !old.driver && V.remove) V.remove(old);
    const s = site || { x: VG.Game.player.pos.x, z: VG.Game.player.pos.z, yaw: VG.Game.player.yaw };
    const v = V.spawnNear(kind, s.x + Math.sin(s.yaw) * 9, s.z + Math.cos(s.yaw) * 9, s.yaw + Math.PI / 2);
    if (v) R.delivered[kind] = v;
    return v;
  }

  // ---------- the purchase menu ----------
  const menu = { el: null, rows: [], sel: 0, id: null, site: null, msg: '', custom: null }; // custom: E.choose() panel
  function menuEl() {
    if (menu.el) return menu.el;
    const el = document.createElement('div'); el.id = 'ecoMenu';
    el.innerHTML = '<div class="hd"><b></b><span></span></div><div class="wl"></div><ol></ol><div class="msg"></div><div class="ft"></div>';
    el.addEventListener('click', (e) => {
      const li = e.target.closest && e.target.closest('li'); if (!li) return;
      const i = +li.dataset.i; menu.sel = i; activate(i);
    });
    el.addEventListener('mousemove', (e) => { const li = e.target.closest && e.target.closest('li'); if (li && +li.dataset.i !== menu.sel) { menu.sel = +li.dataset.i; renderMenu(); } });
    document.body.appendChild(el);
    return (menu.el = el);
  }
  const row = (name, bn, price, act, o) => Object.assign({ name, bn, price, act, ok: price === null || price === undefined || E.canAfford(price) }, o || {});
  function buildRows() {
    const id = menu.id, s = st(), rows = [], p = VG.Game && VG.Game.player;
    if (menu.custom) return menu.custom.rows().map(r => row(r.name, r.bn || '', r.price === undefined ? null : r.price, r.act || null, { ok: r.ok !== false && (r.price == null || E.canAfford(r.price)), note: r.note || '', key: r.key || '', cur: !!r.cur }));
    if (id.indexOf('prop:') === 0) {
      const def = PROP[id.slice(5)], ps = s.props[def.id];
      if (!ps) {
        const price = propPrice(s, def);
        rows.push(row(`Buy for ${fmt(price)}`, `কিনুন · আয় ${fmt(def.income)} প্রতি ${Math.round(def.interval / 60 * 10) / 10} মিনিট, সর্বোচ্চ ${fmt(def.cap)}`, price, () => {
          if (!buyProp(s, def)) return 'Not enough cash · টাকা নেই';
          changed(-price, def.name); setSign(menu.site, propSignLines(def.id), '#f4ead2', '#5a2d0c');
          banner('ব্যবসা কেনা হলো · BUSINESS BOUGHT', def.name);
          return 'It is yours. Come back to collect the income.';
        }, { note: `+${fmt(def.income)} / ${Math.round(def.interval)} s` }));
      } else {
        rows.push(row(`Collect ${fmt(ps.pending)}`, `আয় তুলুন · প্রতি ${Math.round(def.interval)} সেকেন্ডে ${fmt(def.income)}, সর্বোচ্চ ${fmt(def.cap)}`, null, () => {
          const a = collect(s, def.id); if (a > 0) { changed(a, def.name); return 'Collected ' + fmt(a); } return 'Nothing yet, come back later · এখনো কিছু নেই';
        }, { ok: ps.pending > 0 }));
        rows.push(row(`Sell for ${fmt(Math.round(def.price * 0.6) + ps.pending)}`, 'বিক্রি করুন', null, () => {
          const a = sellProp(s, def); changed(a, 'Sold ' + def.name); setSign(menu.site, propSignLines(def.id), '#f4ead2', '#5a2d0c'); return 'Sold for ' + fmt(a);
        }));
      }
      return rows;
    }
    const shop = CATALOG[id];
    if (shop.kind === 'atm') {
      for (const a of [1000, 5000]) rows.push(row(`Deposit ${fmt(a)}`, 'জমা দিন', null, () => { const d = deposit(s, a); if (d) changed(-d, 'Deposit'); return d ? 'Deposited ' + fmt(d) + ' · জমা হয়েছে' : 'No cash to deposit'; }, { ok: s.cash >= a }));
      rows.push(row('Deposit all cash', 'সব জমা দিন', null, () => { const a = deposit(s, s.cash); if (a) changed(-a, 'Deposit'); return a ? 'Deposited ' + fmt(a) : 'No cash to deposit'; }, { ok: s.cash > 0 }));
      for (const a of [1000, 5000]) rows.push(row(`Withdraw ${fmt(a)}`, 'টাকা তুলুন', null, () => { const w = withdraw(s, a); if (w) changed(w, 'Withdrawal'); return w ? 'Withdrew ' + fmt(w) : 'Not enough in the bank'; }, { ok: s.bank >= a }));
      rows.push(row('Withdraw everything', 'সব তুলুন', null, () => { const w = withdraw(s, s.bank); if (w) changed(w, 'Withdrawal'); return w ? 'Withdrew ' + fmt(w) : 'The account is empty'; }, { ok: s.bank > 0 }));
      return rows;
    }
    for (const it of shop.items) {
      if (it.lock && !s.unlocked[it.id]) { rows.push(row(it.name, it.bn + ' · লেভেল বাড়ান', it.price, null, { ok: false, locked: true, note: 'Locked · level up' })); continue; }
      if (it.outfit) {
        const own = !!s.outfits[it.outfit], wearing = s.outfit === it.outfit;
        rows.push(row(it.name, it.bn + (wearing ? ' · পরে আছেন' : own ? ' · আপনার' : ''), own ? null : it.price, () => {
          if (!own) { if (!E.spend(it.price, it.name)) return 'Not enough cash · টাকা নেই'; s.outfits[it.outfit] = 1; }
          s.outfit = it.outfit; dirty = true; applyOutfit();
          return wearing ? 'Already wearing it' : 'Looking sharp! · দারুণ লাগছে!';
        }, { note: wearing ? 'Wearing' : own ? 'Owned · wear' : '' }));
        continue;
      }
      if (it.vehicle) {
        const own = !!s.vehicles[it.vehicle];
        rows.push(row(it.name, it.bn + (own ? ' · আপনার' : ''), own ? null : it.price, () => {
          if (!own) { if (!E.spend(it.price, it.name)) return 'Not enough cash · টাকা নেই'; s.vehicles[it.vehicle] = 1; dirty = true; }
          const v = deliver(it.vehicle, menu.site);
          return v ? (own ? 'Delivered outside · বাইরে রাখা আছে' : 'Bought and parked outside!') : 'Bought. No room to park it here, try a garage.';
        }, { note: own ? 'Owned · deliver free' : '' }));
        continue;
      }
      if (it.rent) {
        rows.push(row(it.name, it.bn, it.price, () => {
          if (!E.spend(it.price, it.name)) return 'Not enough cash · টাকা নেই';
          const v = deliver(it.rent, menu.site);
          if (!v) { E.add(it.price, 'Refund'); return 'No room on the water, refunded'; }
          return 'Your boat is waiting at the water · নৌকা তৈরি';
        }));
        continue;
      }
      const price = itemPrice(s, it);
      rows.push(row(it.name, it.bn, price, () => {
        if (it.heal && p && p.health >= 100 && !it.ammo && !it.boost) return 'You are full already · পেট ভরা';
        if (!E.spend(price, it.name)) return 'Not enough cash · টাকা নেই';
        if (it.heal) heal(p, it.heal);
        if (it.ammo) giveAmmo(p, it.ammo);
        if ((it.weapon || it.grant) && VG.Arsenal) { const m = VG.Arsenal.grant(p, it); if (m) return m; }
        if (it.boost) R.boostT = it.boost;
        return it.ammo ? 'Ammo loaded · গুলি ভরা হলো' : it.boost ? 'A feast! You feel tough · শক্তি বাড়লো' : 'Delicious! · মজা!';
      }, { note: (it.heal ? `+${it.heal} health` : it.ammo ? 'ammo' : '') + (price < it.price ? ' · discount' : '') }));
    }
    if (shop.kind === 'dealer') for (const it of shop.items) if (it.vehicle && s.vehicles[it.vehicle]) {
      const back = Math.round(it.price * 0.5);
      rows.push(row(`Sell your ${it.name}`, 'বিক্রি · ' + it.bn, null, () => { delete s.vehicles[it.vehicle]; E.add(back, 'Sold ' + it.name); return 'Sold for ' + fmt(back); }, { note: '+' + fmt(back) }));
    }
    if (shop.kind === 'food' || shop.kind === 'clothes' || shop.kind === 'restaurant') rows.push(row('Rob the till', 'ক্যাশ লুট · পুলিশ আসবে!', null, () => {
      const a = 150 + Math.floor(Math.random() * 450);
      E.add(a, 'Robbery'); if (menu.site) menu.site.robbedT = 180;
      if (VG.Life && VG.Life.addTrouble) { VG.safe('econ-trouble', () => { VG.Life.addTrouble('hurtCiv'); }); }
      say('চোর! চোর! পুলিশ!', 'Thief! Thief! Police!');
      setTimeout(close, 400);
      return 'You grabbed ' + fmt(a) + '. Run!';
    }, { danger: true }));
    return rows;
  }
  function renderMenu() {
    const el = menuEl(), s = st();
    let title = ['', ''];
    if (menu.custom) title = menu.custom.title;
    else if (menu.id.indexOf('prop:') === 0) { const d = PROP[menu.id.slice(5)]; title = [d.bn, d.name]; }
    else if (menu.site && menu.site.title) title = menu.site.title;
    else { const sh = CATALOG[menu.id]; title = [sh.bn, sh.name]; }
    el.children[0].children[0].textContent = title[0];
    el.children[0].children[1].textContent = title[1];
    el.children[1].textContent = menu.custom && menu.custom.sub !== undefined ? menu.custom.sub : `নগদ · Cash ${fmt(s.cash)}   ·   ব্যাংক · Bank ${fmt(s.bank)}`;
    el.classList.toggle('grid', !!(menu.custom && menu.custom.grid));
    menu.rows = buildRows();
    menu.rows.push(row('Close', 'বন্ধ করুন', null, () => { close(); return ''; }, { key: menu.custom && menu.custom.grid ? 'Q' : '' }));
    menu.sel = clamp(menu.sel, 0, menu.rows.length - 1);
    const ol = el.children[2]; ol.innerHTML = '';
    menu.rows.forEach((r, i) => {
      const li = document.createElement('li'); li.dataset.i = i;
      if (i === menu.sel) li.classList.add('sel');
      if (!r.ok) li.classList.add('dis');
      if (r.cur) li.classList.add('cur');
      const n = document.createElement('i'); n.textContent = r.key || (menu.custom && menu.custom.keyed ? '·' : i < 9 ? String(i + 1) : '·'); li.appendChild(n);
      const t = document.createElement('span'); t.className = 'n'; t.textContent = r.name;
      const sm = document.createElement('small'); sm.textContent = r.bn + (r.note ? ' · ' + r.note : ''); t.appendChild(sm); li.appendChild(t);
      const pr = document.createElement('span'); pr.className = 'p' + (r.price === 0 ? ' free' : '');
      pr.textContent = r.locked ? 'LOCKED' : r.price === null || r.price === undefined ? '' : r.price === 0 ? 'FREE' : fmt(r.price);
      li.appendChild(pr);
      ol.appendChild(li);
    });
    el.children[3].textContent = menu.msg;
    const G = VG.Game, k = G && G.keyLabel ? G.keyLabel('use') : 'F';
    const verb = menu.custom ? menu.custom.verb || 'choose' : 'buy';
    el.children[4].textContent = G && G.touch ? `Tap to ${verb} · Close at the end` : `[${menu.custom && menu.custom.keyed ? 'keys shown' : '1-9'}] or click: ${verb} · [W/S, ↑/↓, wheel] move · [${k}/Enter] select · [Q/Esc] close`;
  }
  function activate(i) {
    const r = menu.rows[i];
    if (!r || !r.act) { menu.msg = r && r.locked ? 'Reach a higher level to unlock this · লেভেল বাড়ান' : ''; renderMenu(); return; }
    if (menu.custom && !r.ok && !r.price) { menu.msg = r.note || ''; beep(); renderMenu(); return; }
    if (!r.ok && r.price) { menu.msg = 'Not enough cash · টাকা নেই'; beep(); renderMenu(); return; }
    const m = VG.safe('econ-buy', r.act);
    if (!menu.id) return; // closed by the action
    menu.msg = m || ''; beep(); renderMenu(); drawWallet();
  }
  function onKey(e) {
    if (!menu.id) return;
    const G = VG.Game, use = G && G.binds ? G.binds.use : 'KeyF';
    let used = true;
    const hot = menu.custom && menu.custom.keyed ? keyRow(e) : -1;
    if (hot >= 0) { menu.sel = hot; if (!e.repeat) activate(hot); }
    else if (menu.custom && menu.custom.keyed && /^(Digit|Numpad)\d$/.test(e.code)) { /* no such floor */ }
    else if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code[5] - 1; if (i < menu.rows.length) { menu.sel = i; activate(i); } }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { menu.sel = (menu.sel - 1 + menu.rows.length) % menu.rows.length; renderMenu(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { menu.sel = (menu.sel + 1) % menu.rows.length; renderMenu(); }
    else if (e.code === 'Enter' || e.code === 'Space' || e.code === use || e.code === 'KeyE') { if (!e.repeat) activate(menu.sel); }
    else if (e.code === 'Escape' || e.code === 'KeyQ' || e.code === 'Backspace' || e.code === 'KeyX') { if (e.code !== 'Escape') e.preventDefault(); close(); }
    else if (e.code === 'KeyM' || e.code === 'Tab') { /* swallow while shopping */ }
    else used = false;
    if (used) { e.stopPropagation(); if (e.code !== 'Escape') e.preventDefault(); }
  }
  function keyRow(e) { // a custom panel's own key labels: digits (top row or keypad) and letters
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code) || /^Key([A-Z])$/.exec(e.code);
    if (!m) return -1;
    for (let i = 0; i < menu.rows.length; i++) if (menu.rows[i].key === m[1]) return i;
    return -1;
  }
  let wheelAcc = 0;
  function onWheel(e) {
    if (!menu.id) return;
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) < 40) return;
    menu.sel = (menu.sel + (wheelAcc > 0 ? 1 : -1) + menu.rows.length) % menu.rows.length; wheelAcc = 0; renderMenu();
  }
  function freeze(on) {
    const G = VG.Game; if (!G || !G.player) return;
    const p = G.player;
    if (on) {
      if (R.frozen) return;
      R.frozen = { cin: G.cinematic };
      G.cinematic = true;
      p.look = function () {}; // keep the view still under pointer lock
      if (p.vel) p.vel.set(0, p.vel.y, 0);
    } else if (R.frozen) {
      G.cinematic = R.frozen.cin; R.frozen = null;
      if (Object.prototype.hasOwnProperty.call(p, 'look')) delete p.look;
    }
  }
  function open(id, site) {
    if (!R || (!CATALOG[id] && !(typeof id === 'string' && id.indexOf('prop:') === 0 && PROP[id.slice(5)]))) return false;
    if (R.cricket || (R.race && R.race.state === 'run')) return false;
    menu.id = id; menu.site = site || null; menu.sel = 0; menu.msg = ''; menu.custom = null;
    if (site && R.extra.indexOf(site) < 0 && R.sites.indexOf(site) < 0) R.extra.push(site); // a building counter: its robbery cool-down ticks here
    freeze(true);
    renderMenu();
    menuEl().classList.add('open');
    const sh = CATALOG[id];
    if (sh && sh.greet) say(sh.greet[0], sh.greet[1]);
    return true;
  }
  function close() {
    if (!menu.id) return;
    menu.id = null; menu.site = null; menu.custom = null;
    if (menu.el) menu.el.classList.remove('open', 'grid');
    if (R) freeze(false);
  }
  E.open = (id, siteId) => open(id, R && siteId ? R.sites.find(s => s.def.id === siteId) : R && R.sites.find(s => s.def.shop === id));
  E.close = close;
  // a shop counter that is not one of the stalls (buildings.js street counters): site {def: {id, shop}, robbedT}
  E.openAt = (id, site) => open(id, site);
  E.siteLabel = (site) => useLabel(site);
  E.useSite = (site) => useSite(site);
  // a panel of choices in the same window (keyboard, mouse and touch): lift floors, the wardrobe, the caretaker...
  // o: {title: [bn, en], sub?, grid?, verb?, rows() -> [{name, bn?, note?, price?, key?, cur?, ok?, act() -> message}]}
  // rows with `key` ('0'-'9', 'A'-'Z') are chosen with that key; act() may call E.close().
  E.choose = function (o) {
    if (!R || !o || typeof o.rows !== 'function') return false;
    if (R.cricket || (R.race && R.race.state === 'run')) return false;
    if (menu.id) close();
    menu.id = 'choose'; menu.site = null; menu.sel = 0; menu.msg = ''; menu.custom = o;
    o.keyed = o.rows().some(r => r.key);
    freeze(true);
    renderMenu();
    if (o.sel !== undefined) { menu.sel = clamp(o.sel, 0, menu.rows.length - 1); renderMenu(); }
    menuEl().classList.add('open');
    return true;
  };
  E.isOpen = () => !!menu.id;

  // ---------- buildings.js functional desks ----------
  const HOSPITAL_FEE = 300, GARAGE_RENT = 100;
  E.intercept = function (b, u, p) {
    if (!R || !u) return false;
    if (u.fn === 'hospital') {
      if (p && p.health >= 100) { banner('আপনি সুস্থ · YOU ARE FINE', 'No treatment needed'); return true; }
      if (E.spend(HOSPITAL_FEE, 'Hospital')) { heal(p, 100); banner('TREATED · সুস্থ', (b && b.name || 'Hospital') + ' · ' + fmt(HOSPITAL_FEE)); }
      else { heal(p, 100); banner('TREATED FREE · বিনামূল্যে চিকিৎসা', 'Charity ward: you could not pay'); }
      return true;
    }
    if (u.fn === 'armory') return open('arms', null);
    if (u.fn === 'garage') {
      const kind = (b && b.vehicle) || 'car';
      if (st().vehicles[kind]) return false; // your own: free
      if (!E.spend(GARAGE_RENT, 'Rental')) { banner('ভাড়া ' + fmt(GARAGE_RENT) + ' · RENT ' + fmt(GARAGE_RENT), 'Not enough cash'); return true; }
      return false; // paid: the garage hands it over
    }
    return false;
  };

  // ---------- clothes: the first-person sleeves ----------
  const OUTFITS = {
    camo: { color: 0x5a6040 }, checkshirt: { color: 0xb3262b }, panjabi: { color: 0xece6d6 }, jersey: { color: 0x0f6b3a },
    fatua: { color: 0x2c3e73 }, leather: { color: 0x1a1a1c, rough: 0.45 }, hawaii: { color: 0x1f7fb6 },
  };
  E.OUTFITS = OUTFITS;
  function outfitTex(id) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), r = I.rng(id.length * 31);
    const base = '#' + OUTFITS[id].color.toString(16).padStart(6, '0');
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    if (id === 'checkshirt') {
      g.fillStyle = 'rgba(40,8,10,.75)'; for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 10, 128); g.fillRect(0, i, 128, 10); }
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 18; i < 128; i += 32) { g.fillRect(i, 0, 2, 128); g.fillRect(0, i, 128, 2); }
    } else if (id === 'panjabi') {
      g.fillStyle = 'rgba(160,150,120,.25)'; for (let i = 0; i < 128; i += 4) g.fillRect(i, 0, 1, 128);
    } else if (id === 'jersey') {
      g.fillStyle = '#c8102e'; g.save(); g.translate(64, 64); g.rotate(-0.6); g.fillRect(-90, -14, 180, 22); g.restore();
      g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < 128; y += 4) for (let x = (y / 4 % 2) * 2; x < 128; x += 4) g.fillRect(x, y, 1, 1);
    } else if (id === 'fatua') {
      g.fillStyle = '#e8dcc0';
      for (let y = 8; y < 128; y += 32) for (let x = 8 + (y / 32 % 2) * 16; x < 128; x += 32) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.closePath(); g.fill(); }
    } else if (id === 'leather') {
      for (let i = 0; i < 500; i++) { const v = 20 + r() * 25 | 0; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(r() * 128, r() * 128, 2, 2); }
    } else if (id === 'hawaii') {
      for (let i = 0; i < 9; i++) {
        const x = r() * 128, y = r() * 128;
        g.fillStyle = '#2e8b57'; g.beginPath(); g.ellipse(x + 8, y + 6, 10, 4, 0.6, 0, 7); g.fill();
        g.fillStyle = i % 2 ? '#f4d03f' : '#ff6f91';
        for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, 0, 7); g.fill(); }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
      }
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  function sleeveMats() {
    const G = VG.Game, out = new Set();
    if (!G || !G.vmRoot) return out;
    G.vmRoot.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && !m.vertexColors && m.map && m.roughness === (m.userData.ecoRough || 0.96) && m.metalness === 0) out.add(m);
    });
    return out;
  }
  function applyOutfit() {
    if (!R) return;
    const id = st().outfit;
    for (const m of sleeveMats()) {
      if (!m.userData.ecoOrig) m.userData.ecoOrig = { map: m.map, rough: m.roughness };
      R.sleeves.add(m);
      let map = m.userData.ecoOrig.map, rough = m.userData.ecoOrig.rough;
      if (id !== 'camo' && OUTFITS[id]) { map = R.outfitTex[id] || (R.outfitTex[id] = outfitTex(id)); rough = OUTFITS[id].rough || 0.96; }
      if (m.map !== map) { m.map = map; m.needsUpdate = true; }
      m.roughness = rough; m.userData.ecoRough = rough;
    }
    R.outfitApplied = id;
  }
  function restoreSleeves() {
    if (!R) return;
    for (const m of R.sleeves) if (m.userData.ecoOrig) { m.map = m.userData.ecoOrig.map; m.roughness = m.userData.ecoOrig.rough; m.userData.ecoRough = 0; m.needsUpdate = true; delete m.userData.ecoOrig; }
    for (const k in R.outfitTex) R.outfitTex[k].dispose();
  }

  // ---------- cash lying around ----------
  const N_CASH = 16;
  function cashSpot(r) {
    const roads = I.roads;
    for (let tries = 0; tries < 40; tries++) {
      const rd = roads[Math.floor(r() * roads.length)], pts = rd.pts, i = Math.floor(r() * (pts.length - 1));
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], t = r(), dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
      const side = r() < 0.5 ? -1 : 1, off = rd.width / 2 + 1.5;
      const x = x0 + dx * t - dz / L * off * side, z = z0 + dz * t + dx / L * off * side;
      if (I.heightAt(x, z) > 0.8 && I.deckAt(x, z) === null) return [x, z, I.groundAt(x, z)];
    }
    return null;
  }
  function buildCash() {
    const parts = [];
    boxG(parts, 0.36, 0.1, 0.18, 0, 0, 0, [0.35, 0.6, 0.35]);
    boxG(parts, 0.06, 0.11, 0.19, 0, 0, 0, [0.9, 0.85, 0.7]);
    const im = new THREE.InstancedMesh(I.mergeColored(parts), R.mats.cash, N_CASH);
    for (const [g] of parts) g.dispose();
    im.name = 'ecoCash'; im.frustumCulled = false;
    R.root.add(im);
    R.cash = { im, list: [] };
    const r = I.rng(Date.now() & 0xffff);
    for (let i = 0; i < N_CASH; i++) R.cash.list.push({ at: cashSpot(r), amt: 40 + Math.floor(r() * 9) * 40, t: 0, r });
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
  function tickCash(dt, G) {
    const C = R.cash; if (!C) return;
    const p = G.player, at = G.driving ? G.driving.pos : p.pos, reach = G.driving ? 3.5 : 1.7;
    const spin = R.t * 2.2;
    for (let i = 0; i < C.list.length; i++) {
      const c = C.list[i];
      if (!c.at) { c.t -= dt; if (c.t <= 0) { c.at = cashSpot(c.r); c.amt = 40 + Math.floor(c.r() * 9) * 40; } }
      if (c.at && p.alive && Math.abs(at.x - c.at[0]) < reach && Math.abs(at.z - c.at[1]) < reach && Math.abs(at.y - c.at[2]) < 3) {
        E.add(c.amt, 'Found cash · টাকা পেলেন'); beep();
        c.at = null; c.t = 120;
      }
      if (c.at) _p.set(c.at[0], c.at[2] + 0.55 + Math.sin(R.t * 2 + i) * 0.12, c.at[1]), _s.set(1, 1, 1);
      else _p.set(0, -500, 0), _s.set(0.001, 0.001, 0.001);
      C.im.setMatrixAt(i, _m.compose(_p, _q.setFromAxisAngle(_up, spin + i), _s));
    }
    C.im.instanceMatrix.needsUpdate = true;
  }

  // ---------- boat race ----------
  const RACE_FEE = 200;
  function raceEl() {
    let el = $('ecoRace');
    if (!el) { el = document.createElement('div'); el.id = 'ecoRace'; el.innerHTML = '<div class="big"></div><div class="sm"></div>'; document.body.appendChild(el); }
    return el;
  }
  const tfmt = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
  function startRace(site) {
    const G = VG.Game, V = VG.Vehicles;
    if (!V || !V.spawnNear || !V.enter) { banner('নৌকা নেই · NO BOATS', 'Come back later'); return; }
    if (R.race && R.race.state === 'run') return;
    if (!E.spend(RACE_FEE, 'Race entry')) { banner('এন্ট্রি ' + fmt(RACE_FEE) + ' · ENTRY ' + fmt(RACE_FEE), 'Not enough cash'); return; }
    const isl = I.byId[site.def.island], a0 = Math.atan2(site.water[1] - isl.z, site.water[0] - isl.x);
    const cps = raceCourse(site.def.island, { start: a0 + 0.2, arc: Math.PI * 1.1 });
    if (cps.length < 4) { E.add(RACE_FEE, 'Refund'); banner('রেস বাতিল · RACE CANCELLED', 'The course is not clear'); return; }
    if (R.raceBoat && !R.raceBoat.removed && !R.raceBoat.driver && V.remove) V.remove(R.raceBoat);
    const v = V.spawnNear('speedboat', site.water[0], site.water[1], Math.atan2(cps[0][0] - site.water[0], cps[0][1] - site.water[1]));
    if (!v) { E.add(RACE_FEE, 'Refund'); banner('নৌকা নেই · NO BOAT', 'No room on the water'); return; }
    R.raceBoat = v;
    V.enter(v, G.player);
    R.race = raceNew(cps, { from: [v.pos.x, v.pos.z] });
    R.race.countdown = 3; R.race.away = 0;
    buoys(true);
    raceEl().classList.add('on');
    banner('নৌকা বাইচ · BOAT RACE', `${cps.length} buoys · par ${tfmt(R.race.par)} · gold ${fmt(3000)}`);
    say('রেডি... গো!', 'Ready... go!', { bn: 'রেফারি', en: 'Starter' });
  }
  function buoys(on) {
    if (!R.buoys) {
      const g = new THREE.TorusGeometry(R.race ? R.race.r * 0.6 : 9, 0.7, 8, 32);
      const cur = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85, depthWrite: false }));
      const nxt = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.45, depthWrite: false }));
      cur.name = 'ecoBuoyCur'; nxt.name = 'ecoBuoyNext';
      R.root.add(cur, nxt); R.buoys = [cur, nxt];
    }
    R.buoys[0].visible = R.buoys[1].visible = !!on;
    if (on) placeBuoys();
  }
  function placeBuoys() {
    const r = R.race; if (!r) return;
    const set = (m, i) => {
      const c = r.cps[i]; if (!c) { m.visible = false; return; }
      m.visible = true; m.position.set(c[0], 6.5, c[1]);
      const n = r.cps[i + 1] || c, prev = r.cps[i - 1] || [c[0] - (n[0] - c[0]), c[1] - (n[1] - c[1])];
      m.rotation.set(0, Math.atan2(n[0] - prev[0], n[1] - prev[1]), 0);
    };
    set(R.buoys[0], r.idx); set(R.buoys[1], r.idx + 1);
  }
  function endRace(how) {
    const r = R.race; if (!r) return;
    buoys(false);
    const el = raceEl();
    if (how === 'finish') {
      const pr = racePrize(r);
      if (pr.prize) E.add(pr.prize, 'Race ' + (pr.medal || 'finish'));
      const m = { gold: 'সোনা · GOLD', silver: 'রুপা · SILVER', bronze: 'ব্রোঞ্জ · BRONZE' }[pr.medal] || 'শেষ · FINISHED';
      banner(m + ' ' + tfmt(r.t), 'Prize ' + fmt(pr.prize) + ' · par ' + tfmt(r.par));
      el.children[0].textContent = m; el.children[1].textContent = tfmt(r.t) + ' · ' + fmt(pr.prize);
    } else {
      banner('রেস শেষ · RACE OVER', how === 'timeout' ? 'Out of time' : 'You left the boat');
      el.children[0].textContent = 'RACE OVER';
    }
    R.raceShowT = 4;
  }
  function tickRace(dt, real, G) {
    const r = R.race;
    if (R.raceShowT > 0) { R.raceShowT -= real; if (R.raceShowT <= 0 && (!r || r.state !== 'run')) { raceEl().classList.remove('on'); R.race = null; } }
    if (!r || r.state !== 'run') return;
    const v = R.raceBoat, el = raceEl();
    if (r.countdown > 0) {
      r.countdown -= dt;
      el.children[0].textContent = r.countdown > 0 ? String(Math.ceil(r.countdown)) : 'GO! · চলো!';
      el.children[1].textContent = 'Steer through the yellow rings · হলুদ বৃত্ত দিয়ে যান';
      return;
    }
    if (!v || v.removed || G.driving !== v) { r.away += dt; if (r.away > 5) { r.state = 'quit'; endRace('quit'); return; } } else r.away = 0;
    const at = v && !v.removed ? v.pos : G.player.pos;
    const ev = raceStep(r, at.x, at.z, dt);
    if (ev === 'cp') { beep(); placeBuoys(); }
    else if (ev === 'finish' || ev === 'timeout') { endRace(ev); return; }
    el.children[0].textContent = `${r.idx + 1}/${r.cps.length} · ${tfmt(r.t)}`;
    el.children[1].textContent = `Par ${tfmt(r.par)} · limit ${tfmt(r.limit)}` + (r.away > 0 ? ' · GET BACK IN THE BOAT!' : '');
    R.buoys[0].scale.setScalar(1 + Math.sin(R.t * 4) * 0.05);
  }
  function raceRadar(c, G, k) {
    const r = R && R.race; if (!r || r.state !== 'run') return;
    c.fillStyle = '#ffd34d';
    for (let i = r.idx; i < Math.min(r.cps.length, r.idx + 3); i++) {
      c.globalAlpha = i === r.idx ? 1 : 0.45;
      c.beginPath(); c.arc(r.cps[i][0], r.cps[i][1], 7 / k, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ---------- street cricket ----------
  const CRICKET_FEE = 50, BALLS = 6;
  function startCricket(site) {
    if (R.cricket || menu.id) return;
    if (!E.spend(CRICKET_FEE, 'Cricket')) { banner('এন্ট্রি ' + fmt(CRICKET_FEE), 'Not enough cash'); return; }
    let cv = $('ecoCricket');
    if (!cv) {
      cv = document.createElement('canvas'); cv.id = 'ecoCricket'; cv.width = 460; cv.height = 300;
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); swing(); });
      document.body.appendChild(cv);
    }
    cv.classList.add('on');
    R.cricket = { cv, ball: 0, runs: 0, outs: 0, phase: 'wait', t: 0, wait: 1.2, T: 1, hit: null, last: '', log: [], site };
    freeze(true);
    say('ব্যাট ধরেন, বল আসতেছে!', 'Grab the bat, here comes the ball!', { bn: 'বোলার', en: 'Bowler' });
  }
  function swing() {
    const c = R && R.cricket; if (!c || c.phase !== 'ball' || c.hit !== null) return;
    c.hit = c.t - c.T; // seconds early (-) or late (+) against the ball reaching the bat
    resolveBall(c, c.hit);
  }
  function resolveBall(c, err) {
    const runs = cricketShot(err);
    if (runs < 0) { c.outs++; c.last = err === null ? 'BOWLED! · বোল্ড!' : 'OUT! · আউট!'; c.log.push('W'); }
    else { c.runs += runs; c.last = runs === 6 ? 'SIX! · ছক্কা!' : runs === 4 ? 'FOUR! · চার!' : runs ? runs + (runs === 1 ? ' run' : ' runs') : 'Dot ball · ডট'; c.log.push(String(runs)); }
    c.phase = 'result'; c.t = 0; c.ball++;
    beep();
  }
  function endCricket(G) {
    const c = R.cricket; if (!c) return;
    const prize = cricketPrize(c.runs, c.outs);
    if (prize) E.add(prize, 'Cricket ' + c.runs + ' runs');
    banner(`${c.runs} রান · ${c.runs} RUNS`, `${c.outs} out · prize ${fmt(prize)}`);
    c.cv.classList.remove('on');
    R.cricket = null; freeze(false);
  }
  function onCricketKey(e) {
    if (!R || !R.cricket) return;
    const G = VG.Game, use = G && G.binds ? G.binds.use : 'KeyF';
    if (e.code === 'Space' || e.code === 'Enter' || e.code === use || e.code === 'KeyE') { if (!e.repeat) swing(); e.preventDefault(); e.stopPropagation(); }
    else if (e.code === 'KeyQ' || e.code === 'Backspace') { R.cricket.ball = BALLS; R.cricket.phase = 'result'; R.cricket.t = 9; e.stopPropagation(); }
  }
  function onCricketMouse(e) { if (R && R.cricket && document.pointerLockElement) { swing(); } }
  function tickCricket(real, G) {
    const c = R.cricket; if (!c) return;
    if (!G.player.alive || G.paused) { endCricket(G); return; }
    c.t += real;
    if (c.phase === 'wait' && c.t > c.wait) { c.phase = 'ball'; c.t = 0; c.T = 0.75 + Math.random() * 0.5; c.hit = null; c.swingAt = 0; }
    else if (c.phase === 'ball' && c.hit === null && c.t > c.T + 0.3) resolveBall(c, null);
    else if (c.phase === 'result' && c.t > 1.3) {
      if (c.ball >= BALLS || c.outs >= 2) { endCricket(G); return; }
      c.phase = 'wait'; c.t = 0; c.wait = 0.8 + Math.random() * 0.6;
    }
    drawCricket(c);
  }
  function drawCricket(c) {
    const g = c.cv.getContext('2d'), W = c.cv.width, H = c.cv.height;
    g.fillStyle = 'rgba(14,24,18,.94)'; g.fillRect(0, 0, W, H);
    // pitch in perspective: bowler at the top, batter at the bottom
    g.fillStyle = '#c9b27c'; g.beginPath(); g.moveTo(W / 2 - 40, 40); g.lineTo(W / 2 + 40, 40); g.lineTo(W / 2 + 95, H - 30); g.lineTo(W / 2 - 95, H - 30); g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(W / 2 - 80, H - 70); g.lineTo(W / 2 + 80, H - 70); g.stroke(); // batting crease
    g.fillStyle = 'rgba(159,232,112,.25)'; g.fillRect(W / 2 - 80, H - 82, 160, 24);        // sweet spot
    g.fillStyle = '#f5f0e0'; for (const dx of [-6, 0, 6]) { g.fillRect(W / 2 + dx - 1, 30, 2, 14); g.fillRect(W / 2 + dx - 2, H - 58, 3, 26); }
    // bowler
    g.fillStyle = '#2f8f4a'; g.fillRect(W / 2 - 5, 18, 10, 16); g.fillStyle = '#7a5236'; g.beginPath(); g.arc(W / 2, 14, 5, 0, 7); g.fill();
    // ball
    if (c.phase === 'ball') {
      const f = Math.min(1.25, c.t / c.T), y = 40 + (H - 70 - 40) * f, bounce = f > 0.6 ? Math.sin((f - 0.6) / 0.4 * Math.PI) * 18 : Math.sin(f / 0.6 * Math.PI) * 26;
      const rr = 3 + 6 * Math.min(1, f);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(W / 2 + (f - 0.5) * 20, y + 4, rr, rr * 0.4, 0, 0, 7); g.fill();
      g.fillStyle = '#c0392b'; g.beginPath(); g.arc(W / 2 + (f - 0.5) * 20, y - bounce, rr, 0, 7); g.fill();
    }
    // bat
    g.save(); g.translate(W / 2 + 30, H - 64);
    const swingA = c.phase === 'result' && c.hit !== null ? -1.6 * Math.min(1, c.t * 6) : 0.2;
    g.rotate(swingA); g.fillStyle = '#d9b77a'; g.fillRect(-4, -46, 9, 46); g.fillStyle = '#333'; g.fillRect(-2, -58, 5, 14); g.restore();
    // text
    g.textAlign = 'left'; g.fillStyle = '#ffd98a'; g.font = '700 22px Rajdhani, sans-serif';
    g.fillText(`${c.runs} রান · ${c.runs}/${c.outs}`, 14, 30);
    g.font = '600 14px Rajdhani, sans-serif'; g.fillStyle = '#e8e8e0';
    g.fillText(`Ball ${Math.min(BALLS, c.ball + (c.phase === 'result' ? 0 : 1))}/${BALLS} · ${c.log.join(' ')}`, 14, 52);
    g.textAlign = 'right'; g.fillText('রাস্তার ক্রিকেট · STREET CRICKET', W - 14, 24);
    const G = VG.Game, k = G && G.keyLabel ? G.keyLabel('use') : 'F';
    g.fillText(G && G.touch ? 'Tap to swing' : `[${k} / Space / click] swing · [Q] quit`, W - 14, H - 10);
    if (c.phase === 'result') { g.textAlign = 'center'; g.font = '700 34px Rajdhani, sans-serif'; g.fillStyle = c.last.indexOf('OUT') >= 0 || c.last.indexOf('BOWLED') >= 0 ? '#ff7b6b' : '#9fe870'; g.fillText(c.last, W / 2, H / 2); }
  }

  // ---------- start / stop / tick ----------
  function start(world) {
    css();
    const G = world.G;
    R = {
      gfx: world.gfx, root: new THREE.Group(), sites: [], boxes: [], delivered: {}, t: 0, visT: 0, saveT: 0, boostT: 0, frozen: null,
      sleeves: new Set(), outfitTex: {}, outfitT: 0, alive: true, race: null, raceShowT: 0, raceBoat: null, cricket: null, extra: [],
      mats: {
        body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }),
        cash: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x1d3a1d, emissiveIntensity: 0.6 }),
      },
    };
    R.root.name = 'ecoRoot';
    world.scene.add(R.root);
    st(); // load the save now (also earns the time away)
    placeSites(world.scene);
    buildCash();
    drawWallet(true);
    R.offChange = E.onChange((b, d, why) => { drawWallet(); if (d) popup(d, why); });
    R.onKey = (e) => { onKey(e); onCricketKey(e); };
    addEventListener('keydown', R.onKey, true);
    addEventListener('wheel', onWheel, { passive: true });
    addEventListener('mousedown', onCricketMouse, true);
    R.onHide = () => save();
    addEventListener('pagehide', R.onHide);
    if (I.radarExtra) I.radarExtra.push(raceRadar);
    // a feast makes you tougher for a while: half damage (chained, undone on stop if still ours)
    if (G && G.damage) {
      const base = G.damage;
      R.damage = function (victim, amount) {
        const args = Array.prototype.slice.call(arguments);
        if (R && R.boostT > 0 && victim === G.player) args[1] = amount * 0.5;
        return base.apply(this, args);
      };
      R.damageBase = base; G.damage = R.damage;
    }
    applyOutfit();
  }
  function stop() {
    if (!R) return;
    close();
    if (R.cricket) { R.cricket.cv.classList.remove('on'); R.cricket = null; }
    freeze(false);
    save();
    if (R.offChange) R.offChange();
    removeEventListener('keydown', R.onKey, true);
    removeEventListener('wheel', onWheel, { passive: true });
    removeEventListener('mousedown', onCricketMouse, true);
    removeEventListener('pagehide', R.onHide);
    if (I.radarExtra) { const i = I.radarExtra.indexOf(raceRadar); if (i >= 0) I.radarExtra.splice(i, 1); }
    const G = VG.Game;
    if (G && R.damage && G.damage === R.damage) G.damage = R.damageBase;
    for (const s of R.sites) for (const rm of s.removers) VG.safe('econ', rm);
    if (VG.Phys && VG.Phys.remove) for (const b of R.boxes) VG.safe('econ', () => VG.Phys.remove(b));
    restoreSleeves();
    R.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); if (!Object.values(R.mats).includes(m)) m.dispose(); }
    });
    for (const k in R.mats) R.mats[k].dispose();
    if (R.root.parent) R.root.parent.remove(R.root);
    const re = $('ecoRace'); if (re) re.classList.remove('on');
    R = null;
  }
  function tick(dt, real, G) {
    if (!R) return;
    R.t += dt;
    const s = st(), p = G.player;
    // income
    if (accrue(s, dt) > 0) dirty = true;
    // rented flats: the time runs while you play
    const gone = homeTick(s, dt);
    if (gone.length) { dirty = true; banner('ভাড়া শেষ · RENT IS UP', 'Pay the caretaker again to keep the flat'); for (const id of gone) homeChanged(id); }
    // a death costs some of the cash you carry
    if (p) {
      if (R.alive && !p.alive) {
        close();
        const loss = deathLoss(s.cash);
        if (loss > 0 && E.spend(loss, 'Hospital bill · হাসপাতালের বিল')) { /* popup via onChange */ }
      }
      R.alive = p.alive;
    }
    if (R.boostT > 0) R.boostT -= dt;
    // menus close on pause, death or driving off
    if (menu.id && (G.paused || !p.alive || G.driving)) close();
    // site visibility and robbery cool-down (a few times a second)
    const cam = G.camera.position, far = [180, 240, 320, 400][R.gfx] || 260;
    for (const site of R.sites) {
      site.group.visible = Math.abs(site.x - cam.x) < far && Math.abs(site.z - cam.z) < far;
      if (site.robbedT > 0) site.robbedT -= dt;
    }
    for (let i = R.extra.length - 1; i >= 0; i--) { const x = R.extra[i]; if (x.robbedT > 0) x.robbedT -= dt; else if (x !== menu.site) R.extra.splice(i, 1); }
    tickCash(dt, G);
    tickRace(dt, real, G);
    tickCricket(real, G);
    // the sleeves follow weapon swaps (new view models)
    R.outfitT -= real;
    if (R.outfitT <= 0) { R.outfitT = 1.5; if (st().outfit !== 'camo' || R.outfitApplied !== 'camo') applyOutfit(); }
    drawWallet();
    R.saveT += real;
    if (dirty && R.saveT > 3) { R.saveT = 0; save(); }
  }
  E.sites = () => (R ? R.sites : []);
  E.applyOutfit = () => applyOutfit();
  E._debug = () => R;
  // tests (fake browser): the open window's rows and a key press as the keyboard handler gets it
  E._menu = () => ({ id: menu.id, sel: menu.sel, msg: menu.msg, title: menu.el ? [menu.el.children[0].children[0].textContent, menu.el.children[0].children[1].textContent] : null, rows: menu.rows.map(r => ({ name: r.name, bn: r.bn, key: r.key || '', ok: r.ok, price: r.price })) });
  E._key = (code) => onKey({ code, repeat: false, stopPropagation() {}, preventDefault() {} });
  E._tap = (i) => { menu.sel = i; activate(i); }; // what a click or a tap on row i does
  E.startRace = (siteId) => { const s = R && R.sites.find(x => x.def.id === (siteId || 'race')); if (s) startRace(s); };
  E.startCricket = (siteId) => { const s = R && R.sites.find(x => x.def.id === (siteId || 'cricket')); if (s) startCricket(s); };
  I.hooks.push({ name: 'economy', start, stop, tick });
})(typeof window !== 'undefined' ? window : globalThis);
