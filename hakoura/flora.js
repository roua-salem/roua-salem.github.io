/* The hill's flora. months = when the plant is gathered or in flower, as published:
   A = Palestinian Wild Food Plants (Sakakini 2018), B = Palestine Museum of Natural History flora list, C = ARIJ wildflower article,
   D = Artas ethnobotany paper, E = Wikipedia's survey of Dalman, Krispil et al., x = month is our own estimate.
   kind: pick (may be gathered), look (sketch only; many are rare or protected). seed: can be brought home and cultivated. */
const FLORA = (() => {
  // id: [scientific, kind, place, first month, last month, weight, drawing, source]
  const F = {
    khubbeizeh: ['Malva sylvestris', 'pick', 'walls', 1, 4, 6, 'mallow', 'A D'],
    hindbeh: ['Cichorium pumilum', 'pick', 'walls', 2, 4, 5, 'chicory', 'A E'],
    hummeid: ['Rumex cyprius', 'pick', 'walls', 1, 4, 5, 'sorrel', 'A E'],
    khardal: ['Sinapis alba', 'pick', 'walls', 1, 5, 4, 'mustard', 'A E'],
    baqleh: ['Portulaca oleracea', 'pick', 'walls', 6, 9, 6, 'purslane', 'D E x'],

    zaatar: ['Origanum syriacum', 'pick', 'rocks', 5, 8, 5, 'zaatar', 'A B'],
    zaatarbalat: ['Micromeria fruticosa', 'pick', 'rocks', 1, 3, 4, 'savory', 'A B E'],
    sage: ['Salvia fruticosa', 'pick', 'rocks', 3, 6, 5, 'sage', 'B D E'],
    jadeh: ['Teucrium capitatum', 'pick', 'rocks', 4, 8, 4, 'jadeh', 'B D'],
    akkoub: ['Gundelia tournefortii', 'pick', 'rocks', 3, 5, 3, 'akkoub', 'A E'],
    qursanna: ['Eryngium creticum', 'pick', 'rocks', 2, 4, 4, 'eryngo', 'E x'],
    babunej: ['Matricaria aurea', 'pick', 'rocks', 2, 5, 5, 'chamomile', 'B D'],

    halayoun: ['Asparagus aphyllus', 'pick', 'woods', 2, 4, 4, 'asparagus', 'A E'],
    loof: ['Arum palaestinum', 'pick', 'woods', 3, 4, 4, 'arum', 'A B D'],
    zamatoot: ['Cyclamen persicum', 'pick', 'woods', 12, 4, 5, 'cyclamen', 'A B C'],
    lisan: ['Salvia hierosolymitana', 'pick', 'woods', 3, 5, 4, 'bigsage', 'A B D'],
    zarour: ['Crataegus aronia', 'pick', 'woods', 8, 11, 5, 'hawthorn', 'A B E'],
    sumac: ['Rhus coriaria', 'pick', 'woods', 7, 9, 5, 'sumacw', 'E x'],
    kharroub: ['Ceratonia siliqua', 'pick', 'woods', 8, 12, 4, 'carob', 'A B E'],

    jarjir: ['Nasturtium officinale', 'pick', 'spring', 12, 5, 6, 'cress', 'E x'],
    nana: ['Mentha longifolia', 'pick', 'spring', 6, 10, 6, 'mint', 'B'],
    shomar: ['Foeniculum vulgare', 'pick', 'spring', 7, 12, 5, 'fennel', 'A B E'],
    kabbar: ['Capparis spinosa', 'pick', 'spring', 4, 8, 5, 'caper', 'B E'],

    hannoun: ['Anemone coronaria', 'look', 'walls', 1, 4, 7, 'anemone', 'B C'],
    dahnoun: ['Papaver syriacum', 'look', 'walls', 3, 5, 6, 'poppy', 'B'],
    buttercup: ['Ranunculus asiaticus', 'look', 'rocks', 2, 3, 3, 'ranunculus', 'B'],
    adonis: ['Adonis microcarpa', 'look', 'walls', 2, 4, 3, 'adonis', 'B'],
    narjis: ['Narcissus tazetta', 'look', 'spring', 11, 2, 4, 'narcissus', 'B C'],
    crocus: ['Crocus hyemalis', 'look', 'rocks', 11, 2, 3, 'crocus', 'B'],
    lahlah: ['Sternbergia clusiana', 'look', 'rocks', 9, 12, 2, 'sternbergia', 'B'],
    ghaisalan: ['Drimia maritima', 'look', 'rocks', 8, 10, 4, 'squill', 'B D'],
    ghosalan: ['Asphodelus aestivus', 'look', 'rocks', 1, 4, 4, 'asphodel', 'B'],
    faqqua: ['Iris haynei', 'look', 'rocks', 3, 4, 1, 'iris', 'B'],
    nablusiris: ['Iris lortetii', 'look', 'woods', 4, 5, 1, 'irispale', 'B'],
    noonflower: ['Moraea sisyrinchium', 'look', 'walls', 3, 4, 3, 'noon', 'x'],
    tulip: ['Tulipa agenensis', 'look', 'rocks', 3, 4, 1, 'tulip', 'B C'],
    sahlab: ['Orchis anatolica', 'look', 'woods', 3, 5, 2, 'orchid', 'B'],
    turmus: ['Lupinus pilosus', 'look', 'walls', 3, 4, 4, 'lupine', 'C x'],
    qandoul: ['Calicotome villosa', 'look', 'rocks', 3, 5, 4, 'broom', 'C x'],
    khatmiyya: ['Alcea setosa', 'look', 'walls', 4, 6, 4, 'hollyhock', 'B'],
    labbad: ['Cistus creticus', 'look', 'woods', 3, 5, 4, 'cistus', 'C x'],
    uqhuwan: ['Glebionis coronaria', 'look', 'walls', 3, 5, 5, 'daisy', 'C x']
  };
  // look-alikes: the notebook asks the player to tell these apart
  const GROUPS = [['hannoun', 'dahnoun', 'buttercup', 'adonis', 'tulip'], ['zaatar', 'zaatarbalat', 'sage', 'jadeh', 'nana'], ['faqqua', 'nablusiris', 'noonflower'], ['hummeid', 'loof', 'lisan', 'khubbeizeh', 'jarjir', 'baqleh'], ['hindbeh', 'qursanna', 'akkoub', 'babunej', 'khardal'], ['narjis', 'crocus', 'lahlah', 'ghaisalan', 'ghosalan'], ['qandoul', 'uqhuwan', 'khatmiyya', 'labbad', 'turmus'], ['zarour', 'sumac', 'kharroub', 'kabbar'], ['zamatoot', 'sahlab', 'noonflower'], ['halayoun', 'shomar', 'babunej']];
  const SEED = { hindbeh: 1, sage: 1, babunej: 1, akkoub: 1, qursanna: 1 };
  const PLACES = {
    walls: { time: 0 },
    rocks: { time: 60, lvl: 1 },
    woods: { time: 75, lvl: 2 },
    spring: { time: 60, lvl: 3 }
  };
  const out = {}; for (const k in F) { const a = F[k]; out[k] = { id: k, sci: a[0], kind: a[1], place: a[2], from: a[3], to: a[4], w: a[5], art: a[6], src: a[7], seed: !!SEED[k] }; }
  // the farm year starts around 21 September and each game day is about eleven real ones
  const monthAt = (yearDay) => (8.7 + yearDay * .375) % 12; // 0 = start of January
  const inSeason = (f, yearDay) => { const m = monthAt(yearDay), a = f.from - 1, b = f.to; return a < b ? m >= a && m < b : m >= a || m < b; };
  return { all: out, PLACES, GROUPS, SEED_NEED: 3, monthAt, inSeason };
})();
if (typeof module !== 'undefined') module.exports = FLORA;
