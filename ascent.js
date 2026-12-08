/* Stato e regole della progressione locale. Le transazioni usano il salvataggio del profilo. */
const Ascent = (() => {
  const {economy: E, items, seasons, day} = ASCENT;
  const maxLevel = 100;
  const integer = value => Math.floor(amount(value));
  const record = value => plainRecord(value) ? value : {};
  const list = (value, limit, accepts) => (Array.isArray(value) ? value : []).filter(accepts).slice(0, limit);
  const own = (data, key) => Object.hasOwn(data, key);
  const id = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,95}$/i.test(value) && !own(Object.prototype, value);
  const keyText = value => typeof value === 'string' && value.length > 0 && value.length <= 110;
  const values = (value, valid = id, max = 300) => Object.fromEntries(Object.entries(record(value))
    .filter(([key, n]) => valid(key) && Number.isFinite(n) && n >= 0).slice(0, max).map(([key, n]) => [key, amount(n)]));
  const flags = value => Object.fromEntries(Object.entries(record(value))
    .filter(([k, v]) => id(k) && v === true).slice(0, 340));
  function thresholds(max, cost) {
    const totals = [0, 0];
    for (let i = 1; i < max; i++) totals.push(totals[i] + cost(i));
    return totals;
  }
  const careerLevels = thresholds(maxLevel, E.levelXP);
  const weaponLevels = thresholds(50, E.masteryXP);
  const seasonLevels = new Map(seasons.map(s => [s.id, thresholds(s.tracks.length, s.xp)]));
  const progress = (xp, totals) => {
    const level = Math.max(1, totals.findLastIndex(n => xp >= n));
    const max = totals.length - 1;
    const goal = level === max ? 0 : totals[level + 1] - totals[level];
    return {level, max, value: goal ? xp - totals[level] : 0, goal, ratio: goal ? (xp - totals[level]) / goal : 1};
  };
  const dedupe = (value, limit, accepts = id) => [...new Set(list(value, limit, accepts))];
  const clock = now => Math.floor(now / day);
  const stamp = now => Math.max(1, now);
  const rank = points => Math.max(0, ASCENT.ranks.findLastIndex(row => points >= row.min));
  const legacyPassLevel = s => Math.min(100, 1 + Math.floor(s.xp / 300));
  const classic = (cat, n) => 'classic-' + cat + '-' + n;
  const knownItem = key => id(key) && own(items, key);
  const slotFor = item => item.weapon ? 'wrap-' + item.weapon : item.cat;
  const seasonAt = now => seasons.findLast(s => now >= s.start && now < s.end);
  const seasonById = key => seasons.find(s => s.id === key);
  const week = tick => tick - ((tick + 3) % 7 + 7) % 7;
  const normalizeEquip = (raw, owned) => Object.fromEntries(Object.entries(record(raw)).filter(([slot, key]) =>
    knownItem(key) && own(owned, key) && slotFor(items[key]) === slot));
  const weapons = value => Object.fromEntries(Object.keys(WEAPONS).filter(key => plainRecord(value?.[key])).map(key => [key, values(value[key])]));
  function historyRow(row) {
    if (!plainRecord(row) || !id(row.id) || !own(MOD, row.mode)) return [];
    return [{
      id: row.id, mode: row.mode, season: id(row.season) ? row.season : '', date: integer(row.date), win: row.win === true,
      completed: row.completed === true, difficulty: own(severityLabels, row.difficulty) ? row.difficulty : '',
      replay: id(row.replay) ? row.replay : '', rank: integer(row.rank), delta: Math.max(-10000, Math.min(10000, Number.isFinite(row.delta) ? row.delta : 0)),
      identity: {prestige: Math.min(10, integer(row.identity?.prestige)), title: knownItem(row.identity?.title) ? row.identity.title : ''},
      stats: values(row.stats), xp: values(row.xp, key => keyText(key) && !own(Object.prototype, key), 24), coins: integer(row.coins), mastery: values(row.mastery, key => own(WEAPONS, key)),
      medals: dedupe(row.medals, ASCENT.medals.length), missions: dedupe(row.missions, 80, keyText)
    }];
  }
  const severityLabels = {Facile: .75, Normale: 1, Difficile: 1.15, Esperto: 1.30};
  function normalize(raw, s, now = Date.now(), legacySave = false) {
    const old = !plainRecord(raw) ? legacyPassLevel(s) : 1;
    const a = record(raw);
    const owned = values(a.owned, knownItem, Object.keys(items).length);
    const equip = normalizeEquip(a.equip, owned);
    for (const [cat, ids] of Object.entries(s.owned)) {
      for (const n of ids) {
        const key = classic(cat, n);
        if (!own(owned, key)) owned[key] = 0;
      }
      if (!plainRecord(raw)) equip[cat] = classic(cat, s.equip[cat]);
    }
    const normalized = {
      xp: plainRecord(raw) ? integer(a.xp) : careerLevels[old] + (old < maxLevel ? Math.floor(s.xp % 300 / 300 * E.levelXP(old)) : 0),
      legacyLevel: plainRecord(raw) ? Math.min(integer(a.legacyLevel), maxLevel) : legacySave ? old : 0,
      peak: Math.min(maxLevel, Math.max(old, integer(a.peak))),
      prestige: Math.min(integer(a.prestige), ASCENT.prestige.length), legend: integer(a.legend),
      owned, equip, favorites: dedupe(a.favorites, Object.keys(items).length, knownItem),
      lockerFilters: normalizeLockerFilters(a.lockerFilters), identity: normalizeIdentity(a.identity),
      seen: dedupe(a.seen, Object.keys(items).length, knownItem),
      presets: list(a.presets, E.presetLimit, p => id(p?.id) && keyText(p?.name))
        .map(p => ({id: p.id, name: p.name.slice(0, 32), equip: normalizeEquip(p.equip, owned), identity: normalizeIdentity(p.identity)})),
      stats: values(a.stats), modes: Object.fromEntries(Object.keys(MOD).map(mode => [mode, values(a.modes?.[mode])])),
      mastery: weapons(a.mastery), medals: values(a.medals, key => ASCENT.medals.some(m => m.id === key)),
      reputation: values(a.reputation, key => ASCENT.factions.some(f => f.id === key)),
      collections: values(a.collections, key => ASCENT.sets.some(set => set.id === key)),
      locations: dedupe(a.locations, 100, keyText), secrets: dedupe(a.secrets, 160, keyText),
      missions: values(a.missions, id, 1000), daily: periodValues(a.daily), weekly: periodValues(a.weekly), latestDay: Math.max(clock(now), Math.min(2932896, integer(a.latestDay))),
      season: Object.fromEntries(seasons.filter(season => plainRecord(a.season?.[season.id])).map(season => {
        const entry = a.season[season.id];
        const claims = Object.fromEntries(Object.entries(flags(entry.claims)).filter(([k]) =>
          /^(free|premium)-[1-9]\d{0,2}$/.test(k) && +k.split('-')[1] <= season.tracks.length));
        return [season.id, {xp: integer(entry.xp), premium: entry.premium === true, claims, stats: values(entry.stats),
          points: integer(entry.points), best: Math.max(integer(entry.points), integer(entry.best))}];
      })),
      history: list(a.history, E.historyLimit, plainRecord).flatMap(historyRow),
      settled: dedupe(a.settled, E.historyLimit * 2),
      purchases: list(a.purchases, 100, p => id(p?.id) && Number.isFinite(p.price) && p.price >= 0)
        .map(p => ({id: p.id, price: integer(p.price), date: integer(p.date)}))
    };
    const current = ensureSeason(normalized);
    if (!plainRecord(raw) && current) current.points = current.best = integer(s.arena);
    if (!plainRecord(raw)) {
      normalized.stats.rankBest = integer(s.arena);
      normalized.stats.rankPoints = integer(s.arena);
    }
    return normalized;
  }
  function normalizeIdentity(raw) {
    const row = record(raw);
    return {
      color: typeof row.color === 'string' && /^#[0-9a-f]{6}$/i.test(row.color) ? row.color : '',
      frame: ['standard', 'double', 'cut'].includes(row.frame) ? row.frame : 'standard',
      effect: row.effect === 'glow' ? 'glow' : 'off'
    };
  }
  function normalizeLockerFilters(raw) {
    const f = record(raw);
    return {cat: own(ASCENT.categories, f.cat) ? f.cat : 'all', set: ASCENT.sets.some(s => s.id === f.set) ? f.set : 'all',
      rarity: Number.isInteger(f.rarity) && f.rarity >= 0 && f.rarity < RC.length ? f.rarity : -1,
      query: typeof f.query === 'string' ? f.query.slice(0, 64) : '', order: ['rarity', 'recent', 'name'].includes(f.order) ? f.order : 'recent',
      only: ['owned', 'favorites', 'all'].includes(f.only) ? f.only : 'owned'};
  }
  const career = s => progress(s.ascent.xp, careerLevels);
  const mastery = row => progress(row?.xp || 0, weaponLevels);
  const factionLevel = xp => Math.min(10, 1 + Math.floor(xp / E.factionXP));
  const seasonProgress = (season, entry) => progress(entry?.xp || 0, seasonLevels.get(season.id));
  const active = s => seasonAt(s.ascent.latestDay * day);
  function ensureSeason(a, season = seasonAt(a.latestDay * day)) {
    if (!season) return null;
    return a.season[season.id] ||= {xp: 0, premium: false, claims: {}, stats: {}, points: season.rankReset, best: season.rankReset};
  }
  function refresh(s, now = Date.now()) {
    s.ascent.latestDay = Math.max(clock(now), s.ascent.latestDay);
    ensureSeason(s.ascent);
  }
  function add(row, key, n) {
    if (n > 0 && Number.isFinite(n)) row[key] = Math.min(Number.MAX_SAFE_INTEGER, (row[key] || 0) + n);
  }
  function earnItem(s, key, now, result) {
    const a = s.ascent;
    if (!knownItem(key) || own(a.owned, key)) return false;
    a.owned[key] = stamp(now);
    const item = items[key];
    if (item.legacy) {
      const [cat, i] = item.legacy;
      if (!s.owned[cat].includes(i)) s.owned[cat].push(i);
    }
    result?.items.push(key);
    return true;
  }
  function equipItem(s, key) {
    const item = items[key];
    if (!item || !own(s.ascent.owned, key)) return false;
    const slot = slotFor(item);
    const equipped = s.ascent.equip[slot] !== key;
    if (equipped) s.ascent.equip[slot] = key;
    else delete s.ascent.equip[slot];
    if (own(COS, slot)) s.equip[slot] = equipped ? (item.legacy?.[1] || 0) : 0;
    s.ascent.seen = [...new Set([...s.ascent.seen, key])];
    return true;
  }
  function applyPreset(s, equip) {
    s.ascent.equip = normalizeEquip(equip, s.ascent.owned);
    for (const cat of Object.keys(COS)) s.equip[cat] = items[s.ascent.equip[cat]]?.legacy?.[1] || 0;
  }
  const equipped = (s, cat, weapon) => items[(weapon && s.ascent.equip[cat + '-' + weapon]) || s.ascent.equip[cat]];
  function mergeStats(target, stats) {
    for (const [key, n] of Object.entries(stats)) add(target, key, n);
  }
  function medalValue(s, key) {
    const a = s.ascent;
    const metrics = {
      locations: () => a.locations.length, secrets: () => a.secrets.length, careerPeak: () => a.peak,
      sets: () => Object.values(a.collections).filter(n => n === 4).length,
      mastered: () => Object.values(a.mastery).filter(row => mastery(row).level === 50).length
    };
    return own(metrics, key) ? metrics[key]() : (s.stats[key] || a.stats[key] || 0);
  }
  function achievements(s, now, gained) {
    for (const m of ASCENT.medals) {
      if (own(s.ascent.medals, m.id) || medalValue(s, m.metric) < m.goal) continue;
      s.ascent.medals[m.id] = stamp(now);
      gained.medals.push(m.id);
      if (m.reward) earnItem(s, m.reward, now, gained);
      add(s, 'coins', E.medalCoins);
    }
  }
  function collections(s, now, gained) {
    const a = s.ascent;
    ASCENT.sets.forEach(set => {
      const count = set.members.filter(key => own(a.owned, key)).length;
      const goal = Math.floor(4 * count / set.members.length);
      const reached = Math.min(4, a.collections[set.id] || 0);
      for (let step = reached; step < goal; step++) {
        add(s, 'coins', E.collectionCoins[step]);
        if (step === 3) earnItem(s, set.trophy, now, gained);
      }
      if (goal > reached) a.collections[set.id] = goal;
    });
  }
  function grantLevels(s, before, now, gained, pay = true) {
    const level = career(s).level;
    s.ascent.peak = Math.max(s.ascent.peak, level);
    for (let n = 2; n <= level; n++) {
      if (ASCENT.levelRewards[n]) earnItem(s, ASCENT.levelRewards[n], now, gained);
      if (pay && n > before) add(s, 'coins', E.levelCoins);
    }
  }
  function careerXP(s, xp) {
    const a = s.ascent;
    add(s, 'xp', xp);
    const earned = a.xp + xp;
    const capped = careerLevels[maxLevel];
    if (a.prestige >= ASCENT.prestige.length) {
      add(a, 'legend', Math.max(0, earned - capped));
      a.xp = Math.min(capped, earned);
    } else add(a, 'xp', xp);
    const season = ensureSeason(a);
    if (season) add(season, 'xp', xp);
  }
  const changes = () => ({items: [], medals: [], missions: [], mastery: {}, reputation: {}, xp: {}, coins: 0});
  function refreshRewards(s, before, now, gained) {
    collections(s, now, gained);
    grantLevels(s, before, now, gained);
    achievements(s, now, gained);
  }
  function rankRewards(s, points, now, gained) {
    for (const item of ASCENT.ranks.slice(0, rank(points) + 1).flatMap(r => r.rewards)) earnItem(s, item, now, gained);
  }
  function raisePrestige(s, now, gained) {
    const a = s.ascent, row = ASCENT.prestige[a.prestige];
    if (!row || career(s).level < maxLevel) return false;
    grantLevels(s, maxLevel, now, gained, false);
    a.prestige++;
    if (a.prestige === ASCENT.prestige.length) add(a, 'legend', Math.max(0, a.xp - careerLevels[maxLevel]));
    a.xp = 0;
    add(s, 'coins', E.prestigeCoins);
    for (const key of row.rewards) earnItem(s, key, now, gained);
    return true;
  }
  function passRewards(season, entry) {
    if (!entry) return [];
    const level = seasonProgress(season, entry).level;
    return season.tracks.flatMap(track => ['free', 'premium'].flatMap(lane => {
      const reward = track[lane];
      const key = lane + '-' + track.level;
      return reward && track.level <= level && !entry.claims[key] && (lane === 'free' || entry.premium) ? [{key, reward}] : [];
    }));
  }
  function claimPass(s, season, key, now, gained) {
    const entry = s.ascent.season[season.id];
    const rewards = passRewards(season, entry).filter(r => key === 'all' || key === r.key);
    for (const {key: claim, reward} of rewards) {
      entry.claims[claim] = true;
      if (reward.item) earnItem(s, reward.item, now, gained);
      if (reward.coins) add(s, 'coins', reward.coins);
    }
    return rewards.length > 0;
  }
  const legacyGift = n => n % 10 === 0 ? 100 : 20;
  function claimLegacy(s, key) {
    const level = s.ascent.legacyLevel;
    const keys = key === 'all' ? Array.from({length: level}, (_, i) => i + 1) : [+key];
    let changed = false;
    for (const k of keys) {
      if (!Number.isInteger(k) || k < 1 || k > level || s.claims[k]) continue;
      s.claims[k] = true;
      add(s, 'coins', legacyGift(k));
      changed = true;
    }
    return changed;
  }
  const rotation = (rows, tick, count) => Array.from({length: count}, (_, i) => rows[((tick + i) % rows.length + rows.length) % rows.length]);
  function masteryChallenge(w) {
    if (w.id === 'shotgun') return ['near', 25, 'Eliminazioni entro 160 unità'];
    if (w.id === 'sniper') return ['far', 20, 'Eliminazioni oltre 500 unità'];
    if (w.blast) return ['damage', 3500, 'Danni con esplosioni o impatti'];
    if (w.id === 'pickaxe') return ['kills', 15, 'Eliminazioni con il piccone'];
    if (w.id === 'rifle' || w.id === 'nova') return ['wins', 10, 'Vittorie con almeno un’eliminazione con quest’arma'];
    return ['killStreak', 3, 'Eliminazioni consecutive con quest’arma senza morire'];
  }
  function missions(s) {
    const a = s.ascent, tick = a.latestDay, monday = week(tick), current = active(s);
    const make = (kind, prefix, [key, goal, name], stats, end = 0, extra = {}) => ({
      id: prefix + '-' + key, kind, key, goal, name, value: stats[key] || 0, end, ...extra
    });
    const short = [
      ...rotation(ASCENT.daily, tick, 2).map(row => make('daily', 'daily-' + tick, row, a.daily?.tick === tick ? a.daily.values : {}, (tick + 1) * day)),
      ...rotation(ASCENT.weekly, Math.floor(monday / 7), 2).map(row => make('weekly', 'weekly-' + monday, row, a.weekly?.tick === monday ? a.weekly.values : {}, (monday + 7) * day))
    ];
    const seasonal = current ? current.missions.map(row => make('season', current.id, row, a.season[current.id].stats, current.end)) : [];
    if (current?.event) {
      const {name, metric, goal, coins} = current.event;
      seasonal.push(make('season', current.id + '-event', [metric, goal, name], a.season[current.id].stats, current.end, {coins}));
    }
    const explored = [
      make('exploration', 'explore', ['locations', 7, 'Carta della Frontiera'], {locations: a.locations.length}),
      make('exploration', 'explore', ['secrets', 6, 'Segnali sepolti'], {secrets: a.secrets.length})
    ];
    const faction = ASCENT.factions.map(f => make('faction', 'faction-' + f.id, [f.metric, f.id === 'kairon' ? 8 : f.id === 'spectres' ? 5 : 30,
      'Incarico · ' + f.name], {...s.stats, secrets: a.secrets.length}, 0, {faction: f.id}));
    const weapon = Object.values(WEAPONS).map(w => make('mastery', 'mastery-' + w.id, masteryChallenge(w), a.mastery[w.id] || {}, 0, {weapon: w.id}));
    const prestige = a.peak >= 100 ? [make('prestige', 'ascent', ['rankedGames', 25, 'Turno della Leggenda'], a.stats),
      make('prestige', 'ascent', ['bosses', 20, 'Guardia della Frontiera'], a.stats)] : [];
    return [...short, ...seasonal, ...explored, ...faction, ...weapon, ...prestige];
  }
  function periodValues(raw) {
    return {tick: integer(raw?.tick), values: values(raw?.values)};
  }
  function advancePeriods(a, stats) {
    for (const [kind, tick] of [['daily', a.latestDay], ['weekly', week(a.latestDay)]]) {
      if (a[kind]?.tick !== tick) a[kind] = {tick, values: {}};
      mergeStats(a[kind].values, stats);
    }
    for (const k of Object.keys(a.missions)) {
      const match = /^(daily|weekly)-(\d+)-/.exec(k);
      if (match && a.latestDay - Number(match[2]) > 14) delete a.missions[k];
    }
  }
  function reputation(s, amounts, now, gained) {
    for (const faction of ASCENT.factions) {
      const n = amounts[faction.id] || 0;
      if (!n) continue;
      add(s.ascent.reputation, faction.id, n);
      add(gained.reputation, faction.id, n);
      const level = factionLevel(s.ascent.reputation[faction.id]);
      for (const [target, key] of Object.entries(faction.rewards)) if (level >= +target) earnItem(s, key, now, gained);
    }
  }
  function completeMissions(s, now, gained) {
    for (const m of missions(s)) {
      if (own(s.ascent.missions, m.id) || m.value < m.goal) continue;
      s.ascent.missions[m.id] = stamp(now);
      const [xp, coins] = E.missions[m.kind];
      gained.missions.push(m.weapon ? WEAPONS[m.weapon].name + ' · ' + m.name : m.name);
      add(gained.xp, 'Missioni', xp);
      add(s, 'coins', m.coins ?? coins);
      if (m.faction) reputation(s, {[m.faction]: 320}, now, gained);
      if (m.weapon) {
        const row = s.ascent.mastery[m.weapon];
        add(row, 'xp', E.mastery.challenge);
        add(gained.mastery, m.weapon, E.mastery.challenge);
      }
    }
  }
  function finishMastery(s, start, now, gained) {
    for (const [key, row] of Object.entries(s.ascent.mastery)) {
      for (const [n, reward] of Object.entries(ASCENT.mastery[key])) {
        if (mastery(row).level >= +n && earnItem(s, reward, now, gained)) add(s, 'coins', E.masteryCoins);
      }
      if (start[key] !== undefined) gained.masteryLevels[key] = [start[key], mastery(row).level];
    }
  }
  const shopCatalog = Object.values(items).filter(item => item.price > 0 && item.source === 'Negozio');
  function shop(s) {
    const tick = s.ascent.latestDay, monday = week(tick);
    const rotate = (at, count) => rotation(shopCatalog, at, count).map(item => item.id);
    return {featured: rotate(Math.floor(monday / 7) * 11 + 12, 4), daily: rotate(tick * 7, 6),
      weekly: rotate(Math.floor(monday / 7) * 13 + 19, 8), seasonal: active(s)?.shop || []};
  }
  function offer(s, key) {
    const set = ASCENT.sets.find(row => row.id === key);
    if (set) {
      const contents = set.members.filter(item => !own(s.ascent.owned, item));
      return {id: key, name: set.name, items: contents, price: Math.ceil(contents.reduce((n, item) => n + items[item].price, 0) * E.bundleRate)};
    }
    const item = items[key];
    if (!item || item.price <= 0 || !['Negozio', 'Negozio stagionale'].includes(item.source)) return null;
    if (item.source === 'Negozio stagionale' && !shop(s).seasonal.includes(key)) return null;
    const contents = own(s.ascent.owned, key) ? [] : [key];
    const current = shop(s);
    const rate = current.weekly.includes(key) ? E.weeklyRate : current.daily.includes(key) ? E.dailyRate : 1;
    return {id: key, name: item.name, items: contents, price: Math.ceil(item.price * rate)};
  }
  function buy(s, key, expected, now, gained) {
    const quote = offer(s, key);
    if (!quote?.items.length || quote.price !== expected || s.coins < quote.price) return false;
    for (const item of quote.items) earnItem(s, item, now, gained);
    s.coins -= quote.price;
    s.ascent.purchases = [{id: key, price: quote.price, date: now}, ...s.ascent.purchases].slice(0, 100);
    return true;
  }
  function buyPremium(s, season, now) {
    const entry = s.ascent.season[season.id];
    if (active(s)?.id !== season.id || !entry || entry.premium || s.coins < season.premium) return false;
    s.coins -= season.premium;
    entry.premium = true;
    s.ascent.purchases = [{id: season.id, price: season.premium, date: now}, ...s.ascent.purchases].slice(0, 100);
    return true;
  }
  function settlePractice(s, g) {
    const a = s.ascent, id = g.ascentJournal.id;
    if (a.settled.includes(id)) return false;
    mergeStats(a.modes[g.mode], {...g.ascentJournal.stats, ...g.tally,
      sessions: 1, duration: Math.floor(g.time), travel: Math.floor(g.traveled)});
    a.settled = [id, ...a.settled].slice(0, E.historyLimit * 2);
    return true;
  }
  function settle(s, g, complete, now, gained) {
    const a = s.ascent, p = g.player, journal = g.ascentJournal, current = active(s), season = current && ensureSeason(a, current);
    if (a.settled.includes(journal.id)) return null;
    if (g.customMap || g.mode === 'creative' || g.mode === 'training') return null;
    const win = complete && g.result?.win === true, rankBefore = rank(season?.points ?? a.stats.rankPoints ?? s.arena);
    const validRank = complete && g.mode === 'arena';
    const stats = {...g.tally, travel: Math.floor(g.traveled), vehicleTravel: Math.floor(journal.stats.vehicleTravel || 0),
      damage: Math.round(journal.stats.damage || 0), damageTaken: Math.round(journal.stats.damageTaken || 0),
      assists: journal.stats.assists || 0, deaths: journal.stats.deaths || 0, bosses: journal.stats.bosses || 0,
      longKills: journal.stats.longKills || 0, demolished: journal.stats.demolished || 0,
      shots: journal.stats.shots || 0, hits: journal.stats.hits || 0, duration: Math.floor(g.time),
      survival: Math.floor(journal.deathAt ?? g.time), games: +complete, sessions: 1, wins: +win, losses: +(complete && !win),
      abandoned: +!complete, rankSum: complete ? g.place : 0, topTen: +(complete && !g.sandbox && g.place <= 10),
      teamGames: +(complete && g.teamSize > 1), teamWins: +(win && g.teamSize > 1), rankedGames: +validRank};
    if (!complete && stats.duration < 45 && !stats.kills && !stats.contractsCompleted && !stats.damage && !journal.secrets.size && !journal.locations.size) return null;
    const newLocations = [...journal.locations].filter(place => !a.locations.includes(place));
    const newSecrets = [...journal.secrets].filter(secret => !a.secrets.includes(secret));
    a.locations.push(...newLocations);
    a.secrets.push(...newSecrets);
    const verified = {...stats, newLocations: newLocations.length, newSecrets: newSecrets.length};
    mergeStats(a.stats, verified);
    mergeStats(a.modes[g.mode], verified);
    mergeStats(s.stats, stats);
    advancePeriods(a, verified);
    for (const q of Object.values(s.quests)) mergeStats(q.values, stats);
    if (season) mergeStats(season.stats, verified);
    if (complete) s.best = s.best ? Math.min(s.best, g.place) : g.place;
    const before = career(s).level, diff = severityLabels[journal.difficulty] || 1;
    const performance = E.xp;
    const placementRatio = clamp(1 - ((g.place || 1) - 1) / Math.max(1, Math.ceil(g.total / g.teamSize) - 1), 0, 1);
    const placing = complete ? Math.ceil(115 * placementRatio ** 2) : 0;
    gained.xp = {
      Partecipazione: complete ? performance.match : 0, Sopravvivenza: Math.floor(Math.min(600, stats.survival) * performance.survival * (complete ? 1 : .35)),
      Eliminazioni: Math.min(25, stats.kills) * performance.kill, Assist: Math.min(12, stats.assists) * performance.assist,
      Danni: Math.floor(Math.min(4500, stats.damage) * performance.damage), Vittoria: win ? performance.win : 0,
      Piazzamento: placing, Rianimazioni: Math.min(4, stats.revives) * performance.revive, Operazioni: g.operations.xp,
      Boss: Math.min(3, stats.bosses) * performance.boss, Esplorazione: newLocations.length * performance.visit,
      Segreti: newSecrets.length * performance.secret, Competizione: validRank && g.place <= 10 ? performance.ranked : 0
    };
    add(s, 'coins', Math.min(E.matchGoldLimit, p.gold) + (complete ? E.matchCoins.complete : 0) + (win ? E.matchCoins.win : 0));
    a.stats.killRecord = Math.max(a.stats.killRecord || 0, stats.kills);
    a.stats.streakRecord = Math.max(a.stats.streakRecord || 0, journal.bestStreak);
    if (complete) {
      a.stats.winStreak = win ? (a.stats.winStreak || 0) + 1 : 0;
      a.stats.bestWinStreak = Math.max(a.stats.winStreak, a.stats.bestWinStreak || 0);
    }
    const initialMastery = {};
    gained.masteryLevels = {};
    for (const [key, w] of Object.entries(journal.weapons)) {
      const row = a.mastery[key] ||= {};
      initialMastery[key] = mastery(row).level;
      const xp = Math.floor(Math.min(50, w.hits || 0) * E.mastery.hit + Math.min(2500, w.damage || 0) * E.mastery.damage +
        Math.min(20, w.kills || 0) * E.mastery.kill + Math.min(240, w.use || 0) * (w.hits ? E.mastery.use : 0));
      mergeStats(row, Object.fromEntries(Object.entries(w).filter(([k]) => k !== 'killStreak' && k !== 'streak')));
      if (win && w.kills) add(row, 'wins', 1);
      row.record = Math.max(row.record || 0, w.kills || 0);
      row.killStreak = Math.max(row.killStreak || 0, w.killStreak || 0);
      add(row, 'xp', xp);
      add(gained.mastery, key, xp);
    }
    reputation(s, {
      kairon: Math.min(3, stats.contractsCompleted) * 125 + Math.min(3, stats.bosses) * 60,
      spectres: newSecrets.length * 140 + newLocations.length * 30 + Math.min(6, journal.secrets.size) * 12,
      guardians: Math.min(10, stats.chests) * 20 + Math.min(4, stats.revives) * 105 + Math.min(4, newLocations.length) * 20
    }, now, gained);
    const points = season?.points ?? a.stats.rankPoints ?? s.arena;
    let delta = 0;
    if (validRank) {
      const rules = E.ranked;
      const placement = 1 - (g.place - 1) / Math.max(1, g.total - 1);
      const score = Math.round(rules.performance * placement ** 2 - rules.placementCost * (1 - placement) +
        diff * (Math.min(10, stats.kills) * rules.kill + Math.min(5, stats.assists) * rules.assist +
        Math.min(10, stats.damage / rules.damage)) + (win ? rules.win : 0) - rankBefore * rules.tierCost);
      const after = Math.max(0, points + score);
      delta = after - points;
      s.arena = Math.max(0, s.arena + delta);
      a.stats.rankPoints = after;
      a.stats.rankBest = Math.max(a.stats.rankBest || s.arena, after);
      if (season) {
        season.points = after;
        season.best = Math.max(season.best, after);
        rankRewards(s, season.best, now, gained);
      } else rankRewards(s, a.stats.rankBest, now, gained);
    }
    completeMissions(s, now, gained);
    finishMastery(s, initialMastery, now, gained);
    const passBefore = season ? seasonProgress(current, season).level : 0;
    refreshRewards(s, before, now, gained);
    const baseXP = Object.values(gained.xp).reduce((sum, n) => sum + n, 0);
    const medalXP = () => Math.min(8, gained.medals.length) * performance.medal;
    let bonus = medalXP();
    careerXP(s, baseXP + bonus);
    refreshRewards(s, before, now, gained);
    while (medalXP() > bonus) {
      const currentLevel = career(s).level;
      const next = medalXP();
      careerXP(s, next - bonus);
      bonus = next;
      refreshRewards(s, currentLevel, now, gained);
    }
    add(gained.xp, 'Imprese e medaglie', bonus);
    const totalXP = baseXP + bonus;
    gained.career = [before, career(s).level];
    gained.pass = [passBefore, season ? seasonProgress(current, season).level : 0];
    gained.rank = [rankBefore, rank(points + delta)];
    gained.totalXP = totalXP;
    gained.delta = delta;
    gained.stats = stats;
    gained.coins = s.coins - gained.startCoins;
    a.settled = [journal.id, ...a.settled].slice(0, E.historyLimit * 2);
    a.history = [{id: journal.id, date: now, mode: g.mode, season: current?.id || '', completed: complete,
      difficulty: journal.difficulty, win, delta, rank: complete ? g.place : 0, replay: g.recorder?.replay.id || '',
      identity: {prestige: a.prestige, title: equipped(s, 'title')?.id || ''},
      stats, xp: gained.xp, mastery: gained.mastery, medals: gained.medals, missions: gained.missions, coins: gained.coins}, ...a.history].slice(0, E.historyLimit);
    return gained;
  }
  return {normalize, normalizeLockerFilters, normalizeIdentity, refresh, equipped, equipItem, applyPreset, earnItem, slotFor, career, mastery,
    factionLevel, active, seasonById, seasonProgress, rank, medalValue, missions, week, shop, offer, buy, buyPremium,
    claimPass, passRewards, claimLegacy, legacyGift, raisePrestige, refreshRewards, careerXP, changes, settle, settlePractice,
    periodValues, masteryChallenge, severityLabels};
})();
