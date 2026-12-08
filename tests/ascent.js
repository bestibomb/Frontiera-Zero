(async () => {
  const cases = [];
  const check = (condition, detail) => { if (!condition) throw new Error(detail); };
  const test = async (name, execute) => {
    try { await execute(); cases.push({name}); }
    catch (error) { cases.push({name, error: error.stack || String(error)}); }
  };
  const store = () => {
    const data = new Map();
    return {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)};
  };
  const fixed = Date.UTC(2026, 11, 8, 10);
  const old = ASCENT.seasons[0], next = ASCENT.seasons[1];
  function stateAt(time, raw = {}) {
    const s = normalizeProfile(raw);
    s.ascent = Ascent.normalize(raw.ascent, s, time, Object.keys(raw).length > 0);
    return s;
  }
  function press(key) {
    const control = document.querySelector('[data-action="' + key + '"]');
    check(control && !control.disabled, 'Azione assente o disabilitata: ' + key);
    control.click();
  }
  function filter(key, value) {
    const control = document.querySelector('[data-ascent-filter="' + key + '"]');
    check(control, 'Filtro assente: ' + key);
    control.value = value;
    control.dispatchEvent(new Event('change', {bubbles: true}));
  }
  function withProfile(run) {
    const previous = profile.s;
    const savedConfirm = window.confirm, savedPrompt = window.prompt;
    window.confirm = () => true;
    try {
      check(profile.replace(normalizeProfile({coins: 10000})), 'Profilo temporaneo non salvato');
      return run();
    } finally {
      if (game) leaveGame();
      window.confirm = savedConfirm;
      window.prompt = savedPrompt;
      closeDialog();
      check(profile.replace(previous), 'Profilo temporaneo non ripristinato');
    }
  }

  await test('Ascesa · cataloghi e ricompense configurate', () => {
    const expected = ['Ranger Zero', 'Segnale Kairon', 'Lama Quantica', 'Impulso Dimensionale', 'Ali Dimensionali',
      'Operatore Neon', 'Reattore Zero', 'Frattura Instabile', 'Spettro', 'Singolarità', 'Comandante Kairon'];
    check(ASCENT.medals.length >= 60 && ASCENT.prestige.length === 10 && ASCENT.sets.length === 10 && ASCENT.ranks.length === 18, 'Dimensione cataloghi');
    check(Object.values(ASCENT.items).filter(i => i.cat === 'title').length >= 40, 'Titoli insufficienti');
    for (const season of ASCENT.seasons) {
      check(season.tracks.length === 150 && season.start < season.end, 'Stagione non valida');
      for (const [i, row] of season.tracks.entries()) {
        check(row.level === i + 1 && row.premium && (i >= 100 || row.free), 'Livello di pass incompleto');
        for (const reward of [row.free, row.premium].filter(Boolean)) check(reward.coins > 0 || ASCENT.items[reward.item], 'Ricompensa non definita');
      }
    }
    for (const [i, level] of [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].entries()) {
      const row = old.tracks[level - 1];
      check([row.free, row.premium].some(r => ASCENT.items[r?.item]?.name === expected[i]), 'Traguardo stagionale assente al ' + level);
    }
    for (const row of ASCENT.sets) check(row.members.length === 8 && row.members.every(key => ASCENT.items[key]?.set === row.id), 'Set incompleto');
    for (const weapon of Object.keys(WEAPONS)) check(Object.keys(ASCENT.mastery[weapon]).length === 10, 'Maestria incompleta');
    check(new Set(ASCENT.medals.map(m => m.id)).size === ASCENT.medals.length, 'ID medaglia duplicato');
  });

  await test('Ascesa · salvataggio vuoto, schema 2 e archivio storico', () => {
    const blank = new Profile(store());
    check(blank.level === 1 && blank.s.coins === 0 && !blank.s.ascent.history.length && blank.s.ascent.legacyLevel === 0, 'Profilo vuoto');
    const storage = store(), today = periods()[0];
    const raw = JSON.stringify({format: 'frontiera-zero-profile', version: 2, data: {xp: 2400, coins: 777, arena: 200,
      owned: {skin: [0, 3]}, equip: {skin: 3}, claims: {2: true}, stats: {kills: 10}, quests: {0: {key: today, values: {kills: 2}, claimed: {}}}, settings: {mode: 'duo'}}});
    storage.setItem(PROFILE_KEY, raw);
    const migrated = new Profile(storage);
    check(migrated.level === 9 && migrated.s.xp === 2400 && migrated.s.coins === 777 && migrated.s.arena === 200, 'Carriera legacy alterata');
    check(migrated.s.ascent.legacyLevel === 9 && migrated.s.claims[2] && migrated.s.quests[0].values.kills === 2, 'Pass o incarico legacy perso');
    check(Ascent.equipped(migrated.s, 'skin').id === 'classic-skin-3' && migrated.status.mode === 'duo', 'Cosmetico o impostazione persa');
    check(storage.getItem(PROFILE_MIGRATION_BACKUP) === raw && storage.getItem(PROFILE_BACKUP) === raw, 'Backup originale mancante');
    check(!Ascent.claimLegacy(migrated.s, 2) && Ascent.claimLegacy(migrated.s, 3) && migrated.s.coins === 797, 'Riscossione legacy errata');
    const corrupt = normalizeProfile({ascent: {xp: -20, prestige: 99, owned: {'classic-skin-1': -1}, equip: {skin: 'foobarbaz'}}});
    check(corrupt.ascent.xp === 0 && corrupt.ascent.prestige === 10 && !Ascent.equipped(corrupt, 'skin'), 'Validazione schema 3');
  });

  await test('Ascesa · Premium retroattivo, ricompense 101–150 e doppia riscossione', () => {
    const s = stateAt(fixed, {coins: 3000}), entry = s.ascent.season[old.id], log = Ascent.changes();
    entry.xp = 1e6;
    check(Ascent.seasonProgress(old, entry).level === 150, 'Livello massimo del pass errato');
    check(!Ascent.claimPass(s, old, 'premium-100', fixed, log), 'Premium riscattato gratis');
    check(Ascent.claimPass(s, old, 'free-1', fixed, log) && !Ascent.claimPass(s, old, 'free-1', fixed, log), 'Pass duplicabile');
    check(Ascent.buyPremium(s, old, fixed) && !Ascent.buyPremium(s, old, fixed), 'Attivazione Premium');
    check(Ascent.passRewards(old, entry).length === 249, 'Premi arretrati mancanti');
    check(Ascent.claimPass(s, old, 'all', fixed, log) && !Ascent.claimPass(s, old, 'all', fixed, log), 'Riscossione cumulativa');
    check(log.items.includes('s02-100') && log.items.includes('s02-150') && Object.keys(entry.claims).length === 250, 'Bonus o ricompense mancanti');
    const loaded = decodeProfile(profile.encode(s));
    check(loaded.ascent.season[old.id].claims['premium-150'] && !Ascent.passRewards(old, loaded.ascent.season[old.id]).length, 'Ricaricamento riapre il premio');
  });

  await test('Ascesa · cambio stagione, arretrati e orologio arretrato', () => {
    const s = stateAt(fixed, {coins: 2000});
    const entry = s.ascent.season[old.id];
    entry.xp = 2000;
    entry.stats.damage = 600;
    Ascent.refresh(s, old.end);
    check(Ascent.active(s) === next && s.ascent.season[next.id].xp === 0 && s.ascent.season[next.id].points === 0, 'Pass successivo non inizializzato');
    check(entry.stats.damage === 600 && Ascent.claimPass(s, old, 'free-1', old.end, Ascent.changes()), 'Arretrati persi al rinnovo');
    check(!Ascent.buyPremium(s, old, old.end), 'Vecchio Premium ancora acquistabile');
    check(Ascent.missions(s).filter(m => m.kind === 'season').every(m => m.id.startsWith(next.id)), 'Missioni fuori stagione');
    Ascent.refresh(s, fixed);
    check(Ascent.active(s) === next && s.ascent.latestDay === old.end / ASCENT.day, 'Arretramento del periodo');
  });

  await test('Ascesa · dieci prestigi, conservazione e PE Leggenda', () => {
    const s = stateAt(fixed, {coins: 4000, xp: 29700, stats: {kills: 12}}), initialPass = s.ascent.season[old.id];
    initialPass.xp = 2000;
    s.ascent.reputation.kairon = 300;
    s.ascent.mastery.rifle = {xp: 800, kills: 12};
    for (let i = 1; i <= 10; i++) {
      if (i > 1) Ascent.careerXP(s, 1e6);
      check(Ascent.career(s).level === 100, 'Cap carriera');
      const seasonalXP = initialPass.xp;
      check(Ascent.raisePrestige(s, fixed, Ascent.changes()) && initialPass.xp === seasonalXP, 'Prestigio non raggiunto o pass alterato');
      check(Ascent.career(s).level === 1 && s.ascent.prestige === i && s.ascent.owned['prestige-title-' + i], 'Prestigio incompleto');
    }
    const last = s.ascent.legend;
    Ascent.careerXP(s, 1e6);
    check(s.ascent.legend > last && !Ascent.raisePrestige(s, fixed, Ascent.changes()), 'Progressione oltre il decimo prestigio');
    check(s.coins >= 4000 && s.stats.kills === 12 && s.ascent.mastery.rifle.kills === 12 &&
      s.ascent.reputation.kairon === 300 && initialPass.xp > 2000, 'Dati cancellati dal prestigio');
  });

  await test('Ascesa · negozio, pacchetto parziale, soglie e rotazioni', () => {
    const s = stateAt(fixed), key = ASCENT.sets[0].members[0], result = Ascent.changes();
    const item = Ascent.offer(s, key), start = Ascent.offer(s, 'kairon');
    check(!Ascent.buy(s, key, item.price, fixed, result) && !Ascent.buyPremium(s, old, fixed), 'Saldo insufficiente accettato');
    s.coins = 4000;
    check(Ascent.buy(s, key, item.price, fixed, result) && !Ascent.buy(s, key, item.price, fixed, result), 'Doppio acquisto');
    const adjusted = Ascent.offer(s, 'kairon');
    check(adjusted.price < start.price && adjusted.items.length === 7, 'Pacchetto non ricalcolato');
    check(!Ascent.buy(s, 'kairon', start.price, fixed, result) && Ascent.buy(s, 'kairon', adjusted.price, fixed, result), 'Preventivo obsoleto accettato');
    const balance = s.coins;
    Ascent.refreshRewards(s, 1, fixed, result);
    check(s.ascent.collections.kairon === 4 && s.ascent.owned['kairon-trophy'] && s.coins > balance, 'Collezione senza traguardi');
    const final = s.coins;
    Ascent.refreshRewards(s, 1, fixed, result);
    check(s.coins === final, 'Traguardi collezione o medaglia duplicati');
    const rotation = Ascent.shop(s);
    Ascent.refresh(s, fixed + 3600000);
    check(JSON.stringify(Ascent.shop(s)) === JSON.stringify(rotation), 'Rotazione instabile nella stessa giornata');
    Ascent.refresh(s, fixed + ASCENT.day);
    check(JSON.stringify(Ascent.shop(s).daily) !== JSON.stringify(rotation.daily) &&
      JSON.stringify(Ascent.shop(s).weekly) === JSON.stringify(rotation.weekly), 'Cambio della rotazione');
  });

  await test('Ascesa · scrittura fallita, ricaricamento e schede concorrenti', () => {
    const storage = store(), p = new Profile(storage);
    p.s.coins = 5000;
    check(p.save(), 'Fixture senza persistenza');
    const quote = Ascent.offer(p.s, 'kairon-skin');
    const buy = (s, gained, now) => Ascent.buy(s, quote.id, quote.price, now, gained);
    const write = storage.setItem;
    storage.setItem = (k, v) => { if (k === PROFILE_KEY) throw new Error('Quota'); write(k, v); };
    check(!p.transact(buy) && p.s.coins === 5000 && !p.s.ascent.owned[quote.id], 'Acquisto parziale dopo errore');
    storage.setItem = write;
    const concurrent = new Profile(storage);
    check(p.transact(buy) && !concurrent.transact(buy), 'Scheda obsoleta ha sovrascritto la transazione');
    const refresh = new Profile(storage);
    check(refresh.s.coins === 5000 - quote.price && refresh.s.ascent.owned[quote.id] && !refresh.transact(buy), 'Ricaricamento non idempotente');
  });

  await test('Ascesa · colpi, assist, boss, medaglie e riepilogo persistente', () => withProfile(() => {
    const g = new Game('duo'), p = g.player, mate = g.actors.find(a => !a.player && a.team === p.team);
    const [target, boss] = g.actors.filter(a => a.team !== p.team).slice(0, 2);
    const at = {x: 9450, y: 4950, state: 'ground', shield: 0, protect: 0, down: 0};
    for (const actor of [p, mate, target, boss]) Object.assign(actor, at, {hp: 100});
    g.testing = true;
    g.time = 175;
    boss.boss = true;
    const trigger = g.ascentJournal.fire(p, 'shotgun');
    g.damage(target, 25, p, false, trigger);
    g.damage(boss, 25, p, false, trigger);
    check(g.ascentJournal.stats.hits === 1 && g.ascentJournal.stats.damage === 50, 'Precisione oltre un colpo per sparo');
    g.eliminate(target, mate);
    g.eliminate(boss, p, trigger);
    check(g.ascentJournal.stats.assists === 1 && g.ascentJournal.stats.bosses === 1, 'Assist o boss non registrato');
    g.traveled = 800;
    g.count('chests', 5);
    g.count('contractsCompleted', 1);
    g.ascentJournal.secrets.add('Archivio dei test');
    g.ascentJournal.locations.add('SELVA DI GIADA');
    g.finish(true, 'Fine test con telemetria');
    check(g.reward.xp > 350 && g.reward.breakdown.Assist > 0 && g.reward.breakdown.Boss > 0 && g.reward.breakdown.Segreti > 0, 'Dettaglio PE mancante');
    check(g.reward.medals.includes('medal-kills-1') && g.reward.reputation.kairon > 0 && g.reward.mastery.shotgun > 0, 'Ricompense collegate assenti');
    const settled = profile.s.ascent.history[0], restored = decodeProfile(profile.encode()).ascent.history[0];
    check(settled.id === g.ascentJournal.id && restored.stats.assists === 1 && restored.xp['Imprese e medaglie'] > 0, 'Riepilogo non persistito');
    const balance = profile.s.coins;
    g.bank(true);
    check(profile.s.coins === balance && profile.s.ascent.history.length === 1, 'Partita registrata due volte');
  }));

  await test('Ascesa · Arena, perdita punti e isolamento dei laboratori', () => withProfile(() => {
    const win = new Game('arena');
    win.testing = true;
    win.time = 200;
    win.count('kills', 8);
    win.finish(true, 'Vittoria Arena');
    check(win.reward.delta > 0 && Ascent.rank(profile.s.arena) >= 1, 'Promozione Arena assente');
    const loss = new Game('arena');
    loss.testing = true;
    loss.place = loss.total;
    loss.time = 75;
    loss.finish(false, 'Sconfitta Arena');
    check(loss.reward.delta < 0 && profile.s.ascent.modes.arena.games === 2, 'Retrocessione o modalità non tracciata');
    const previous = profile.s.coins;
    for (const mode of ['training', 'creative', 'custom']) {
      const match = new Game(mode);
      match.testing = true;
      match.finish(true, 'Prova');
      check(match.reward.xp === 0 && profile.s.coins === previous, 'Progressione di prova in ' + mode);
    }
    const training = new Game('training');
    training.time = 60;
    training.bank();
    check(profile.s.ascent.modes.training.duration === 60 && profile.s.coins === previous, 'Statistica del poligono o isolamento non conservati');
  }));

  await test('Ascesa · missioni maturate una sola volta e scadenza UTC', () => withProfile(() => {
    const tick = profile.s.ascent.latestDay;
    const [m] = Ascent.missions(profile.s).filter(m => m.kind === 'daily');
    const g = new Game('solo');
    g.testing = true;
    g.time = 100;
    check(profile.transact(s => {
      s.ascent.daily = {tick, values: {[m.key]: m.goal}};
      return true;
    }), 'Impossibile impostare la missione');
    g.finish(true, 'Missione raggiunta');
    check(profile.s.ascent.missions[m.id] && g.reward.missions.includes(m.name), 'Missione non assegnata');
    const another = new Game('solo');
    another.testing = true;
    another.finish(true, 'Partita seguente');
    check(!another.reward.missions.includes(m.name), 'Ricompensa missione duplicata');
    const s = structuredClone(profile.s);
    Ascent.refresh(s, (tick + 1) * ASCENT.day);
    check(!Ascent.missions(s).some(row => row.id === m.id), 'Missione scaduta ancora presente');
  }));

  await test('Ascesa · armadietto, venti preset e anteprime', () => withProfile(() => {
    check(profile.transact((s, gained, now) => Ascent.earnItem(s, 's02-60', now, gained)), 'Oggetto test non assegnato');
    press('locker');
    filter('locker-cat', 'bag');
    press('asc-locker-select:s02-60');
    press('asc-equip:s02-60');
    press('asc-favorite:s02-60');
    filter('locker-only', 'favorites');
    check($('ascent-locker-items').textContent.includes('Reattore Zero'), 'Cosmetico equipaggiato o preferito assente');
    press('asc-presets');
    window.prompt = () => 'Preset QA';
    press('asc-preset-new');
    const main = profile.s.ascent.presets[0];
    const setState = profile.transact(s => {
      Ascent.applyPreset(s, {});
      return true;
    });
    check(setState && !Ascent.equipped(profile.s, 'bag'), 'Rimozione equipaggiamento');
    press('asc-preset-use:' + main.id);
    check(Ascent.equipped(profile.s, 'bag').id === 's02-60', 'Preset non ripristinato');
    for (let i = 1; i < 20; i++) press('asc-preset-copy:' + main.id);
    check(profile.s.ascent.presets.length === 20 && document.querySelector('[data-action=asc-preset-new]').disabled, 'Limite preset');
    const target = profile.s.ascent.presets.at(-1);
    window.prompt = () => 'Assetto da campo';
    press('asc-preset-rename:' + target.id);
    check(profile.s.ascent.presets.at(-1).name === 'Assetto da campo', 'Rinomina non salvata');
    press('asc-preset-delete:' + target.id);
    press('asc-preset-random');
    check(profile.s.ascent.presets.length === 19 && decodeProfile(profile.encode()).ascent.lockerFilters.only === 'favorites', 'Preset o filtri non persistono');
  }));

  await test('Ascesa · navigazione, acquisto da interfaccia e cosmetici in partita', () => withProfile(() => {
    for (const view of ['career', 'pass', 'shop', 'missions', 'factions', 'collections', 'mastery', 'ranked']) {
      press(view);
      check(!$('overlay').hidden && dialogView === view && $('dbody').textContent.length > 50, 'Pannello non aperto: ' + view);
    }
    press('career');
    for (const tab of ['stats', 'history', 'medals', 'records', 'archive', 'rank']) press('asc-career:' + tab);
    press('asc-career:profile');
    press('asc-identity');
    filter('identity-frame', 'double');
    filter('identity-effect', 'glow');
    check(profile.s.ascent.identity.frame === 'double' && profile.s.ascent.identity.effect === 'glow', 'Personalizzazione del banner non salvata');
    press('shop');
    press('asc-shop:effects');
    press('asc-quote:morrow-trail');
    press('asc-buy');
    check(profile.s.ascent.purchases[0].id === 'morrow-trail', 'Acquisto UI non registrato');
    check(profile.transact((s, log, now) => {
      for (const key of ['morrow-trail', 's02-20', 's02-30', 's02-40', 's02-50', 's02-60', 's02-70', 's02-90', 'mastery-pickaxe-10']) {
        Ascent.earnItem(s, key, now, log);
        Ascent.equipItem(s, key);
      }
      return true;
    }), 'Fixture cosmetica');
    press('close');
    press('play');
    const p = game.player;
    check(p.outfit.skin.id === 's02-50' && p.pickColor === ASCENT.items['s02-20'].colors[0] &&
      p.outfit.wraps.pickaxe.id === 'mastery-pickaxe-10' && p.outfit.trail.id === 'morrow-trail' &&
      p.outfit.elimination.id === 's02-30' && p.outfit.victory.id === 's02-90', 'Cosmetici non applicati alla partita');
    check(p.outfit.wraps.rifle.id === 's02-70' && p.glider && p.bag, 'Arma, deltaplano o zaino non applicati');
    cancelAnimationFrame(frameId);
    drawGame(game);
    const replayId = game.recorder.replay.id;
    game.time = 100;
    game.finish(true, 'Verifica riepilogo');
    check(document.querySelector('.ascent-victory') && $('dbody').textContent.includes('Progressione'), 'Riepilogo vittoria assente');
    press('asc-skip-effect');
    check(!document.querySelector('.ascent-victory'), 'Effetto non ignorabile');
    press('leave');
    press('career');
    press('asc-career:history');
    press('asc-replay:' + replayId);
    check(replayPlayer.item.id === replayId, 'Replay non accessibile dalla cronologia');
  }));
  return cases;
})()
