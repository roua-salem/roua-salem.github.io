/* HAKOURA rules engine. No drawing, no DOM: the page and the balance tests run this same file. */
const HK = (() => {
  const D = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const FL = typeof FLORA !== 'undefined' ? FLORA : require('./flora.js');
  const { SEASONS, DAYS, ITEMS, CROPS, TREES, RECIPES, BUILD, WORKS, ANIMALS, LANDS, PROJECTS, TOWNS, SKILLS, PEOPLE } = D;
  const VERSION = 1, MAXLVL = 14, YEAR = DAYS * 4;
  let S = null;
  const ok = (o) => Object.assign({ ok: true }, o || {}), no = (msg, a) => ({ ok: false, msg, a });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rnd() { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  // ---- calendar
  const si = (d) => Math.floor(((d === undefined ? S.day : d) - 1) / DAYS) % 4;
  const season = (d) => SEASONS[si(d)];
  const dayOf = (d) => ((d === undefined ? S.day : d) - 1) % DAYS + 1;
  const year = (d) => Math.floor(((d === undefined ? S.day : d) - 1) / YEAR) + 1;
  const dayLen = () => season().len + workVal('house') * 45 + (has('donkey') ? 60 : 0) + (S.buff.pantry > 0 && si() === 1 ? S.buff.pantry * 15 : 0) + S.buff.awna + Math.min(8, S.feasts) * 15;
  const isTurn = (d) => { const n = dayOf(d); return n === 4 || (workVal('canal') >= 2 && n === 8); };
  const turnWater = () => 12 + workVal('canal') * 5 + (S.shared.spring ? 12 : 0);

  // ---- lookups
  const works = (id) => WORKS[id].lvls[S.works[id]];
  const workVal = (id) => works(id).v;
  const skill = (path, n) => (S.skills[path] || 0) >= n;
  const has = (a) => S.animals[a].n > 0;
  const storeCap = () => Math.round(workVal('store') * (skill('mouneh', 1) ? 1.3 : 1));
  const count = (id) => (S.inv[id] || []).reduce((a, b) => a + b[0], 0);
  const stored = () => { let n = 0; for (const k in S.inv) n += count(k); return n; };
  const free = () => storeCap() - stored();
  const need = (l) => Math.round(48 * Math.pow(l, 1.72));

  // ---- inventory: batches of [quantity, days left] so fresh food ages
  function add(id, q) {
    if (q <= 0) return 0;
    const n = Math.min(q, Math.max(0, free()));
    if (n > 0) { const keep = ITEMS[id].keep ? ITEMS[id].keep + workVal('qasr') : 9999; const a = S.inv[id] = S.inv[id] || []; const same = a.find((b) => b[1] === keep); if (same) same[0] += n; else a.push([n, keep]); a.sort((x, y) => x[1] - y[1]); }
    S.seen[id] = 1;
    return n;
  }
  function take(id, q) {
    if (count(id) < q) return false;
    const a = S.inv[id]; while (q > 0) { const b = a[0], t = Math.min(q, b[0]); b[0] -= t; q -= t; if (!b[0]) a.shift(); }
    if (!a.length) delete S.inv[id];
    return true;
  }
  function earn(n, cat) { S.coins += n; const l = ledger(); l.in[cat] = (l.in[cat] || 0) + n; S.stats.earned += n; }
  function pay(n, cat) { S.coins -= n; const l = ledger(); l.out[cat] = (l.out[cat] || 0) + n; }
  function ledger() { const y = year(); return S.ledger[y] = S.ledger[y] || { in: {}, out: {} }; }

  function xp(n) {
    S.xp += Math.round(n); let up = [];
    while (S.lvl < MAXLVL && S.xp >= need(S.lvl)) { S.xp -= need(S.lvl); S.lvl++; up.push(S.lvl); if ([2, 3, 5, 6, 8, 9, 11, 12, 14].includes(S.lvl)) S.points++; }
    if (up.length) { S.levelUps = (S.levelUps || []).concat(up); }
  }
  // time: actions cost minutes. The day only moves when you act.
  const fieldMul = (pid) => workVal('tools') * (pid && landOf(pid) === 'garden' ? .8 : 1);
  const r5 = (v) => Math.max(5, Math.round(v / 5) * 5);
  function minutes(act, pid) {
    switch (act) {
      case 'sow': return r5(55 * fieldMul(pid) * (skill('earth', 2) ? .5 : 1));
      case 'harvest': return r5(50 * fieldMul(pid));
      case 'water': return r5([25, 16, 10][workVal('canal')] * (pid && landOf(pid) === 'garden' ? .8 : 1));
      case 'manure': return r5(30 * fieldMul(pid));
      case 'clear': return r5(80 * fieldMul(pid));
      case 'uproot': return r5(30 * fieldMul(pid));
      case 'prune': return r5(50 * fieldMul(pid));
      case 'forage': return 25;
      case 'pick': return 15;
      case 'seed': return 15;
      case 'sketch': return 5;
      case 'collect': return 30;
      case 'load': return skill('mouneh', 2) ? 10 : 35;
      case 'graze': return skill('herd', 1) ? 45 : 90;
      case 'trip': return (has('donkey') ? 180 : 300) - (S.shared.road ? 60 : 0);
      case 'order': return 10;
    } return 0;
  }
  function spend(act, pid) { const m = minutes(act, pid); if (S.time < m) return false; S.time -= m; return true; }
  const TIRED = 'tired';

  // ---- plots
  const landOf = (pid) => pid.split('-')[0];
  const landPlots = (l) => { const a = []; for (let i = 0; i < LANDS[l].cols * LANDS[l].rows; i++) a.push(l + '-' + i); return a; };
  const plots = () => Object.keys(S.plots);
  const capOf = (pid) => LANDS[landOf(pid)].cap || 5;
  function blank(l, stony) { return { st: stony ? 'stony' : 'bare', fert: LANDS[l].fert, moist: si() === 1 ? 4 : si() === 3 ? 1 : 2, fam: null }; }
  const crop = (p) => p.crop && CROPS[p.crop];
  const tree = (p) => p.tree && TREES[p.tree];
  const canGrow = (c) => c.grow.includes(season().id);
  const mastery = (id) => { const n = S.mastery[id] || 0; return n >= 60 ? 3 : n >= 28 ? 2 : n >= 10 ? 1 : 0; };
  const seedCost = (id) => S.shared.seeds ? 0 : Math.round((CROPS[id] || {}).seed * [1, .6, .3, 0][mastery(id)]);
  function bloom() {
    let f = { A: 1, W: 2, S: 6, Q: 2 }[season().id] * (.35 + .65 * (S.places.rocks + S.places.woods + S.places.spring) / 300);
    for (const k of plots()) { const p = S.plots[k], c = crop(p), t = tree(p); if (c && c.flower && p.g >= c.days * .5) f += c.flower; if (t && t.flower && p.g >= t.mature && ((si() === 1 && dayOf() > 4) || (si() === 2 && dayOf() < 5))) f += 2; }
    return f;
  }
  const companion = (pid) => { const l = landOf(pid); return landPlots(l).some((k) => { const c = S.plots[k] && crop(S.plots[k]); return k !== pid && c && c.aroma && S.plots[k].g >= 2; }); };
  function yieldOf(pid) {
    const p = S.plots[pid], c = crop(p); if (!c || !c.item) return 0;
    let y = c.y * (.6 + .14 * p.f0);
    y *= p.rot === 2 ? (skill('earth', 3) ? 1.2 : 1.1) : p.rot === 0 ? .7 : 1;
    if (!c.thirst) y *= (p.weak ? .5 : 1) * (skill('earth', 1) ? 1.15 : 1);
    if (c.flower && has('bee')) y *= 1.12;
    if (landOf(pid) === 'garden' && S.animals.hen.n >= 3) y *= 1.05;
    y *= (1 + mastery(p.crop) * .05) * (S.shared.seeds ? 1.1 : 1) * (S.shared.baydar && c.fam === 'cereal' ? 1.25 : 1);
    if (!c.aroma && companion(pid)) y *= 1.08;
    y *= Math.max(.5, 1 - Math.max(0, (p.dry || 0) - 1) * .12);
    y *= Math.max(.35, 1 - (p.off || 0) * .1) * Math.max(.55, 1 - (p.hurt || 0) * .07);
    if (p.over > 4) y *= Math.max(.5, 1 - (p.over - 4) * .12);
    return Math.max(1, Math.round(y));
  }
  function forecast(pid, id) { // what sowing `id` here would give
    const p = S.plots[pid], c = CROPS[id]; const q = Object.assign({}, p, { crop: id, g: 0, f0: p.fert, rot: rotOf(p, c), weak: !c.thirst && p.moist < c.bed, dry: 0, over: 0 });
    const keep = S.plots[pid]; S.plots[pid] = q; const y = yieldOf(pid); S.plots[pid] = keep;
    return { y, weak: q.weak, rot: q.rot };
  }
  const rotOf = (p, c) => !p.fam ? 1 : p.fam === c.fam ? 0 : 2;
  const known = (id) => { const c = CROPS[id]; return c.wild ? (S.seeds[c.wild] || 0) >= FL.SEED_NEED : S.lvl >= c.lvl; };
  const sowable = (id) => { const c = CROPS[id]; return known(id) && c.sow.includes(season().id); };
  function ripe(pid) {
    const p = S.plots[pid], c = crop(p), t = tree(p);
    if (c) return p.g >= c.days;
    if (t) return treeReady(p) !== null;
    return false;
  }
  function treeReady(p) { const t = tree(p), s = season().id; if (p.g < t.mature) return null; if (t.season === s && p.last !== S.day - dayOf()) return 'main'; if (t.second && t.second[0] === s && p.last2 !== S.day - dayOf()) return 'second'; return null; }
  function treeYield(pid) {
    const p = S.plots[pid], t = tree(p); let y = t.y;
    if (t.alt) y *= p.off ? .65 : 1.15;
    y *= p.pruned ? 1.25 : 1; if (landOf(pid) === 'olives') y *= 1.2; if (skill('earth', 4)) y *= 1.25;
    if (landOf(pid) === 'high' && t.season !== 'x') y += 2;
    y *= .85 + .05 * p.fert; if (t.flower && has('bee')) y *= 1.15; if (p.old) y *= p.woke ? 1.1 : .8;
    return Math.round(y);
  }

  // ---- what the farm teaches. Facts about a crop are hidden until the player has seen them happen.
  const FACTS = ['season', 'water', 'soil', 'family'];
  const knows = (id, f) => !!(S.know[id] && S.know[id][f]);
  function know(id, f) { const k = S.know[id] = S.know[id] || {}; if (k[f]) return false; k[f] = 1; (S.newFacts = S.newFacts || []).push([id, f]); return true; }
  function lesson(id) { if (S.lessons[id]) return false; S.lessons[id] = S.day; S.newLesson = id; xp(18); return true; }
  function teach(id, p, fb, y, green) {
    const c = CROPS[id]; if (!p.off && !green) know(id, 'season'); if (!p.dry || c.thirst === 0) know(id, 'water'); if (c.fert) know(id, 'soil'); if ((S.mastery[id] || 0) >= 2 || p.rot === 0) know(id, 'family');
    if (c.item) { S.log.push({ c: id, y, rot: p.rot, weak: p.weak ? 1 : 0, fb, fa: p.fert, prev: p.prev, off: p.off || 0, d: S.day }); if (S.log.length > 90) S.log.shift(); } else S.log.push({ c: id, y: 0, rot: p.rot, fb, fa: p.fert, d: S.day });
  }
  // a plant in trouble shows signs. The cause is always something real about that bed.
  function ail(pid, p, c) {
    if (p.st !== 'crop' || p.g >= c.days || (p.g < 1 && !p.dry && !p.off)) { if (p.ail) p.ail = null; return; }
    const was = p.ail; let a = null;
    if (!canGrow(c) && !c.perennial && p.off) a = 'season'; else if ((p.wet || 0) >= 2) a = 'rot'; else if (c.thirst && p.moist < 1 && p.dry) a = 'thirst';
    else if (was === 'aphid' && !p.cured) a = 'aphid'; else if (!p.cured && !c.aroma && !companion(pid) && S.animals.hen.n < 3 && S.day > 6 && ['leaf', 'legume', 'mallow', 'nightshade', 'gourd'].includes(c.fam) && rnd() < [.02, .01, .05, .05][si()]) a = 'aphid';
    else if (p.rot === 0 && !p.told) a = 'tired'; else if (p.f0 <= 1 && c.fert < 0 && !p.told) a = 'hungry';
    if (a === 'aphid' || a === 'rot') p.hurt = (p.hurt || 0) + 1; if (a !== was) p.tried = []; p.ail = a;
  }
  const CURE = { season: 'wait', rot: 'air', thirst: 'water', aphid: 'ash', tired: 'rotate', hungry: 'manure' };
  const REMEDIES = ['water', 'manure', 'ash', 'air', 'rotate', 'wait'];
  const A = {};
  A.treat = (pid, what) => {
    const p = S.plots[pid], a = p && p.ail; if (!a) return no('nothing'); if (p.tried.includes(what)) return no('triedIt'); const right = CURE[a] === what;
    if (what === 'water') { const r = A.water(pid); if (!r.ok && !(r.msg === 'soaked')) return r; if (!r.ok && !right) { p.wet = (p.wet || 0) + 1; } }
    else if (what === 'manure') { const r = A.manure(pid); if (!r.ok) return r; }
    else if (what === 'ash') { if (S.fuel < 1) return no('noFuel'); if (S.time < 20) return no(TIRED); S.time -= 20; S.fuel--; }
    else if (what === 'air') { if (S.time < 30) return no(TIRED); S.time -= 30; }
    if (!right) { p.tried.push(what); return ok({ right: false, a, what }); }
    if (a === 'rot') p.wet = 0; if (a === 'aphid') { p.cured = true; p.hurt = Math.max(0, p.hurt - 1); } if (a === 'tired' || a === 'hungry') p.told = true;
    if (a === 'season') { know(p.crop, 'season'); } if (a === 'thirst' || a === 'rot') know(p.crop, 'water'); if (a === 'tired') know(p.crop, 'family'); if (a === 'hungry') know(p.crop, 'soil');
    p.ail = a === 'season' ? 'season' : null; const first = lesson(a); S.stats.cured++; xp(6); if (a === 'season') p.seen = true; return ok({ right: true, a, first });
  };
  A.ask = (id) => { // a neighbour answers with a sign to look for, never with the answer
    if (S.asked === S.day) return no('asked'); const f = ['season', 'water', 'soil'].filter((x) => !knows(id, x)); if (!f.length) return no('learned'); if (S.time < 10) return no(TIRED); S.time -= 10; S.asked = S.day; const x = f[Math.floor(rnd() * f.length)]; (S.hints[id] = S.hints[id] || {})[x] = 1; return ok({ fact: x, who: Math.floor(rnd() * PEOPLE.length) });
  };
  A.clear = (pid) => {
    const p = S.plots[pid]; if (p.st !== 'stony') return no('noClear');
    if (!spend('clear', pid)) return no(TIRED); p.st = 'bare'; const s = ri(2, 4); S.stone += s; S.stats.cleared++; xp(4); return ok({ stone: s });
  };
  A.sow = (pid, id) => {
    const p = S.plots[pid], c = CROPS[id]; if (p.st !== 'bare') return no('bedTaken');
    if (!known(id)) return no(c.wild ? 'needSeed' : 'lvl', { n: c.lvl }); 
    const cost = seedCost(id); if (S.coins < cost) return no('seedCoins');
    if (!spend('sow', pid)) return no(TIRED);
    pay(cost, 'seed'); S.stats.sown++;
    Object.assign(p, { st: 'crop', crop: id, g: 0, f0: p.fert, rot: rotOf(p, c), weak: !c.thirst && p.moist < c.bed, dry: 0, over: 0, off: 0, wet: 0, hurt: 0, ail: null, tried: [], prev: p.last_c || null });
    if (id === 'chard' && S.stats.sown <= 3) p.g = 1; // the neighbour's seedlings: ready tomorrow
    delete p.weed; p.fam = c.fam; if (c.bed === 3 && !p.weak) S.stats.baal++; return ok({ weak: p.weak });
  };
  A.plant = (pid, id) => {
    const p = S.plots[pid], t = TREES[id]; if (p.st !== 'bare') return no('bedTaken');
    if (S.lvl < t.lvl) return no('lvl', { n: t.lvl }); if (S.coins < t.cost) return no('coins');
    if (si() === 3) return no('hotSapling');
    if (!spend('sow', pid)) return no(TIRED); pay(t.cost, 'seed'); S.stats.trees++;
    Object.assign(p, { st: 'tree', tree: id, g: 0, off: false, fam: 'tree' }); delete p.weed; xp(8); return ok();
  };
  A.water = (pid) => {
    const p = S.plots[pid]; if (p.st === 'stony') return no('clearFirst'); if (p.st === 'tree') return no('treesDrink');
    if (p.moist >= capOf(pid)) return no('soaked'); const freeW = landOf(pid) === 'valley';
    if (!freeW && S.water < 1) return no('dryWell'); if (!spend('water', pid)) return no(TIRED);
    if (!freeW) S.water--; if (p.st === 'crop' && p.moist >= 3) p.wet = (p.wet || 0) + 1; p.moist = Math.min(capOf(pid), p.moist + 3); return ok();
  };
  A.manure = (pid) => {
    const p = S.plots[pid]; if (p.st === 'stony') return no('clearFirst'); if (S.manure < 1) return no('noManure');
    if (p.fert >= 6) return no('rich'); if (!spend('manure', pid)) return no(TIRED);
    S.manure--; p.fert = Math.min(6, p.fert + 2); if (p.st === 'crop' && p.g < CROPS[p.crop].days * .5) p.f0 = Math.min(6, p.f0 + 2); return ok();
  };
  A.harvest = (pid, green) => {
    const p = S.plots[pid];
    if (p.st === 'crop') {
      const c = crop(p), fb = p.fert, isGreen = green && p.crop === 'wheat' && p.g >= 5 && p.g < c.days; if (!isGreen && p.g < c.days) return no('unripe');
      const item = isGreen ? 'greenwheat' : c.item, y = c.item ? yieldOf(pid) : 0;
      if (item && free() < y) return no('fullN', { n: y });
      if (!spend('harvest', pid)) return no(TIRED);
      if (item) add(item, y); const fd = isGreen ? 1 : (c.fodder || 0) + (S.shared.baydar && c.fam === 'cereal' ? 2 : 0); S.fodder += fd;
      const before = mastery(p.crop); S.mastery[p.crop] = (S.mastery[p.crop] || 0) + 1; S.stats.harvests++; S.made[item || p.crop] = (S.made[item || p.crop] || 0) + (y || fd);
      if (!S.first[p.crop]) { S.first[p.crop] = 1; xp(10); } xp(4 + y * (item ? ITEMS[item].price : 0) * .09);
      p.fert = clamp(p.fert + c.fert, 0, 6); const id = p.crop; p.last_c = id; teach(id, p, fb, y, isGreen);
      if (c.perennial && canGrow(c)) { p.g = c.days - c.perennial; p.f0 = Math.max(2, p.fert); p.over = 0; p.dry = 0; p.cuts = (p.cuts || 0) + 1; }
      else if (c.perennial) { p.g = c.days - c.perennial; } else { p.st = 'bare'; delete p.crop; p.cuts = 0; p.ail = null; p.cured = false; p.told = false; p.seen = false; }
      season0().harvest += y; return ok({ item, n: y, fodder: fd, star: mastery(id) > before ? mastery(id) : 0, id });
    }
    if (p.st === 'tree') {
      const kind = treeReady(p), t = tree(p); if (!kind) return no(p.g < t.mature ? 'young' : 'fruitsIn', { n: t.mature - p.g, s: t.season });
      const item = kind === 'main' ? t.item : t.second[1], y = kind === 'main' ? treeYield(pid) : t.second[2];
      if (free() < y) return no('fullN', { n: y }); if (!spend('harvest', pid)) return no(TIRED);
      add(item, y); S.stats.harvests++; S.made[item] = (S.made[item] || 0) + y; xp(5 + y * ITEMS[item].price * .09); season0().harvest += y;
      if (kind === 'main') { p.last = S.day - dayOf(); p.pruned = false; p.off = !p.off; } else p.last2 = S.day - dayOf();
      return ok({ item, n: y });
    }
    return no('noHarvest');
  };
  A.uproot = (pid) => { const p = S.plots[pid]; if (p.st !== 'crop' && p.st !== 'tree') return no('noPlant'); if (p.old) return no('oldTree'); if (!spend('uproot', pid)) return no(TIRED); p.st = 'bare'; delete p.crop; delete p.tree; p.g = 0; p.ail = null; p.cured = false; p.told = false; p.seen = false; return ok(); };
  A.prune = (pid) => {
    const p = S.plots[pid]; if (p.st !== 'tree') return no('onlyTrees'); if (p.tree === 'sabr') return no('noPrune'); if (p.pruned) return no('pruned');
    if (si() !== 1 && si() !== 2 && !(p.old && !p.woke)) return no('pruneWhen'); if (!spend('prune', pid)) return no(TIRED);
    p.pruned = true; if (p.old) p.woke = true; const f = p.g >= TREES[p.tree].mature ? 3 : 1; S.fuel += f; S.stats.pruned++; xp(6); return ok({ fuel: f });
  };
  // ---- the wild: field edges beside the farm, and one longer walk a day
  const yd = (d) => ((d === undefined ? S.day : d) - 1) % YEAR;
  const inSeason = (id, d) => FL.inSeason(FL.all[id], yd(d));
  const floraAt = (pl, d) => Object.values(FL.all).filter((f) => f.place === pl && FL.inSeason(f, yd(d)));
  const recorded = () => Object.keys(S.flora).length;
  function record(id) { if (S.flora[id]) return false; S.flora[id] = S.day; xp(FL.all[id].w <= 2 ? 26 : 12); season0().species++; return true; }
  // a new plant has to be told apart from its look-alikes before it goes in the notebook
  function options(id) { const same = FL.GROUPS.find((g) => g.includes(id)) || []; const pool = same.filter((x) => x !== id), rest = Object.keys(FL.all).filter((x) => x !== id && !pool.includes(x) && FL.all[x].kind === FL.all[id].kind); const out = [id]; while (out.length < 3) { const from = pool.length ? pool : rest; out.push(from.splice(Math.floor(rnd() * from.length), 1)[0]); } return out.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
  A.identify = (q, guess) => { if (!q || !q.opts) return no('nothing'); const id = q.id || q.item; if (guess !== id) { S.time = Math.max(0, S.time - 5); q.opts = q.opts.filter((x) => x !== guess); q.miss = 1; return ok({ right: false }); } const sharp = !q.miss; q.opts = null; const first = record(id); if (sharp) { S.stats.sharp++; xp(6); } return ok({ right: true, first, sharp, id }); };
  const wpick = (list) => { let t = rnd() * list.reduce((a, f) => a + f.w, 0); for (const f of list) { t -= f.w; if (t < 0) return f; } return list[list.length - 1]; };
  A.forage = (i) => { // roadside greens on the farm itself
    const f = S.wild[i]; if (!f || f.done) return no('picked'); if (f.opts) return no('unknown'); const F = FL.all[f.item];
    if (F.kind === 'look') { if (!spend('sketch')) return no(TIRED); f.done = true; return ok({ sketch: f.item, first: record(f.item) }); }
    if (free() < f.n) return no('full'); if (!spend('forage')) return no(TIRED);
    f.done = true; const first = record(f.item); add(f.item, f.n); S.places.walls = Math.max(0, S.places.walls - 7); S.stats.foraged++; S.made[f.item] = (S.made[f.item] || 0) + f.n; xp(3 + f.n * ITEMS[f.item].price * .06); return ok({ item: f.item, n: f.n, first });
  };
  A.glean = (pid) => { const p = S.plots[pid]; if (!p.weed) return no('noWeed'); if (free() < 3) return no('full'); if (!spend('forage')) return no(TIRED); const id = p.weed; delete p.weed; p.idle = 0; const first = record(id); const n = ri(2, 3); add(id, n); S.stats.foraged++; S.made[id] = (S.made[id] || 0) + n; return ok({ item: id, n, first }); };
  const basket = () => 3 + (recorded() >= 20 ? 1 : 0); const walkTime = (pl) => FL.PLACES[pl].time - (recorded() >= 10 ? 15 : 0);
  A.walk = (pl) => {
    const P = FL.PLACES[pl]; if (S.lvl < P.lvl) return no('lvl', { n: P.lvl }); if (S.walked) return no('walked'); if (weather() === 'heavy') return no('rain');
    const t = walkTime(pl); if (S.time < t) return no(TIRED); S.time -= t; S.walked = true; S.stats.walks++;
    const list = floraAt(pl), h = S.places[pl] / 100, n = Math.max(2, Math.round((3 + rnd() * 2.4) * (.45 + .55 * h) + (list.length > 4 ? 1 : 0))); const got = {}, pat = [];
    for (let i = 0; i < n && list.length; i++) { let f = wpick(list); if (got[f.id]) f = wpick(list); if (got[f.id] >= 2) continue; got[f.id] = (got[f.id] || 0) + 1; pat.push({ id: f.id, n: Math.max(1, Math.round((1 + rnd() * 1.3) * (.5 + .5 * h))), x: (i + .5) / n, y: rnd(), done: null }); }
    pat.forEach((q) => { if (!S.flora[q.id]) q.opts = options(q.id); });
    S.walk = { place: pl, picks: basket(), pat }; xp(4); return ok({ found: pat.length });
  };
  A.walkDo = (i, what) => {
    const w = S.walk, q = w && w.pat[i]; if (!q || q.done) return no('nothing'); if (q.opts) return no('unknown'); const f = FL.all[q.id];
    if (what === 'sketch') { if (!spend('sketch')) return no(TIRED); q.done = 'sketch'; const first = record(q.id); if (q.id === 'ghaisalan') S.omen = S.day + 8; return ok({ first, omen: q.id === 'ghaisalan' }); }
    if (f.kind !== 'pick') return no('stays'); if (w.picks < 1) return no('basket');
    if (what === 'seed') { if (!f.seed) return no('noSettle'); if (!spend('seed')) return no(TIRED); w.picks--; q.done = 'seed'; record(q.id); S.places[w.place] = Math.max(0, S.places[w.place] - 2); S.seeds[q.id] = (S.seeds[q.id] || 0) + 1; return ok({ seeds: S.seeds[q.id], ready: S.seeds[q.id] === FL.SEED_NEED }); }
    if (free() < q.n) return no('full'); if (!spend('pick')) return no(TIRED); w.picks--; q.done = 'pick'; const first = record(q.id); add(q.id, q.n); S.places[w.place] = Math.max(0, S.places[w.place] - (f.w <= 3 ? 11 : 7)); S.stats.foraged++; S.made[q.id] = (S.made[q.id] || 0) + q.n; xp(3 + q.n * ITEMS[q.id].price * .07); return ok({ item: q.id, n: q.n, first });
  };
  A.walkEnd = () => { S.walk = null; return ok(); };
  const NOTEBOOK = [[10, { coins: 60 }], [20, { coins: 120, favor: 4 }], [30, { coins: 220, favor: 6 }], [Object.keys(FL.all).length, { coins: 800, favor: 12 }]];
  A.notebook = () => { const m = NOTEBOOK[S.nbk]; if (!m || recorded() < m[0]) return no('notYet'); S.nbk++; earn(m[1].coins, 'goals'); if (m[1].favor) S.favor += m[1].favor; xp(40); return ok({ coins: m[1].coins, i: S.nbk - 1 }); };

  // ---- animals
  A.buyHome = (id) => {
    const a = ANIMALS[id], s = S.animals[id]; if (S.lvl < a.lvl) return no('lvl', { n: a.lvl }); if (s.home) return no('built');
    if (S.coins < a.home) return no('coins'); if (S.stone < a.stone) return no('stone');
    pay(a.home, 'building'); S.stone -= a.stone; s.home = true; if (id === 'pigeon') s.n = 1; xp(14); return ok();
  };
  A.buyAnimal = (id) => {
    const a = ANIMALS[id], s = S.animals[id]; if (S.lvl < a.lvl) return no('lvl', { n: a.lvl }); if (a.homeName && !s.home) return no('homeFirst', { id });
    if (s.n >= a.cap) return no('noRoom'); if (S.coins < a.cost) return no('coins'); pay(a.cost, 'animals'); s.n++; xp(6); if (id === 'donkey') S.time += 60; return ok();
  };
  A.sellAnimal = (id) => { const a = ANIMALS[id], s = S.animals[id]; if (s.n < 1 || id === 'pigeon') return no('noSell'); if (id === 'donkey') { if (S.time < 60) return no('donkeyTired'); S.time -= 60; } s.n--; earn(Math.round(a.cost * .6), 'animals'); return ok({ coins: Math.round(a.cost * .6) }); };
  A.collect = (id) => {
    const s = S.animals[id]; const w = id === 'sheep' ? s.wool || 0 : 0; if (!s.ready && !w) return no('noCollect');
    const n = Math.min(s.ready || 0, free()); const n2 = Math.min(w, free() - n); if (n + n2 < 1) return no('full'); if (!spend('collect')) return no(TIRED);
    const it = ANIMALS[id].item; if (n) { add(it, n); s.ready -= n; S.made[it] = (S.made[it] || 0) + n; } if (n2) { add('wool', n2); s.wool -= n2; S.made.wool = (S.made.wool || 0) + n2; }
    xp((n * ITEMS[it].price + n2 * 18) * .07); return ok({ item: n ? it : 'wool', n: n || n2, wool: n ? n2 : 0 });
  };
  A.graze = () => {
    if (S.grazed) return no('grazed'); if (!has('goat') && !has('sheep')) return no('noHerd');
    if (weather() === 'heavy') return no('rain'); if (si() === 3) return no('bare'); if (!spend('graze')) return no(TIRED);
    S.grazed = true; if (skill('herd', 1)) S.manure += 1; return ok();
  };
  const feedNeed = () => { let n = 0; for (const k in ANIMALS) { if (S.grazed && (k === 'goat' || k === 'sheep')) continue; n += ANIMALS[k].feed * S.animals[k].n; } return Math.ceil(n * (skill('herd', 2) ? .67 : 1) * 2) / 2; };

  // ---- workshops
  const quick = (b) => RECIPES.filter((r) => r.b === b).every((r) => r.days === 1); // nothing left to speed up: swift adds a slot
  const slots = (b) => S.build[b] ? BUILD[b].slots + (S.build[b].lvl >= 3 ? 1 : 0) + (S.build[b].spec === 'swift' && quick(b) ? 1 : 0) + (skill('mouneh', 4) ? 1 : 0) : 0;
  const upCost = (b) => { const l = S.build[b].lvl, B = BUILD[b]; return l >= 3 ? null : { coins: Math.round(B.cost * (l === 1 ? 1.8 : 4.2)), stone: Math.round(B.stone * (l === 1 ? .9 : 1.8)), lvl: B.lvl + (l === 1 ? 1 : 3) }; };
  const jobDays = (r) => Math.max(1, r.days - (S.build[r.b] && S.build[r.b].spec === 'swift' ? (r.days >= 4 ? 2 : 1) : 0));
  const jobOut = (r) => r.n + (S.build[r.b] && S.build[r.b].spec === 'bounty' ? Math.max(1, Math.round(r.n * .25)) : 0);
  A.build = (b) => { const B = BUILD[b]; if (S.build[b]) return no('built'); if (S.lvl < B.lvl) return no('lvl', { n: B.lvl }); if (S.coins < B.cost) return no('coins'); if (S.stone < B.stone) return no('stone'); pay(B.cost, 'building'); S.stone -= B.stone; S.build[b] = { lvl: 1, spec: null, jobs: [] }; xp(18); return ok(); };
  A.upgrade = (b, spec) => {
    const u = S.build[b] && upCost(b); if (!u) return no('maxed'); if (S.lvl < u.lvl) return no('lvl', { n: u.lvl }); if (S.coins < u.coins) return no('coins'); if (S.stone < u.stone) return no('stone');
    const x = S.build[b]; if (x.lvl === 1 && !['swift', 'bounty'].includes(spec)) return no('chooseSpec'); pay(u.coins, 'building'); S.stone -= u.stone; x.lvl++; if (x.lvl === 2) x.spec = spec; xp(22); return ok();
  };
  A.work = (id) => {
    const w = WORKS[id], n = w.lvls[S.works[id] + 1]; if (!n) return no('maxed'); if (S.lvl < n.lvl) return no('lvl', { n: n.lvl }); if (S.coins < n.cost) return no('coins'); if (S.stone < n.stone) return no('stone');
    pay(n.cost, 'building'); S.stone -= n.stone; S.works[id]++; if (id === 'house') S.time += 45;  xp(20); return ok();
  };
  A.load = (i) => {
    const r = RECIPES[i], B = S.build[r.b]; if (!B) return no('unbuilt'); if (B.jobs.length >= slots(r.b)) return no('busy');
    for (const k in r.in) if (count(k) < r.in[k]) return no('need', { id: k, n: r.in[k] - count(k) }); if (r.fuel && S.fuel < r.fuel) return no('noFuel');
    if (!spend('load')) return no(TIRED); for (const k in r.in) take(k, r.in[k]); if (r.fuel) S.fuel -= r.fuel;
    B.jobs.push({ r: i, left: jobDays(r), n: jobOut(r) }); return ok();
  };
  A.take = (b, j) => {
    const B = S.build[b], q = B.jobs[j]; if (!q || q.left > 0) return no('unready'); const r = RECIPES[q.r]; if (free() < q.n) return no('full');
    add(r.out, q.n); B.jobs.splice(j, 1); if (r.fuelOut) S.fuel += r.fuelOut; S.made[r.out] = (S.made[r.out] || 0) + q.n; S.stats.crafted++; season0().craft += q.n;
    if (!S.first[r.out]) { S.first[r.out] = 1; xp(12); } xp(3 + q.n * ITEMS[r.out].price * .08); return ok({ item: r.out, n: q.n });
  };

  // ---- market
  const FRESH = { chard: 'AWS', onion: 'AWS', cabbage: 'WS', fava: 'WS', tomato: 'Q', okra: 'Q', faqqous: 'SQ', molokhia: 'SQ', eggplant: 'Q', melon: 'Q', fig: 'Q', grape: 'Q', pomegranate: 'A', olive: 'A', sabr: 'Q', vineleaf: 'S', rose: 'S' };
  function seasonMul(id) {
    const c = ITEMS[id].cat, s = season().id; if (FRESH[id]) return FRESH[id].includes(s) ? .95 : 1.35;
    if (c === 'mouneh') return { A: 1, W: 1.3, S: 1.1, Q: .85 }[s]; if (c === 'dairy') return { A: 1.15, W: 1, S: .88, Q: 1.1 }[s];
    if (c === 'grain') return { A: 1.1, W: 1.15, S: 1, Q: .85 }[s]; if (c === 'oil') return { A: .88, W: 1, S: 1.08, Q: 1.15 }[s];
    if (id === 'rug' || id === 'wool') return { A: 1.1, W: 1.3, S: .85, Q: .8 }[s]; if (c === 'bread') return s === 'W' ? 1.12 : 1; return 1;
  }
  const crafted = (id) => ['mouneh', 'dairy', 'oil', 'craft', 'bread'].includes(ITEMS[id].cat);
  const pkey = (id, t) => (t ? t + ':' : '') + id;
  function price(id, t, extra) {
    let v = ITEMS[id].price * seasonMul(id) * (1 - (extra === undefined ? pressure(id, t) : extra)); if (skill('mouneh', 3) && crafted(id) && id !== 'milk') v *= 1.1;
    if (S.buff.demand && S.buff.demand.cat === ITEMS[id].cat && !t) v *= 1.4;
    v *= t ? (TOWNS[t].likes.includes(ITEMS[id].cat) ? 1.32 : 1) : 1; return Math.max(1, Math.round(v));
  }
  const pressure = (id, t) => Math.min(.72, (S.press[pkey(id, t)] || 0) + (S.press[pkey('#' + ITEMS[id].cat, t)] || 0));
  const stepOf = (id, t) => (.012 + ITEMS[id].price * .0027) * (t ? .85 : 1) * (skill('souq', 2) ? .67 : 1);
  function quote(id, n, t) { let sum = 0, pr = pressure(id, t); const st = stepOf(id, t); for (let i = 0; i < n; i++) { sum += price(id, t, Math.min(.72, pr)); pr += st * 1.25; } return sum; }
  function sellTo(id, n, t) {
    const v = quote(id, n, t); take(id, n); const k = pkey(id, t), c = pkey('#' + ITEMS[id].cat, t); S.press[k] = Math.min(.72, (S.press[k] || 0) + stepOf(id, t) * n); S.press[c] = Math.min(.35, (S.press[c] || 0) + stepOf(id, t) * n * .25);
    { const h = S.sales[id] = S.sales[id] || {}, k2 = season().id; h[k2] = Math.max(h[k2] || 0, Math.round(v / n)); } S.stats.sold += n; season0().kinds[id] = 1; season0().coins += v; earn(v, t ? 'trips' : 'souq'); xp(v * .05); return v;
  }
  A.sell = (id, n) => { if (ITEMS[id].cat === 'raw') return no('rawLoof'); n = Math.min(n, count(id)); if (n < 1) return no('none'); return ok({ coins: sellTo(id, n) }); };
  const loadCap = () => (has('donkey') ? 28 : 16) + (skill('souq', 3) ? 10 : 0) + (S.shared.road ? 8 : 0);
  A.trip = (t, cart) => {
    if (S.lvl < 3) return no('roadAt'); if (S.tripped) return no('tripped'); if (weather() === 'heavy') return no('washed'); let n = 0; for (const k in cart) { if (ITEMS[k].cat === 'raw') return no('rawLoof'); if (count(k) < cart[k]) return no('gone'); n += cart[k]; }
    if (!n) return no('emptyLoad'); if (n > loadCap()) return no('heavy', { n: loadCap() }); const fee = has('donkey') ? 0 : 12; if (S.coins < fee) return no('muleteer');
    if (!spend('trip')) return no('tripTime', { n: minutes('trip') }); if (fee) pay(fee, 'transport'); let v = 0; for (const k in cart) if (cart[k]) v += sellTo(k, cart[k], t); S.tripped = true; S.stats.trips++; return ok({ coins: v });
  };
  const SUP = { fodder: 4, fuel: 6, stone: 7, manure: 9 };
  A.buy = (k, n) => { const c = SUP[k] * n; if (S.coins < c) return no('coins'); pay(c, 'supplies'); S[k] += n; return ok(); };
  A.swap = (i) => { const w = S.swaps[i]; if (!w || w.done) return no('swapGone'); if (count(w.give) < w.gn) return no('need', { id: w.give, n: w.gn - count(w.give) }); if (free() + w.gn < w.tn) return no('full'); take(w.give, w.gn); add(w.take, w.tn); w.done = true; S.stats.swaps++; xp(4); return ok({ item: w.take, n: w.tn }); };

  // ---- neighbours' requests
  function producible() { // goods this farm could plausibly deliver soon
    const s = season().id, next = SEASONS[(si() + 1) % 4].id, out = new Set(); const good = (id) => out.add(id);
    for (const k in CROPS) { const c = CROPS[k]; if (c.item && known(k) && c.sow.includes(s) && dayOf() + c.days <= DAYS + 5) good(c.item); }
    for (const pid of plots()) { const p = S.plots[pid], c = crop(p), t = tree(p); if (c && c.item && c.days - p.g <= 5) good(c.item); if (t && p.g >= t.mature && t.season === s) good(t.item); }
    for (const k in S.inv) if (count(k) >= 2 && ITEMS[k].cat !== 'raw') good(k); if (S.lvl >= 2) for (const f of Object.values(FL.all)) if (f.kind === 'pick' && f.id !== 'loof' && f.w > 3 && S.flora[f.id] && FL.inSeason(f, yd()) && FL.inSeason(f, yd(S.day + 3))) good(f.id);
    if (has('hen')) good('egg'); if (has('goat')) good('milk'); if (S.animals.bee.n > 1) good('honey');
    for (let k = 0; k < 2; k++) for (const r of RECIPES) if (S.build[r.b] && (!r.sun || s !== 'W') && Object.keys(r.in).every((x) => out.has(x))) good(r.out); return [...out];
  }
  function newOrder() {
    const pool = producible(), lines = {}; const k = S.lvl < 3 ? 1 : ri(1, S.lvl < 6 ? 2 : 3); let val = 0; for (let i = 0; i < k; i++) { const id = pick(pool); if (lines[id]) continue; const n = clamp(Math.round((24 + S.lvl * 7) / ITEMS[id].price * (.6 + rnd() * .7) / Math.sqrt(k)), 1, 12); lines[id] = n; val += n * ITEMS[id].price * Math.max(1, seasonMul(id)); }
    const who = ri(0, PEOPLE.length - 1); const m = 1.38 + rnd() * .25; return { who, lines, coins: Math.round(val * m), favor: 1 + (k > 1 ? 1 : 0), due: S.day + ri(5, 9) };
  }
  const orderMax = () => 3 + workVal('house') + (S.shared.madafa ? 1 : 0);
  const orderPay = (o) => Math.round(o.coins * (1 + Math.min(5, Math.floor((S.friends[o.who] || 0) / 2)) * .03) * (skill('souq', 1) ? 1.12 : 1) * (S.shared.madafa ? 1.1 : 1));
  A.deliver = (i) => {
    const o = S.orders[i]; if (!o) return no('orderGone'); for (const k in o.lines) if (count(k) < o.lines[k]) return no('need', { id: k, n: o.lines[k] - count(k) }); if (!spend('order')) return no(TIRED);
    const c = orderPay(o); for (const k in o.lines) take(k, o.lines[k]); earn(c, 'requests'); const f = o.favor + (skill('souq', 4) ? 1 : 0); S.favor += f; S.friends[o.who] = (S.friends[o.who] || 0) + 1; S.stats.orders++; season0().orders++; xp(6 + c * .12); S.orders.splice(i, 1); return ok({ coins: c, favor: f });
  };
  A.decline = (i) => { S.orders.splice(i, 1); return ok(); };
  A.awna = () => { if (S.favor < 6) return no('awnaCost'); if (S.buff.awna) return no('awnaHere'); S.favor -= 6; S.buff.awna = 240; S.time += 240; S.stats.awna++; return ok(); };
  A.land = (l) => { const L = LANDS[l]; if (S.lands[l]) return no('owned'); if (S.lvl < L.lvl) return no('lvl', { n: L.lvl }); if (S.coins < L.cost) return no('coins'); if (S.stone < L.stone) return no('stone'); if (S.favor < L.favor) return no('favor'); pay(L.cost, 'land'); S.stone -= L.stone; S.favor -= L.favor; openLand(l); xp(30); return ok(); };
  A.project = (id) => {
    const P = PROJECTS[id]; if (S.shared[id]) return no('built'); if (S.lvl < P.lvl) return no('lvl', { n: P.lvl }); if (S.coins < P.cost) return no('coins'); if (S.stone < P.stone) return no('stone');
    for (const k in P.goods) if (count(k) < P.goods[k]) return no('need', { id: k, n: P.goods[k] - count(k) });
    pay(P.cost, 'village'); S.stone -= P.stone; for (const k in P.goods) take(k, P.goods[k]); S.shared[id] = true; S.favor += 8; xp(120); return ok();
  };
  // the yearly table: a sink that keeps coins meaningful after everything is built
  const feastCost = () => Math.round(500 * Math.pow(1 + S.feasts, 1.35) / 50) * 50;
  const feastFoods = () => Object.keys(S.inv).filter((k) => count(k) >= 2 && !['craft', 'grain'].includes(ITEMS[k].cat) && !['wool', 'rose', 'milk', 'loof'].includes(k));
  A.feast = () => {
    if (S.lvl < 5) return no('lvl', { n: 5 }); if (si() !== 0) return no('feastWhen'); if (S.feastYear === year()) return no('feastOnce');
    if (S.coins < feastCost()) return no('coins'); const f = feastFoods(); if (f.length < 8) return no('feastKinds', { n: f.length });
    f.sort((a, b) => ITEMS[a].price - ITEMS[b].price).slice(0, 8).forEach((k) => take(k, 2)); pay(feastCost(), 'village'); S.feasts++; S.feastYear = year(); S.favor += 10; if (S.feasts <= 8) S.time += 15; xp(80); return ok();
  };
  function openLand(l) { S.lands[l] = true; landPlots(l).forEach((pid, i) => { S.plots[pid] = blank(l, l === 'valley' ? false : i % 2 === 1 || l === 'high' && i < 6); if (l === 'olives' && [0, 2, 5].includes(i)) S.plots[pid] = Object.assign(blank(l), { st: 'tree', tree: 'olive', g: 99, old: true, off: i === 2, fam: 'tree' }); }); }
  A.learn = (path) => { if (S.points < 1) return no('noPoints'); const n = S.skills[path] || 0; if (n >= 4) return no('learned'); S.points--; S.skills[path] = n + 1; return ok(); };

  // ---- weather
  const ODDS = { A: { sun: 40, cloud: 25, light: 23, heavy: 12 }, W: { sun: 20, cloud: 22, light: 34, heavy: 24 }, S: { sun: 48, cloud: 20, light: 22, khamsin: 10 }, Q: { sun: 74, khamsin: 14, dew: 12 } };
  function roll(d) { if (d === 1) return 'sun'; if (d === 2) return 'light'; const o = ODDS[season(d).id]; let t = rnd() * 100; for (const k in o) { t -= o[k]; if (t < 0) return k; } return 'sun'; }
  function fillWeather() { while (S.sky.length < 9) S.sky.push(roll(S.day + S.sky.length)); }
  const weather = () => S.sky[0]; const seeAhead = () => Math.min(8, 2 + workVal('qasr') * 2 + (S.omen >= S.day ? 3 : 0));
  const RAIN = { light: [2, 4], heavy: [4, 9], dew: [1, 1] };

  // ---- seasonal goals: one a season, always reachable
  const GOALS = { harvest: (g) => g.harvest, craft: (g) => g.craft, orders: (g) => g.orders, kinds: (g) => Object.keys(g.kinds).length, coins: (g) => g.coins, species: (g) => g.species };
  const season0 = () => S.goal;
  function newGoal() { const l = S.lvl; const t = pick(l < 3 ? ['harvest', 'orders', 'kinds'] : Object.keys(GOALS).filter((k) => k !== 'species' || Object.values(FL.all).filter((f) => !S.flora[f.id] && [2, 4, 6].some((x) => FL.inSeason(f, yd(S.day + x)))).length >= 6)); const n = { species: 4, harvest: 16 + l * 12, craft: 6 + l * 4, orders: 2 + Math.floor(l / 2), kinds: 3 + Math.floor(l / 1.6), coins: Math.round((60 + l * 75) / 10) * 10 }[t]; S.goal = { t, n, harvest: 0, craft: 0, orders: 0, kinds: {}, species: 0, coins: 0, done: false }; }
  const goalNow = () => Math.min(S.goal.n, GOALS[S.goal.t](S.goal));
  A.goal = () => { if (S.goal.done || goalNow() < S.goal.n) return no('notDone'); S.goal.done = true; const c = 25 + S.lvl * 14; earn(c, 'goals'); S.favor += 3; xp(20 + S.lvl * 8); return ok({ coins: c, favor: 3 }); };

  // ---- the notebook: a guided path that teaches one system at a time
  const QUESTS = [
    [() => [S.stats.sown, 3], { coins: 15 }],
    [() => [S.stats.cleared, 1], { stone: 3 }],
    [() => [S.made.olive || 0, 1], { coins: 15 }],
    [() => [S.stats.sold, 8], { xp: 15 }],
    [() => [S.stats.orders, 1], { favor: 3 }],
    [() => [Object.keys(S.build).length, 1], { fuel: 5, coins: 20 }],
    [() => [S.works.cistern, 1], { coins: 30 }],
    [() => [Object.keys(S.lands).length, 2], { stone: 6, manure: 3 }],
    [() => [S.stats.walks, 1], { xp: 15, coins: 15 }],
    [() => [recorded(), 8], { coins: 40 }],
    [() => [Object.keys(S.lessons).length, 2], { coins: 35, favor: 1 }],
    [() => [S.stats.crafted, 4], { coins: 40 }],
    [() => [S.stats.baal, 3], { water: 10, coins: 30 }],
    [() => [S.animals.goat.n + S.animals.sheep.n, 2], { fodder: 15 }],
    [() => [Math.max(0, ...Object.values(S.seeds)), 3], { manure: 4, coins: 40 }],
    [() => [S.stats.trips, 1], { coins: 40 }],
    [() => [S.stats.awna, 1], { favor: 3 }],
    [() => [Math.min(S.day, 33), 33], { coins: 80, stone: 8 }],
    [() => [Math.max(0, ...Object.values(S.mastery)), 28], { coins: 100 }],
    [() => [pantryKinds().length, 6], { favor: 6 }],
    [() => [Object.keys(S.lands).length, 5], { coins: 250 }],
    [() => [Object.keys(S.shared).length, 1], { favor: 6, coins: 100 }],
    [() => [['hannoun', 'buttercup', 'adonis', 'dahnoun'].filter((k) => S.flora[k]).length, 4], { favor: 6, coins: 80 }],
    [() => [S.stats.trips, 15], { coins: 200, favor: 5 }],
    [() => [Object.keys(S.shared).length, 5], { coins: 600 }],
    [() => [S.lvl, 14], { coins: 500, favor: 10 }]
  ];
  const quest = () => { const q = QUESTS[S.quest]; if (!q) return null; const [a, b] = q[0](); return { i: S.quest, have: Math.min(a, b), need: b, done: a >= b, reward: q[1] }; };
  A.quest = () => { const q = quest(); if (!q || !q.done) return no('notDone'); const r = q.reward; if (r.coins) earn(r.coins, 'goals'); if (r.xp) xp(r.xp); for (const k of ['stone', 'favor', 'fuel', 'manure', 'fodder']) if (r[k]) S[k] += r[k]; if (r.water) S.water = Math.min(workVal('cistern'), S.water + r.water); xp(10 + S.quest * 4); S.quest++; return ok({ reward: r }); };
  const pantryKinds = () => Object.keys(S.inv).filter((k) => ITEMS[k].cat === 'mouneh' && count(k) >= 2 || ['oil', 'cheese', 'lentil'].includes(k) && count(k) >= 2);

  // ---- Salma's questions: each opens only when this farm already holds the evidence, and shows it
  const logs = (f) => S.log.filter(f); const last = (a) => a[a.length - 1];
  const INQUIRY = [
    { id: 'legume', right: 0, ready: () => logs((l) => CROPS[l.c].fam === 'legume' && l.fa > l.fb).length && logs((l) => CROPS[l.c].fert < 0 && l.fa < l.fb).length, data: () => { const a = last(logs((l) => CROPS[l.c].fam === 'legume' && l.fa > l.fb)), b = last(logs((l) => CROPS[l.c].fert < 0 && l.fa < l.fb)); return { a, b }; } },
    { id: 'glut', right: 1, ready: () => S.stats.sold >= 25, data: () => ({}) },
    { id: 'terrace', right: 0, ready: () => Object.keys(S.lands).length >= 2, data: () => ({}) },
    { id: 'rotate', right: 2, ready: () => logs((l) => l.rot === 0 && l.y).some((l) => logs((m) => m.c === l.c && m.rot === 2 && m.y).length), data: () => { const b = last(logs((l) => l.rot === 0 && l.y && logs((m) => m.c === l.c && m.rot === 2 && m.y).length)); return { a: last(logs((m) => m.c === b.c && m.rot === 2 && m.y)), b }; } },
    { id: 'worth', right: 1, ready: () => S.stats.crafted >= 6, data: () => ({}) },
    { id: 'payback', right: 2, ready: () => Object.keys(S.build).length >= 2, data: () => ({}) },
    { id: 'wildrest', right: 1, ready: () => S.stats.foraged >= 14, data: () => ({ low: Math.round(Math.min(...Object.values(S.places))) }) },
    { id: 'baal', right: 1, ready: () => logs((l) => CROPS[l.c].bed === 3).length >= 2, data: () => { const g = logs((l) => CROPS[l.c].bed === 3 && !l.weak), b = logs((l) => CROPS[l.c].bed === 3 && l.weak); return { a: last(g), b: last(b) }; } },
    { id: 'bees', right: 0, ready: () => S.animals.bee.n > 0 && (S.made.honey || 0) >= 2, data: () => ({ bloom: Math.round(bloom()) }) },
    { id: 'cistern', right: 2, ready: () => S.day >= 27 && si() === 3 && S.water < workVal('cistern') * .5, data: () => ({ w: S.water, cap: workVal('cistern') }) },
    { id: 'keepprice', right: 1, ready: () => Object.keys(S.sales).some((k) => ITEMS[k].cat === 'mouneh' && Object.keys(S.sales[k]).length >= 2 && S.sales[k].W), data: () => { const k = Object.keys(S.sales).find((x) => ITEMS[x].cat === 'mouneh' && Object.keys(S.sales[x]).length >= 2 && S.sales[x].W); return { k, p: S.sales[k] }; } },
    { id: 'companion', right: 2, ready: () => S.lessons.aphid && plots().some((k) => companion(k)), data: () => ({}) }
  ];
  const inquiry = () => { if (S.inq === null || S.inq === undefined) return null; const q = INQUIRY.find((x) => x.id === S.inq); return { id: q.id, data: q.ready() ? q.data() : {}, order: S.inqOrder, wrong: S.inqWrong, wait: S.inqDay === S.day }; };
  A.answer = (i) => {
    const q = INQUIRY.find((x) => x.id === S.inq); if (!q) return no('nothing'); if (S.inqDay === S.day) return no('thinkOnIt');
    if (i !== q.right) { S.inqDay = S.day; S.inqWrong.push(i); return ok({ right: false, id: q.id }); }
    const clean = !S.inqWrong.length; S.inqDone[q.id] = S.day; S.inq = null; S.inqNext = S.day + 3; lesson('q_' + q.id); const c = 20 + S.lvl * 8; earn(c, 'goals'); S.favor += clean ? 3 : 2; return ok({ right: true, id: q.id, coins: c, favor: clean ? 3 : 2 });
  };
  function nextInquiry() { if (S.inq || S.day < (S.inqNext || 4)) return; const q = INQUIRY.find((x) => !S.inqDone[x.id] && x.ready()); if (q) { S.inq = q.id; S.inqWrong = []; S.inqDay = 0; S.inqOrder = [0, 1, 2].map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); } }

  // ---- small stories with a real choice
  const EVENTS = [
    { id: 'wedding', min: 3, o: [[() => { S.buff.demand = { cat: 'mouneh', left: 3 }; }], [() => { if (S.coins < 40) return 'favorPay'; pay(40, 'gifts'); S.favor += 5; }]] },
    { id: 'wall', min: 2, sea: [1], o: [[() => { S.time = Math.max(0, S.time - 90); xp(12); }], [() => { plots().slice(0, 3).forEach((k) => { S.plots[k].fert = Math.max(0, S.plots[k].fert - 1); }); }]] },
    { id: 'peddler', min: 3, o: [[() => { if (S.coins < 30) return 'coins'; pay(30, 'supplies'); S.manure += 6; }], [() => { if (S.coins < 45) return 'coins'; pay(45, 'supplies'); S.stone += 10; }], [() => {}]] },
    { id: 'starlings', min: 2, sea: [0, 1], o: [[() => { S.time = Math.max(0, S.time - 60); S.favor += 2; }], [() => { plots().forEach((k) => { const p = S.plots[k]; if (p.st === 'crop') { p.g = Math.max(0, p.g - 1); p.fert = Math.min(6, p.fert + 1); } }); }]] },
    { id: 'well', min: 4, sea: [3], o: [[() => { if (S.water < 8) return 'waterPay'; S.water -= 8; S.favor += 5; }], [() => {}]] },
    { id: 'lamb', min: 5, need: () => S.animals.sheep.n > 0 && S.animals.sheep.n < 5, sea: [1, 2], o: [[() => { S.animals.sheep.n++; }], [() => { S.favor += 6; }]] },
    { id: 'press', min: 5, sea: [0], need: () => !!S.build.press, o: [[() => { if (free() < 3) return 'full'; S.time = Math.max(0, S.time - 60); add('oil', 3); }], [() => { S.time = Math.max(0, S.time - 60); S.favor += 6; S.fuel += 2; }]] },
    { id: 'swarm', min: 4, sea: [2], need: () => S.animals.bee.home && S.animals.bee.n < 5, o: [[() => { S.animals.bee.n++; }], [() => { S.favor += 4; }]] },
    { id: 'school', min: 3, sea: [2, 0], o: [[() => { S.time = Math.max(0, S.time - 90); S.favor += 4; xp(25); }], [() => { S.favor += 2; }]] },
    { id: 'goats', min: 3, sea: [2, 3], o: [[() => { S.time = Math.max(0, S.time - 45); }], [() => { S.manure += 3; const c = plots().filter((k) => S.plots[k].st === 'crop'); if (c.length) { const p = S.plots[pick(c)]; p.g = Math.max(0, p.g - 2); } }]] }
  ];
  const event = () => S.event ? { id: S.event, who: S.day % PEOPLE.length, options: EVENTS.find((x) => x.id === S.event).o.length } : null;
  A.choose = (i) => { const e = EVENTS.find((x) => x.id === S.event); if (!e) return no('eventGone'); const r = e.o[i][0](); if (typeof r === 'string') return no(r); S.event = null; return ok(); };
  A.pantry = (give) => { if (!S.pantryAsk) return no('winterHere'); const k = pantryKinds().slice(0, 6); S.pantryAsk = false; if (!give) return ok(); k.forEach((id) => take(id, 2)); S.buff.pantry = k.length; S.time += k.length * 15; S.favor += k.length; return ok({ kinds: k.length }); };

  // ---- the night
  function endDay() {
    const rep = { from: S.day, spoiled: {}, ripe: 0 }; const rainKind = weather();
    // workshops
    for (const b in S.build) for (const j of S.build[b].jobs) { if (j.left > 0) { const r = RECIPES[j.r]; if (r.sun && (rainKind === 'light' || rainKind === 'heavy')) { rep.wet = true; continue; } j.left--; if (!j.left) rep.jobs = (rep.jobs || 0) + 1; } }
    // plants drink, then grow
    const heat = season().heat + (rainKind === 'khamsin' ? 1 : 0);
    for (const pid of plots()) {
      const p = S.plots[pid]; if (p.st === 'stony') continue; const c = crop(p), t = tree(p);
      if (RAIN[rainKind]) p.moist = Math.min(capOf(pid), p.moist + RAIN[rainKind][0]);
      if (t) { p.g++; continue; }
      if (c) {
        if (p.g >= c.days) p.over = (p.over || 0) + 1;
        else if (!canGrow(c)) { p.cold = true; if (!c.perennial && !c.sow.includes(season().id)) { p.g += .35; p.off = (p.off || 0) + 1; } }
        else { p.cold = false; if (!c.thirst || p.moist >= 1) { p.g++; if (p.g >= c.days) rep.ripe++; } else p.dry = (p.dry || 0) + 1; }
        p.moist = Math.max(0, p.moist - (c.thirst ? c.thirst + heat : 0)); ail(pid, p, c);
        if (landOf(pid) === 'valley' && rainKind === 'heavy' && p.g > 1 && p.g < c.days && rnd() < .12) { p.g = Math.max(0, p.g - 2); rep.flood = (rep.flood || 0) + 1; }
      } else { p.idle = (p.idle || 0) + 1; if (p.idle >= 4) { p.idle = 0; if (p.fert < 5) p.fert++; } p.moist = Math.max(0, p.moist - (heat && S.day % 2 ? 1 : 0)); }
      if (c) p.idle = 0;
    }
    if (RAIN[rainKind]) S.water = Math.min(workVal('cistern'), S.water + RAIN[rainKind][1]);
    // animals
    const fn = feedNeed(); let fed = true; if (fn > 0) { if (S.fodder >= fn) S.fodder -= fn; else { fed = false; S.fodder = 0; rep.hungry = true; } } S.fodder = Math.round(S.fodder * 2) / 2;
    const sN = si(); const an = S.animals; const bonus = (n) => skill('herd', 3) ? Math.floor(n / 3) : 0;
    if (fed) {
      if (an.hen.n) an.hen.ready = Math.min(an.hen.n * 3, (an.hen.ready || 0) + an.hen.n + bonus(an.hen.n)); if (an.goat.n && !(sN === 0 && S.day % 2)) an.goat.ready = Math.min(an.goat.n * 3, (an.goat.ready || 0) + an.goat.n + bonus(an.goat.n));
      if (an.sheep.n && (sN === 1 || sN === 2)) an.sheep.ready = Math.min(an.sheep.n * 5, (an.sheep.ready || 0) + an.sheep.n * 2 + bonus(an.sheep.n)); if (an.sheep.n && sN === 2 && dayOf() === 6) { an.sheep.wool = (an.sheep.wool || 0) + an.sheep.n * 4; rep.shear = true; }
    }
    if ((an.goat.n || an.sheep.n) && S.day % 2 === 0) S.manure += Math.max(1, Math.round((an.goat.n + an.sheep.n) / 2.5)); if (an.pigeon.n) S.manure += 1;
    if (an.bee.n && rainKind !== 'heavy') { an.bee.prog = (an.bee.prog || 0) + Math.min(an.bee.n, bloom() / 2.2) * .24 * (skill('herd', 4) ? 1.4 : 1); const h = Math.floor(an.bee.prog); if (h) { an.bee.prog -= h; an.bee.ready = Math.min(an.bee.n * 3, (an.bee.ready || 0) + h); } }
    // food ages; what spoils goes on the compost
    let rot = 0; for (const k of Object.keys(S.inv)) { for (const b of S.inv[k]) if (b[1] < 9000) b[1]--; const gone = S.inv[k].filter((b) => b[1] <= 0).reduce((a, b) => a + b[0], 0); if (gone) { rep.spoiled[k] = gone; rot += gone; S.inv[k] = S.inv[k].filter((b) => b[1] > 0); if (!S.inv[k].length) delete S.inv[k]; } }
    if (rot) { S.compost += rot; while (S.compost >= 5) { S.compost -= 5; S.manure++; } }
    for (const k in S.press) { S.press[k] *= .86; if (S.press[k] < .01) delete S.press[k]; }
    // morning
    const yWas = year(); S.day++; S.sky.shift(); fillWeather(); S.buff.awna = 0; S.grazed = false; S.tripped = false; if (S.buff.demand && --S.buff.demand.left <= 0) S.buff.demand = null;
    if (dayOf() === 1) { rep.season = season(); rep.goalMissed = !S.goal.done && goalNow() >= S.goal.n; if (rep.goalMissed) A.goal(); newGoal(); if (si() === 1) { S.buff.pantry = 0; S.pantryAsk = true; } if (year() > yWas) rep.year = yWas; }
    S.time = dayLen(); if (isTurn()) { S.water = Math.min(workVal('cistern'), S.water + turnWater()); rep.turn = turnWater(); }
    S.orders = S.orders.filter((o) => o.due >= S.day); if ((S.stats.orders > 0 || S.lvl > 1 || S.day > 3) && S.orders.length < orderMax() && (rnd() < .75 || S.orders.length === 0)) S.orders.push(newOrder()); if ((S.stats.orders > 0 || S.lvl > 1 || S.day > 3) && S.orders.length < orderMax() && rnd() < .3) S.orders.push(newOrder());
    newWild(); newSwaps(); nextInquiry(); S.event = null; if (S.day > 5 && dayOf() !== 1 && rnd() < .16) { const e = EVENTS.filter((x) => S.lvl >= x.min && (!x.sea || x.sea.includes(si())) && (!x.need || x.need()) && x.id !== S.lastEvent); if (e.length) S.event = S.lastEvent = pick(e).id; }
    rep.day = S.day; rep.rain = rainKind; S.report = rep; return rep;
  }
  function newWild() {
    const rate = recorded() >= 30 ? 2 : 1; for (const k in S.places) S.places[k] = Math.min(100, S.places[k] + 2.4 * rate); S.walked = false; S.walk = null;
    if (S.lvl < 2) { S.wild = []; return; } const list = floraAt('walls'), h = S.places.walls / 100; S.wild = []; const n = Math.round((1 + rnd() * 1.6) * (.4 + .6 * h)); for (let i = 0; i < n && list.length; i++) { const f = wpick(list); if (S.wild.some((w) => w.item === f.id) || (f.kind === 'look' && S.flora[f.id])) continue; S.wild.push({ item: f.id, n: ri(1, 2), x: rnd(), y: rnd(), opts: S.flora[f.id] ? null : options(f.id) }); }
    if (si() === 1 || si() === 2) { const g = list.filter((f) => f.kind === 'pick'); for (const pid of plots()) { const p = S.plots[pid]; if (p.st === 'bare' && !p.weed && (p.idle || 0) >= 2 && g.length && rnd() < .3) p.weed = wpick(g).id; } } else for (const pid of plots()) if (S.plots[pid].weed && !inSeason(S.plots[pid].weed)) delete S.plots[pid].weed;
  }
  function newSwaps() { S.swaps = []; if (S.lvl < 2) return; const mine = Object.keys(S.inv).filter((k) => count(k) >= 3 && ITEMS[k].cat !== 'raw'); const all = Object.keys(ITEMS).filter((k) => ITEMS[k].price < 14 + S.lvl * 5 && !['greenwheat', 'rug', 'loof'].includes(k) && !FL.all[k]); for (let i = 0; i < 2 && mine.length; i++) { const g = pick(mine), t = pick(all); if (g === t || ITEMS[t].cat === ITEMS[g].cat) continue; const gn = clamp(Math.round((26 + S.lvl * 4) / ITEMS[g].price), 2, 10); const tn = Math.max(1, Math.round(gn * ITEMS[g].price * (.82 + rnd() * .3) / ITEMS[t].price)); if (tn * ITEMS[t].price > gn * ITEMS[g].price * 1.2) continue; S.swaps.push({ who: ri(0, PEOPLE.length - 1), give: g, gn, take: t, tn }); } }

  function fresh(seed) {
    S = { v: VERSION, rng: seed === undefined ? (Date.now() & 0x7fffffff) : seed, day: 1, time: 660, coins: 70, favor: 2, water: 10, lvl: 1, xp: 0, points: 0, stone: 2, fuel: 3, manure: 2, fodder: 6, compost: 0, inv: {}, seen: {}, made: {}, first: {}, plots: {}, lands: {}, build: {}, works: { cistern: 0, store: 0, tools: 0, canal: 0, house: 0, qasr: 0 }, animals: {}, press: {}, orders: [], swaps: [], sky: [], wild: [], places: { walls: 100, rocks: 100, woods: 100, spring: 100 }, flora: {}, seeds: {}, nbk: 0, omen: 0, walked: false, walk: null, friends: {}, mastery: {}, know: { chard: { season: 1, water: 1 }, wheat: { season: 1 } }, lessons: {}, hints: {}, log: [], sales: {}, asked: 0, inq: null, inqDone: {}, inqWrong: [], inqOrder: [0, 1, 2], inqDay: 0, inqNext: 5, shared: {}, feasts: 0, skills: {}, buff: { awna: 0, pantry: 0, demand: null }, stats: { sown: 0, cleared: 0, harvests: 0, sold: 0, orders: 0, crafted: 0, trips: 0, awna: 0, foraged: 0, walks: 0, cured: 0, sharp: 0, swaps: 0, pruned: 0, trees: 0, earned: 0, baal: 0 }, quest: 0, ledger: {}, event: null, saved: 0 };
    for (const k in ANIMALS) S.animals[k] = { n: 0, home: k === 'donkey', ready: 0 }; S.goal = null; newGoal();
    S.lands.garden = true; landPlots('garden').forEach((pid, i) => { S.plots[pid] = blank('garden', [0, 1, 2].includes(i) ? i !== 1 : i === 8); }); S.plots['garden-2'] = Object.assign(blank('garden'), { st: 'tree', tree: 'olive', g: 99, old: true, woke: true, off: false, fam: 'tree' });
    S.animals.hen.n = 0; add('wheat', 4); add('lentil', 2); fillWeather(); S.orders = [{ who: 0, lines: { chard: 8 }, coins: 110, favor: 3, due: 12 }]; return S;
  }
  function load(o) { if (!o || o.v !== VERSION || !o.plots || !o.sky) return false; S = o; return true; }
  // running value of the whole farm, used by the balance tests and the year review
  function worth() { let v = S.coins; for (const k in S.inv) v += count(k) * ITEMS[k].price * .7; for (const b in S.build) v += BUILD[b].cost; for (const a in ANIMALS) v += S.animals[a].n * ANIMALS[a].cost * .6 + (S.animals[a].home ? ANIMALS[a].home : 0); for (const w in WORKS) for (let i = 1; i <= S.works[w]; i++) v += WORKS[w].lvls[i].cost; for (const p in S.shared) v += PROJECTS[p].cost; for (const l in S.lands) v += LANDS[l].cost || 0; for (const p of plots()) if (S.plots[p].st === 'tree') v += TREES[S.plots[p].tree].cost; return Math.round(v); }

  return { A, D, get S() { return S; }, fresh, load, endDay, si, season, dayOf, year, dayLen, isTurn, turnWater, workVal, works, skill, has, storeCap, count, stored, free, need, minutes, landOf, landPlots, plots, capOf, crop, tree, canGrow, mastery, seedCost, bloom, yieldOf, forecast, sowable, ripe, treeReady, treeYield, feedNeed, slots, upCost, feastCost, feastFoods, quick, jobDays, jobOut, seasonMul, price, pressure, quote, loadCap, SUP, orderPay, orderMax, weather, seeAhead, goalNow, quest, event, pantryKinds, worth, QUESTS, MAXLVL, FL, known, inSeason, floraAt, recorded, basket, walkTime, companion, NOTEBOOK, yd, knows, FACTS, REMEDIES, CURE, INQUIRY, inquiry, RAIN, crafted };
})();
if (typeof module !== 'undefined') module.exports = HK;
