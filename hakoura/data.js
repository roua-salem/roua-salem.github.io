/* HAKOURA data tables. Everything the economy knows about lives here. */
const DATA = (() => {
  const SEASONS = [
    { id: 'A', len: 660, heat: 0 },
    { id: 'W', len: 600, heat: 0 },
    { id: 'S', len: 720, heat: 0 },
    { id: 'Q', len: 780, heat: 1 }
  ];
  const DAYS = 8;

  // Rules only: every word the player reads is in the language file.
  // id: [category, base price, days it keeps (0 = indefinitely), icon shape, colour, colour 2]
  const I = {
    wheat: ['grain', 7, 0, 'ear', '#e0b04a', '#b98526'],
    greenwheat: ['grain', 9, 3, 'ear', '#9fb648', '#6f8a2c'],
    barley: ['grain', 5, 0, 'ear', '#d9c27a', '#a98f45'],
    lentil: ['grain', 13, 0, 'sack', '#b8703a', '#8a4e22'],
    sesame: ['grain', 16, 0, 'sack', '#ead9ae', '#c2a566'],
    fava: ['veg', 9, 4, 'pod', '#7fae4b', '#4f7d2c'],
    chard: ['veg', 6, 3, 'leaf', '#4f9a45', '#d8486b'],
    onion: ['veg', 7, 20, 'bulb', '#c98a4a', '#9a5a2a'],
    cabbage: ['veg', 17, 8, 'head', '#a9cf7c', '#6e9f4c'],
    molokhia: ['veg', 9, 2, 'leaf', '#3f8a3a', '#6fae4f'],
    tomato: ['veg', 8, 4, 'round', '#d8402e', '#4f8a3a'],
    okra: ['veg', 11, 3, 'pod', '#8cb84f', '#5c8a30'],
    faqqous: ['veg', 7, 3, 'long', '#cfe0a0', '#9dbb68'],
    eggplant: ['veg', 12, 5, 'drop', '#4b2a63', '#5c8f3e'],
    melon: ['fruit', 28, 8, 'melon', '#3f7d3a', '#a9cf7c'],
    zaatar: ['herb', 11, 6, 'sprig', '#7c9a63', '#56743f'],
    rose: ['herb', 14, 2, 'flower', '#e0608a', '#f2b33d'],
    olive: ['fruit', 6, 6, 'olives', '#6d7f35', '#3e2f45'],
    fig: ['fruit', 8, 2, 'drop', '#6a3f6b', '#7fae4b'],
    grape: ['fruit', 8, 4, 'cluster', '#b9cc62', '#8aa23c'],
    vineleaf: ['veg', 8, 4, 'leaf', '#6aa345', '#4f8a3a'],
    almond: ['fruit', 15, 0, 'nut', '#b8824a', '#8a5a2c'],
    pomegranate: ['fruit', 13, 14, 'round', '#b92f3c', '#8a1f2e'],
    sabr: ['fruit', 6, 5, 'pear', '#e08a3a', '#6fa04a'],
    khubbeizeh: ['wild', 7, 2, 'leaf', '#5a9a4a', '#b58ad0'],
    akkoub: ['wild', 22, 3, 'thistle', '#9fb58a', '#d8b43a'],
    sumac: ['wild', 13, 0, 'cluster', '#a02c3a', '#74202c'],
    sage: ['wild', 12, 0, 'sprig', '#9ab09a', '#6e8a72'],
    zarour: ['wild', 10, 6, 'cluster', '#e0a02e', '#b8741e'],
    hindbeh: ['wild', 9, 3, 'flora', '', ''],
    hummeid: ['wild', 6, 2, 'flora', '', ''],
    khardal: ['wild', 6, 2, 'flora', '', ''],
    baqleh: ['wild', 8, 2, 'flora', '', ''],
    zaatarbalat: ['herb', 9, 8, 'flora', '', ''],
    jadeh: ['herb', 10, 0, 'flora', '', ''],
    qursanna: ['wild', 10, 2, 'flora', '', ''],
    babunej: ['herb', 12, 5, 'flora', '', ''],
    halayoun: ['wild', 17, 2, 'flora', '', ''],
    loof: ['raw', 5, 3, 'flora', '', ''],
    zamatoot: ['wild', 9, 3, 'flora', '', ''],
    lisan: ['wild', 8, 3, 'flora', '', ''],
    kharroub: ['wild', 7, 0, 'flora', '', ''],
    jarjir: ['wild', 8, 2, 'flora', '', ''],
    nana: ['herb', 8, 3, 'flora', '', ''],
    shomar: ['wild', 8, 4, 'flora', '', ''],
    kabbar: ['wild', 14, 4, 'flora', '', ''],
    anise: ['herb', 14, 0, 'sack', '#b9a878', '#7d8a4a'],
    nigella: ['herb', 16, 0, 'sack', '#2e2a30', '#5a5560'],
    fenugreek: ['herb', 11, 0, 'sack', '#d3a23f', '#a97a22'],
    egg: ['animal', 6, 8, 'egg', '#f3e2c8', '#d9bd95'],
    milk: ['dairy', 10, 2, 'jug', '#fbfaf4', '#c9b79a'],
    wool: ['animal', 18, 0, 'wool', '#f2ead8', '#d8c9a8'],
    honey: ['animal', 38, 0, 'jar', '#e09a24', '#f6cf6a'],
    flour: ['grain', 10, 0, 'sack', '#f3ead6', '#c9b58a'],
    burghul: ['mouneh', 13, 0, 'sack', '#d9a55a', '#a97a34'],
    bread: ['bread', 13, 2, 'bread', '#d9a25a', '#a86e30'],
    freekeh: ['mouneh', 26, 0, 'sack', '#8a9a4a', '#5f6e2c'],
    manaqish: ['bread', 26, 2, 'flat', '#d9a25a', '#5f7a35'],
    musakhan: ['bread', 46, 2, 'flat', '#d9a25a', '#a02c3a'],
    tahini: ['mouneh', 36, 0, 'jar', '#d9bd8a', '#efe0ba'],
    dukkah: ['mouneh', 24, 0, 'jar', '#6f8a45', '#a8b56a'],
    oil: ['oil', 24, 0, 'bottle', '#a8a32c', '#d8cf5a'],
    curedolive: ['mouneh', 12, 0, 'jar', '#6d7f35', '#9cae5a'],
    makdous: ['mouneh', 30, 0, 'jar', '#4b2a63', '#a8a32c'],
    pickles: ['mouneh', 16, 0, 'jar', '#b8cc7a', '#dfe8b0'],
    driedfig: ['mouneh', 23, 0, 'string', '#8a5a3a', '#c29a62'],
    raisin: ['mouneh', 23, 0, 'sack', '#7a4a34', '#a9743e'],
    driedtomato: ['mouneh', 20, 0, 'string', '#b8362a', '#d8402e'],
    driedokra: ['mouneh', 22, 0, 'string', '#7a8a45', '#9aa85a'],
    driedmolokhia: ['mouneh', 17, 0, 'sack', '#4f6e35', '#6f8a4a'],
    labneh: ['dairy', 24, 14, 'jar', '#fbf6e6', '#c9c24a'],
    cheese: ['dairy', 36, 0, 'cheese', '#fbf6e6', '#d9cfae'],
    jameed: ['mouneh', 42, 0, 'ball', '#f3ead6', '#cbb98f'],
    zhourat: ['mouneh', 26, 0, 'tea', '#c9a24a', '#7c9a63'],
    cleanakkoub: ['mouneh', 38, 0, 'jar', '#9fb58a', '#c9d8ae'],
    loofcooked: ['bread', 22, 3, 'bowl', '#4f7a3a', '#d8c24a'],
    fatayer: ['bread', 23, 2, 'pie', '#d9a25a', '#4f8a3a'],
    mahshi: ['bread', 27, 2, 'rolls', '#5f8a3e', '#3f6a2c'],
    kaak: ['bread', 21, 8, 'ring', '#d9a250', '#a86e30'],
    hilbeh: ['bread', 28, 4, 'tray', '#e0b040', '#f3e0b8'],
    qizha: ['mouneh', 46, 0, 'jar', '#241f26', '#4a4450'],
    capers: ['mouneh', 26, 0, 'jar', '#6f8a4a', '#8fa85e'],
    carobdibs: ['mouneh', 34, 0, 'bottle', '#3a2118', '#6a4030'],
    samneh: ['dairy', 46, 0, 'jar', '#f0cf5a', '#f8e7a0'],
    dibs: ['mouneh', 42, 0, 'bottle', '#5a2e24', '#8a4a34'],
    pomdibs: ['mouneh', 42, 0, 'bottle', '#7a1f2e', '#b03a4a'],
    malban: ['mouneh', 45, 0, 'sheet', '#b8702e', '#e0a45a'],
    rosewater: ['craft', 44, 0, 'bottle', '#f0a8b8', '#fbd8e0'],
    soap: ['craft', 46, 0, 'soap', '#f0ead0', '#c9c09a'],
    rug: ['craft', 118, 0, 'rug', '#a32638', '#23305e']
  };
  const ITEMS = {};
  for (const k in I) { const a = I[k]; ITEMS[k] = { id: k, cat: a[0], price: a[1], keep: a[2], shape: a[3], c1: a[4], c2: a[5] }; }

  // Field crops. sow/grow use season letters. thirst: moisture used per day (0 = ba'al, lives on stored soil water).
  const CROPS = {
    wheat: { lvl: 1, fam: 'cereal', seed: 6, days: 8, sow: 'AW', grow: 'AWS', thirst: 1, y: 6, fert: -1, fodder: 2, art: 'cereal' },
    barley: { lvl: 1, fam: 'cereal', seed: 4, days: 6, sow: 'AW', grow: 'AWS', thirst: 0, bed: 1, y: 6, fert: -1, fodder: 4, art: 'cereal' },
    chard: { lvl: 1, fam: 'leaf', seed: 5, days: 2, sow: 'AWS', grow: 'AWS', thirst: 1, y: 4, fert: -1, art: 'leafy' },
    fava: { lvl: 1, fam: 'legume', seed: 8, days: 6, sow: 'AW', grow: 'AWS', thirst: 1, y: 5, fert: 1, flower: 1, art: 'bean' },
    onion: { lvl: 2, fam: 'bulb', seed: 7, days: 5, sow: 'AWS', grow: 'AWS', thirst: 1, y: 6, fert: -1, art: 'onion' },
    lentil: { lvl: 2, fam: 'legume', seed: 10, days: 7, sow: 'AW', grow: 'AWS', thirst: 0, bed: 2, y: 4, fert: 1, art: 'low' },
    cabbage: { lvl: 3, fam: 'leaf', seed: 16, days: 6, sow: 'AW', grow: 'AWS', thirst: 1, y: 4, fert: -2, art: 'head' },
    vetch: { lvl: 3, fam: 'legume', seed: 6, days: 5, sow: 'WS', grow: 'AWS', thirst: 0, bed: 2, y: 0, fert: 2, fodder: 12, flower: 1, art: 'low', c1: '#8a6fc0', c2: '#6f9a4a' },
    zaatar: { lvl: 3, fam: 'mint', aroma: 1, seed: 22, days: 5, sow: 'AS', grow: 'ASQ', thirst: 0, bed: 1, y: 3, fert: 0, perennial: 5, flower: 1, art: 'herb' },
    fenugreek: { lvl: 2, fam: 'legume', seed: 8, days: 6, sow: 'AW', grow: 'AWS', thirst: 0, bed: 1, y: 4, fert: 1, fodder: 2, art: 'low' },
    anise: { lvl: 3, fam: 'umbel', seed: 11, days: 8, sow: 'AW', grow: 'AWS', thirst: 0, bed: 2, y: 5, fert: -1, flower: 1, art: 'umbel' },
    mint: { lvl: 4, item: 'nana', fam: 'mint', seed: 16, days: 4, sow: 'AS', grow: 'ASQ', thirst: 2, y: 4, fert: 0, perennial: 3, aroma: 1, art: 'leafy' },
    nigella: { lvl: 5, fam: 'nigella', seed: 13, days: 7, sow: 'AW', grow: 'AWS', thirst: 1, y: 5, fert: -1, flower: 2, art: 'nigella' },
    chicory: { wild: 'hindbeh', item: 'hindbeh', fam: 'aster', seed: 4, days: 4, sow: 'AWS', grow: 'AWS', thirst: 1, y: 5, fert: -1, art: 'rosette' },
    babunej: { wild: 'babunej', fam: 'aster', seed: 5, days: 5, sow: 'WS', grow: 'WS', thirst: 0, bed: 1, y: 4, fert: 0, flower: 2, aroma: 1, art: 'daisy' },
    sagebed: { wild: 'sage', item: 'sage', fam: 'mint', seed: 10, days: 9, sow: 'AWS', grow: 'AWS', thirst: 0, bed: 1, y: 4, fert: 0, perennial: 5, flower: 1, aroma: 1, art: 'herb' },
    qursannabed: { wild: 'qursanna', item: 'qursanna', fam: 'umbel', seed: 5, days: 5, sow: 'AW', grow: 'AWS', thirst: 0, bed: 1, y: 5, fert: 0, art: 'rosette' },
    akkoubbed: { wild: 'akkoub', item: 'akkoub', fam: 'aster', seed: 26, days: 13, sow: 'AW', grow: 'WS', thirst: 1, y: 5, fert: -1, perennial: 7, art: 'thistle' },
    molokhia: { lvl: 4, fam: 'mallow', seed: 8, days: 4, sow: 'SQ', grow: 'SQ', thirst: 2, y: 6, fert: -1, art: 'leafy' },
    tomato: { lvl: 4, fam: 'nightshade', seed: 10, days: 7, sow: 'S', grow: 'SQ', thirst: 0, bed: 3, y: 8, fert: -2, art: 'fruiting' },
    faqqous: { lvl: 4, fam: 'gourd', seed: 7, days: 4, sow: 'SQ', grow: 'SQ', thirst: 1, y: 6, fert: -1, flower: 1, art: 'vine' },
    okra: { lvl: 5, fam: 'mallow', seed: 11, days: 6, sow: 'S', grow: 'SQ', thirst: 0, bed: 3, y: 6, fert: -1, flower: 1, art: 'tall' },
    eggplant: { lvl: 6, fam: 'nightshade', seed: 16, days: 6, sow: 'SQ', grow: 'SQ', thirst: 2, y: 7, fert: -2, art: 'fruiting' },
    melon: { lvl: 6, fam: 'gourd', seed: 20, days: 9, sow: 'S', grow: 'SQ', thirst: 0, bed: 3, y: 4, fert: -2, flower: 1, art: 'vine' },
    sesame: { lvl: 7, fam: 'oilseed', seed: 13, days: 8, sow: 'S', grow: 'SQ', thirst: 0, bed: 3, y: 5, fert: -1, flower: 1, art: 'tall' },
    rose: { lvl: 7, fam: 'rose', seed: 40, days: 7, sow: 'AW', grow: 'WS', thirst: 1, y: 4, fert: 0, perennial: 3, flower: 2, art: 'rose' }
  };
  // Trees fill a plot for good. mature: days until first crop. Then once a year in their season.
  const TREES = {
    olive: { lvl: 3, cost: 60, mature: 34, season: 'A', y: 16, alt: 1, art: 'olive' },
    vine: { lvl: 4, cost: 34, mature: 18, season: 'Q', y: 15, item: 'grape', second: ['S', 'vineleaf', 5], art: 'grapevine' },
    fig: { lvl: 4, cost: 38, mature: 20, season: 'Q', y: 13, art: 'fig' },
    sabr: { lvl: 2, cost: 16, mature: 12, season: 'Q', y: 11, art: 'cactus' },
    almond: { lvl: 6, cost: 46, mature: 24, season: 'Q', y: 9, flower: 'WS', art: 'almond' },
    pomegranate: { lvl: 7, cost: 52, mature: 22, season: 'A', y: 11, art: 'pom' }
  };
  for (const k in TREES) { TREES[k].id = k; TREES[k].item = TREES[k].item || k;  }
  for (const k in CROPS) { const c = CROPS[k]; c.id = k; c.item = c.item || (ITEMS[k] ? k : null);   }

  // Processing. days = days in the works; sun = only progresses on dry days
  const R = (b, inp, out, days, o) => Object.assign({ b, in: inp, out: out[0], n: out[1], days }, o || {});
  const RECIPES = [
    R('mill', { wheat: 4 }, ['flour', 4], 1),
    R('mill', { zaatar: 2, sumac: 1 }, ['dukkah', 3], 1),
    R('mill', { sesame: 4 }, ['tahini', 3], 1),
    R('taboun', { flour: 2 }, ['bread', 3], 1, { fuel: 1 }),
    R('taboun', { greenwheat: 4 }, ['freekeh', 3], 1, { fuel: 1 }),
    R('taboun', { flour: 2, zaatar: 1, oil: 1 }, ['manaqish', 4], 1, { fuel: 1 }),
    R('taboun', { flour: 2, onion: 2, sumac: 1, oil: 1 }, ['musakhan', 3], 1, { fuel: 1 }),
    R('taboun', { flour: 2, hummeid: 2, onion: 1 }, ['fatayer', 4], 1, { fuel: 1 }),
    R('taboun', { flour: 2, khubbeizeh: 3 }, ['fatayer', 4], 1, { fuel: 1 }),
    R('taboun', { flour: 2, anise: 1, oil: 1 }, ['kaak', 5], 1, { fuel: 1 }),
    R('taboun', { flour: 1, fenugreek: 2, oil: 1 }, ['hilbeh', 4], 1, { fuel: 1 }),
    R('herbs', { loof: 4 }, ['loofcooked', 3], 1, { fuel: 1 }),
    R('herbs', { akkoub: 3 }, ['cleanakkoub', 3], 1),
    R('herbs', { zamatoot: 3, burghul: 1 }, ['mahshi', 3], 1),
    R('herbs', { lisan: 3, burghul: 1 }, ['mahshi', 3], 1),
    R('herbs', { vineleaf: 3, burghul: 1 }, ['mahshi', 3], 1),
    R('herbs', { sage: 1, babunej: 2 }, ['zhourat', 3], 1),
    R('herbs', { zaatarbalat: 2, nana: 1 }, ['zhourat', 2], 1),
    R('herbs', { jadeh: 2, anise: 1 }, ['zhourat', 3], 1),
    R('mill', { nigella: 4 }, ['qizha', 2], 1),
    R('jars', { kabbar: 3 }, ['capers', 3], 2),
    R('dairy', { milk: 5, sage: 1 }, ['samneh', 2], 1),
    R('vat', { kharroub: 6 }, ['carobdibs', 2], 1, { fuel: 1 }),
    R('roof', { wheat: 4 }, ['burghul', 4], 2, { sun: 1 }),
    R('roof', { tomato: 4 }, ['driedtomato', 3], 2, { sun: 1 }),
    R('roof', { okra: 3 }, ['driedokra', 3], 2, { sun: 1 }),
    R('roof', { molokhia: 4 }, ['driedmolokhia', 4], 1, { sun: 1 }),
    R('roof', { fig: 4 }, ['driedfig', 3], 2, { sun: 1 }),
    R('roof', { grape: 4 }, ['raisin', 3], 2, { sun: 1 }),
    R('jars', { olive: 5 }, ['curedolive', 5], 3),
    R('jars', { faqqous: 4 }, ['pickles', 4], 2),
    R('jars', { eggplant: 3, oil: 1, almond: 1 }, ['makdous', 4], 3),
    R('press', { olive: 6 }, ['oil', 3], 1, { fuelOut: 1 }),
    R('dairy', { milk: 3 }, ['labneh', 2], 1),
    R('dairy', { milk: 4 }, ['cheese', 2], 2),
    R('dairy', { milk: 5 }, ['jameed', 3], 4),
    R('vat', { grape: 6 }, ['dibs', 2], 2, { fuel: 1 }),
    R('vat', { pomegranate: 4 }, ['pomdibs', 2], 2, { fuel: 1 }),
    R('vat', { rose: 4 }, ['rosewater', 2], 1, { fuel: 1 }),
    R('vat', { dibs: 1, flour: 1, almond: 1 }, ['malban', 3], 2, { fuel: 1 }),
    R('soap', { oil: 4 }, ['soap', 4], 5, { fuel: 2 }),
    R('loom', { wool: 4 }, ['rug', 1], 4)
  ];
  RECIPES.forEach((r, i) => r.i = i);

  // Workshops: two upgrades. At level 2 you commit to 'swift' or 'bounty'.
  const BUILD = {
    roof: { lvl: 2, cost: 60, stone: 4, slots: 2 },
    taboun: { lvl: 2, cost: 80, stone: 8, slots: 2 },
    mill: { lvl: 2, cost: 70, stone: 6, slots: 2 },
    herbs: { lvl: 3, cost: 70, stone: 5, slots: 2 },
    jars: { lvl: 3, cost: 90, stone: 8, slots: 2 },
    press: { lvl: 4, cost: 150, stone: 14, slots: 2 },
    dairy: { lvl: 4, cost: 130, stone: 10, slots: 2 },
    vat: { lvl: 6, cost: 190, stone: 10, slots: 1 },
    loom: { lvl: 5, cost: 120, stone: 4, slots: 1 },
    soap: { lvl: 8, cost: 260, stone: 18, slots: 1 }
  };
  // Household works. Each level has its own price.
  const WORKS = {
    cistern: { lvls: [{ v: 20 }, { v: 36, cost: 80, stone: 8, lvl: 2 }, { v: 58, cost: 300, stone: 18, lvl: 5 }, { v: 90, cost: 850, stone: 32, lvl: 9 }] },
    store: { lvls: [{ v: 45 }, { v: 75, cost: 70, stone: 4, lvl: 2 }, { v: 115, cost: 240, stone: 12, lvl: 4 }, { v: 170, cost: 620, stone: 22, lvl: 7 }, { v: 250, cost: 1400, stone: 36, lvl: 10 }] },
    tools: { lvls: [{ v: 1 }, { v: .82, cost: 130, stone: 0, lvl: 3 }, { v: .66, cost: 480, stone: 0, lvl: 6 }, { v: .54, cost: 1300, stone: 0, lvl: 10 }] },
    canal: { lvls: [{ v: 0 }, { v: 1, cost: 130, stone: 12, lvl: 4 }, { v: 2, cost: 560, stone: 26, lvl: 8 }] },
    house: { lvls: [{ v: 0 }, { v: 1, cost: 260, stone: 18, lvl: 5 }, { v: 2, cost: 1000, stone: 36, lvl: 9 }] },
    qasr: { lvls: [{ v: 0 }, { v: 1, cost: 140, stone: 20, lvl: 3 }, { v: 2, cost: 520, stone: 34, lvl: 7 }] }
  };
  const ANIMALS = {
    hen: { lvl: 1, home: 90, stone: 2, cost: 24, cap: 5, feed: .5, item: 'egg' },
    goat: { lvl: 3, home: 130, stone: 8, cost: 95, cap: 5, feed: 1, item: 'milk' },
    sheep: { lvl: 5, home: 160, stone: 10, cost: 120, cap: 5, feed: 1.5, item: 'milk' },
    bee: { lvl: 4, home: 50, stone: 2, cost: 70, cap: 5, feed: 0, item: 'honey' },
    pigeon: { lvl: 4, home: 120, stone: 12, cost: 0, cap: 1, feed: 0, item: null },
    donkey: { lvl: 3, home: 0, stone: 0, cost: 170, cap: 1, feed: 1, item: null }
  };
  // Land. traits change what each terrace is good at.
  const LANDS = {
    garden: { cols: 3, rows: 3, fert: 3 },
    lower: { cols: 4, rows: 2, fert: 3, lvl: 2, cost: 140, stone: 6, favor: 3, cap: 7 },
    olives: { cols: 4, rows: 2, fert: 2, lvl: 3, cost: 280, stone: 10, favor: 5 },
    valley: { cols: 4, rows: 2, fert: 5, lvl: 6, cost: 620, stone: 14, favor: 8 },
    high: { cols: 4, rows: 2, fert: 2, lvl: 8, cost: 900, stone: 24, favor: 12 }
  };
  // Shared works: coins, stone and food for the people who come to help. Each changes the farm for good.
  const PROJECTS = {
    spring: { lvl: 6, cost: 500, stone: 20, goods: { bread: 6, burghul: 8 } },
    baydar: { lvl: 7, cost: 800, stone: 24, goods: { cheese: 3, freekeh: 6 } },
    madafa: { lvl: 9, cost: 1300, stone: 36, goods: { rug: 2, dukkah: 9 } },
    road: { lvl: 10, cost: 1900, stone: 50, goods: { musakhan: 6, curedolive: 10 } },
    seeds: { lvl: 11, cost: 2600, stone: 30, goods: { lentil: 12, sesame: 10, soap: 8 } }
  };
  const TOWNS = {
    hill: { likes: ['dairy', 'craft', 'oil', 'bread'] },
    coast: { likes: ['mouneh', 'herb', 'animal'] },
    valley: { likes: ['grain', 'fruit', 'veg', 'wild'] }
  };
  const SKILLS = ['earth', 'mouneh', 'herd', 'souq'];
  const PEOPLE = ['#7a3e8a', '#3f6e8a', '#c9862a', '#5a6b3a', '#b23a55', '#7a6a55', '#a32638'];
  return { SEASONS, DAYS, ITEMS, CROPS, TREES, RECIPES, BUILD, WORKS, ANIMALS, LANDS, PROJECTS, TOWNS, SKILLS, PEOPLE };
})();
if (typeof module !== 'undefined') module.exports = DATA;
