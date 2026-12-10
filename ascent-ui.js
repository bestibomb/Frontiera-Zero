/* La progressione usa il dialogo, l’audio e la gestione del focus della lobby. */
const AscentUI = (() => {
  const {economy: E, items, categories, medals, sets, ranks, factions, seasons} = ASCENT;
  const h = escapeHtml, italian = new Intl.NumberFormat('it-IT', {maximumFractionDigits: 0});
  const fmt = n => italian.format(n || 0);
  const pct = (n, d) => d > 0 ? fmt(100 * (n || 0) / d) + '%' : '—';
  const date = (n, utc = false) => n && n <= 8.64e15 ? new Date(n).toLocaleDateString('it-IT', utc ? {timeZone: 'UTC'} : {}) : '—';
  const itemName = key => items[key]?.name || seasons.find(s => s.id === key)?.name || sets.find(s => s.id === key)?.name || key;
  const owns = (a, key) => Object.hasOwn(a.owned, key);
  const control = (key, name, disabled = false, hot = false) => button(key, h(name), 'act' + (hot ? ' hot' : ''), disabled ? 'disabled' : '');
  const title = text => '<h3 class="titleline">' + h(text) + '</h3>';
  const empty = text => '<p class="ascent-empty">' + h(text) + '</p>';
  const select = (name, label, options, val) => '<label>' + h(label) + '<select data-ascent-filter="' + name + '">' +
    Object.entries(options).map(([k, v]) => '<option value="' + h(k) + '"' + (String(val) === k ? ' selected' : '') + '>' + h(v) + '</option>').join('') + '</select></label>';
  const row = (name, detail, action = '') => '<div class="ascent-row"><div><strong>' + h(name) + '</strong><small>' + h(detail) + '</small></div>' + action + '</div>';
  const progress = (name, n, max, caption = '') => '<div class="ascent-progress"><div class="spread"><strong>' + h(name) +
    '</strong><small>' + h(caption) + '</small></div><progress aria-label="' + h(name) + '" max="' + (max || 1) + '" value="' +
    (max ? clamp(n, 0, max) : 1) + '"></progress></div>';
  const grid = data => '<div class="ascent-values">' + data.map(([label, value]) => '<div><b>' + h(value) +
    '</b><small>' + h(label) + '</small></div>').join('') + '</div>';
  const nav = (commands, selected) => '<div class="tabs ascent-tabs">' + Object.entries(commands).map(([key, text]) =>
    button(key, h(text), 'pill' + (key === selected ? ' on' : ''), 'aria-pressed="' + (key === selected) + '"')).join('') + '</div>';
  const shade = item => '--a-tone:' + item.colors[0] + ';--a-accent:' + item.colors[1] + ';--a-base:' + item.colors[2];
  const mark = item => '<span aria-hidden="true" class="ascent-mark' + (item.animated ? ' animated' : '') + '" style="' + shade(item) + '">' + h(item.icon) + '</span>';
  const show = (view, name, body, kicker) => dialog(view, name, '<div class="ascent-panel">' + body + '</div>', kicker, true);
  let page = 1, seasonKey = '', careerTab = 'profile', shopTab = 'featured', missionTab = 'daily';
  let medalTab = 'all', weaponKey = 'rifle', chosen = '', setKey = '', orderQuote = null, previewFrom = 'pass';
  let lockerFilter = null;
  const historyFilters = {mode: 'all', result: 'all', period: 'all', season: 'all'};
  const withState = (fn, notice, redraw, rewards = false) => {
    const result = profile.transact((s, gained, now) => {
      const before = Ascent.career(s).level;
      if (!fn(s, now, gained)) return false;
      if (rewards) Ascent.refreshRewards(s, before, now, gained);
      return true;
    });
    if (result) {
      syncHome();
      if (notice) {
        const first = result.items[0] && itemName(result.items[0]);
        const note = typeof notice === 'function' ? notice(result) : notice;
        toast(note + (first ? ' · ' + first + (result.items.length > 1 ? ' e altri ' + (result.items.length - 1) : '') : ''));
        audio.play('reward');
      }
    }
    redraw?.();
    return result;
  };
  function identity(s, outfit = ascentOutfit(s)) {
    const banner = outfit.banner, emblem = outfit.emblem, prestige = ASCENT.prestige[s.ascent.prestige - 1];
    const appearance = outfit.identity || s.ascent.identity;
    return '<div class="ascent-identity" data-frame="' + appearance.frame + '" data-effect="' + appearance.effect +
      '" style="' + (banner ? shade(banner) + ';' : '') + (appearance.color ? '--a-tone:' + appearance.color : '') + '">' +
      (emblem ? mark(emblem) : '<span class="ascent-mark"><i data-icon="user"></i></span>') +
      '<div><strong>' + h(outfit.title?.name || 'Recluta') + '</strong><small>Livello ' + Ascent.career(s).level +
      (prestige ? ' · Prestigio ' + prestige.roman + ' · ' + h(prestige.name) : '') + '</small></div></div>';
  }
  function home(s) {
    const season = Ascent.active(s), pass = season && Ascent.seasonProgress(season, s.ascent.season[season.id]);
    const level = Ascent.career(s), prestige = ASCENT.prestige[s.ascent.prestige - 1], outfit = ascentOutfit(s);
    $('headLevel').textContent = 'LIV. ' + level.level + (prestige ? ' · P' + prestige.roman : '');
    $('homeTitle').textContent = outfit.title?.name || 'Recluta';
    $('homeEmblem').innerHTML = outfit.emblem ? mark(outfit.emblem) : '<i data-icon="user"></i>';
    icons($('homeEmblem'));
    const chip = $('homeTitle').closest('button');
    chip.classList.toggle('with-banner', !!(outfit.banner || outfit.identity?.color));
    chip.style.setProperty('--a-tone', outfit.identity?.color || outfit.banner?.colors[0] || '');
    $('headLevel').title = level.goal ? fmt(level.goal - level.value) + ' PE al livello successivo' : 'Livello massimo';
    $('homeSeason').textContent = season ? season.name : 'Intervallo stagionale';
    $('homeSeason').style.background = season?.colors[1] || '';
    $('cardpass').textContent = pass ? 'Livello ' + pass.level + ' / ' + (pass.level > 100 ? pass.max : Math.min(100, pass.max)) : 'Archivio delle stagioni';
    $('xpbar').style.width = (pass?.ratio || 0) * 100 + '%';
    const daily = Ascent.missions(s).filter(m => m.kind === 'daily');
    $('cardmission').textContent = daily.filter(m => m.value >= m.goal).length + ' / ' + daily.length + ' giornaliere';
    $('cardskin').textContent = outfit.skin?.name || COS.skin[0][0];
  }
  function rewardMarkup(reward) {
    if (!reward) return '<small>—</small>';
    if (reward.coins) return '<strong class="ascent-coins">+' + fmt(reward.coins) + ' monete</strong>';
    const item = items[reward.item];
    return '<button class="ascent-mini-item" data-action="asc-preview:pass:' + item.id + '" title="Anteprima">' + mark(item) +
      '<span><strong>' + h(item.name) + '</strong><small style="color:' + RC[item.rarity] + '">' + h(categories[item.cat]) + '</small></span></button>';
  }
  function passView() {
    profile.refresh();
    const s = profile.s, a = s.ascent, current = Ascent.active(s);
    const available = seasons.filter(row => a.season[row.id]);
    if (a.legacyLevel) available.unshift({id: 'legacy', name: 'Stagione 01 — Frontiera Zero'});
    if (!available.some(row => row.id === seasonKey)) seasonKey = current?.id || available.at(-1)?.id || '';
    let body = available.length ? '<div class="ascent-filter">' + select('season', 'Stagione', Object.fromEntries(available.map(row => [row.id, row.name])), seasonKey) + '</div>' : '';
    if (!seasonKey) return show('pass', 'Pass battaglia', body + empty('Nessuna stagione disponibile per la data del dispositivo.'), 'STAGIONI');
    if (seasonKey === 'legacy') {
      const left = Array.from({length: a.legacyLevel}, (_, i) => i + 1).filter(n => !s.claims[n]);
      body += row('Pass originale · livello ' + a.legacyLevel, left.length + ' ricompense maturate', control('asc-legacy:all', 'Riscuoti tutte', !left.length, true));
      body += left.map(n => row('Livello ' + n, fmt(Ascent.legacyGift(n)) + ' monete', control('asc-legacy:' + n, 'Riscuoti'))).join('');
      return show('pass', 'Archivio del pass', body, 'STAGIONE 01');
    }
    const season = Ascent.seasonById(seasonKey), ent = a.season[seasonKey], level = Ascent.seasonProgress(season, ent);
    const windows = Object.fromEntries(Array.from({length: Math.ceil(season.tracks.length / 10)}, (_, i) =>
      [i * 10 + 1, (i >= 10 ? 'Bonus · ' : '') + (i * 10 + 1) + '–' + Math.min(i * 10 + 10, season.tracks.length)]));
    if (!Object.hasOwn(windows, page)) page = 1;
    body += '<div class="ascent-filter">' + select('pass-page', 'Livelli', windows, page) + '</div>';
    const claimable = new Set(Ascent.passRewards(season, ent).map(r => r.key));
    const remaining = Math.max(0, Math.ceil((season.end - Math.max(Date.now(), a.latestDay * ASCENT.day)) / ASCENT.day));
    body += '<div class="ascent-hero" style="' + shade(season) + '"><h3>' + h(season.theme) + '</h3><p>' + h(season.description) + '</p><small>' +
      (current?.id === seasonKey ? 'Termina il ' + date(season.end, true) + ' · ' + remaining + ' giorni' : 'Stagione archiviata · ' + date(season.end)) +
      '</small>' + progress('Livello ' + level.level, level.value, level.goal, level.goal ? fmt(level.goal - level.value) + ' PE stagionali al prossimo livello' : 'Traguardo raggiunto') + '</div>';
    body += '<div class="row opts">' + control('asc-pass-claim:all', 'Riscuoti tutte (' + claimable.size + ')', !claimable.size, true) +
      (ent.premium ? '<strong>Premium attivo</strong>' : control('asc-premium', 'Premium · ' + fmt(season.premium) + ' monete', current?.id !== seasonKey)) + '</div>';
    const last = season.tracks.length, windowStart = Math.min(Math.floor((last - 1) / 10) * 10 + 1, page);
    body += '<div class="ascent-track" aria-label="Ricompense stagionali"><div class="ascent-track-head"><span>Liv.</span><span>Gratuito</span><span>Premium</span></div>';
    for (const track of season.tracks.slice(windowStart - 1, windowStart + 9)) {
      body += '<div class="ascent-track-row"><span class="ascent-track-level">' + track.level + '</span>' +
        ['free', 'premium'].map(lane => {
          const reward = track[lane], key = lane + '-' + track.level;
          const state = ent.claims[key] ? 'Riscossa' : track.level > level.level ? 'Livello bloccato' : !claimable.has(key) ? 'Richiede Premium' : '';
          return '<div class="ascent-track-reward">' + rewardMarkup(reward) + (reward ?
            (state ? '<small class="soft">' + h(state) + '</small>' : control('asc-pass-claim:' + key, 'Riscuoti', false, true)) : '') + '</div>';
        }).join('') + '</div>';
    }
    body += '</div><div class="spread opts">' + control('asc-pass-prev', 'Precedenti', windowStart <= 1) + '<small>' + windowStart +
      '–' + Math.min(last, windowStart + 9) + ' / ' + last + '</small>' + control('asc-pass-next', 'Successivi', windowStart + 10 > last) + '</div>';
    return show('pass', 'Pass battaglia', body, season.name);
  }
  function artwork(c, w, h, color, accent, base, t = 0) {
    const gradient = c.createLinearGradient(0, h, w, 0);
    gradient.addColorStop(0, '#0b111c');
    gradient.addColorStop(.52, base);
    gradient.addColorStop(1, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    const size = Math.min(w, h);
    c.save();
    c.translate(w * .5, h * .47);
    c.rotate(-.27 + t * .025);
    for (let i = 1; i < 5; i++) {
      const r = size * (.14 + i * .092);
      c.globalAlpha = .45 - i * .065;
      c.strokeStyle = i % 2 ? accent : color;
      c.lineWidth = i === 2 ? 3 : 1;
      c.strokeRect(-r, -r, 2 * r, 2 * r);
    }
    c.globalAlpha = .7;
    for (let i = 0; i < 17; i++) {
      c.fillStyle = i % 3 ? color : accent;
      c.fillRect(((i * 43) % 121 - 60) * size / 128, (((i * 27 - t * 14) % 117 + 117) % 117 - 58) * size / 128, 2, 2);
    }
    c.restore();
  }
  function cosmeticCanvas(item, outfit) {
    const canvas = $('ascent-preview'), ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const reduced = motionReduced();
    const draw = stamp => {
      if (!canvas.isConnected) return;
      const t = reduced ? 0 : stamp / 1000;
      const [color, accent, base] = item?.colors || ['#70c6c7', '#f7cb92', '#192b39'];
      artwork(ctx, w, h, color, accent, base, t);
      const palette = slot => (item?.cat === slot ? item : outfit[slot])?.colors[0] || COS[slot]?.[0]?.[1];
      if (!item || ['skin', 'bag', 'pick'].includes(item.cat)) {
        Art.avatar(ctx, w * .49, h * .49, h * .81, palette('skin'), t, palette('bag'), palette('pick'), palette('glider'));
      } else if (['wrap', 'glider', 'emote', 'trail'].includes(item.cat)) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(3.2, 3.2);
        if (item.cat === 'wrap') Art.weapon(ctx, item.weapon || 'rifle', 0, 0, 45, color);
        if (item.cat === 'glider') Art.glider(ctx, {x: 0, y: 8, angle: -Math.PI / 2, glider: color, outfit: {glider: item}}, t);
        if (item.cat === 'emote') Art.actor(ctx, {x: 0, y: 0, angle: 0, color: palette('skin'), emote: 1, outfit: {emote: item}, name: 'Recluta'}, t);
        if (item.cat === 'trail') for (let i = 0; i < 13; i++) {
          dot(ctx, i * 6 - 37, Math.sin(i / 2 - t * 5) * 7, 4 - i / 5, i % 2 ? color : accent);
        }
        ctx.restore();
      } else if (item.cat !== 'loading') {
        ctx.fillStyle = accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 ' + (item.cat === 'title' ? 22 : 52) + 'px "Segoe UI", sans-serif';
        ctx.fillText(item.cat === 'title' ? item.name : item.icon, w / 2, h / 2, w - 24);
      }
      if (!reduced) portraitFrame = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(portraitFrame);
    draw(0);
  }
  const canvas = () => '<canvas id="ascent-preview" width="360" height="270" aria-label="Anteprima cosmetica"></canvas>';
  function itemDetails(item, a, primary = '') {
    if (!item) return '<div class="ascent-preview-copy"><strong>Equipaggiamento attuale</strong></div>';
    const set = sets.find(row => row.id === item.set);
    const status = owns(a, item.id) ? (a.equip[Ascent.slotFor(item)] === item.id ? 'Equipaggiato' : 'Posseduto') : 'Da sbloccare';
    return '<div class="ascent-preview-copy"><div class="spread"><small style="color:' + RC[item.rarity] + '">' + h(RAR[item.rarity]) +
      '</small><small>' + h(status) + '</small></div><h3>' + h(item.name) + '</h3><p>' + h(item.description) +
      (item.weapon ? ' · ' + h(WEAPONS[item.weapon].name) : '') + '</p><small>' + h([set?.name, item.source].filter(Boolean).join(' · ')) +
      (item.variantOf ? ' · Variante di ' + h(itemName(item.variantOf)) : '') +
      (a.owned[item.id] > 0 ? ' · Dal ' + date(a.owned[item.id]) : '') + '</small>' + primary + '</div>';
  }
  function preview(key, origin) {
    const s = profile.s, item = items[key];
    if (!item) return;
    previewFrom = origin;
    const buttons = '<div class="row opts">' + control('asc-back-preview', 'Indietro') +
      (owns(s.ascent, key) ? control('asc-equip:' + key, s.ascent.equip[Ascent.slotFor(item)] === key ? 'Rimuovi' : 'Equipaggia', false, true) : '') + '</div>';
    show('ascent-preview', 'Anteprima', '<div class="ascent-split">' + canvas() + itemDetails(item, s.ascent, buttons) + '</div>', categories[item.cat]);
    cosmeticCanvas(item, ascentOutfit(s));
  }
  function lockerItems(f) {
    const a = profile.s.ascent, query = f.query.toLocaleLowerCase('it-IT');
    const order = f.order === 'rarity' ? (x, y) => y.rarity - x.rarity : f.order === 'recent' ?
      (x, y) => (a.owned[y.id] || 0) - (a.owned[x.id] || 0) : () => 0;
    return Object.values(items).filter(item => (f.cat === 'all' || item.cat === f.cat) &&
      (f.set === 'all' || item.set === f.set || sets.find(set => set.id === f.set)?.trophy === item.id) &&
      (f.rarity < 0 || item.rarity === f.rarity) && item.name.toLocaleLowerCase('it-IT').includes(query) &&
      (f.only === 'all' || (f.only === 'favorites' ? a.favorites.includes(item.id) : owns(a, item.id))))
      .sort((x, y) => order(x, y) || x.name.localeCompare(y.name, 'it'));
  }
  function itemTiles(rows, prefix) {
    const a = profile.s.ascent;
    return rows.map(item => '<button class="ascent-item' + (chosen === item.id ? ' on' : '') + '" data-action="' + prefix + item.id +
      '" style="--a-rarity:' + RC[item.rarity] + '">' + mark(item) + '<span><strong>' + h(item.name) + '</strong><small>' +
      h(categories[item.cat]) + '</small></span>' + (a.owned[item.id] && !a.seen.includes(item.id) ? '<span class="ascent-new">Nuovo</span>' : '') + '</button>').join('');
  }
  function updateLockerItems() {
    const el = $('ascent-locker-items');
    if (!el) return;
    const rows = lockerItems(lockerFilter);
    el.innerHTML = rows.length ? itemTiles(rows, 'asc-locker-select:') : empty('Nessun cosmetico corrisponde ai filtri.');
    $('ascent-locker-count').textContent = fmt(rows.length) + ' oggetti';
  }
  function locker() {
    const s = profile.s, a = s.ascent, f = lockerFilter ||= {...a.lockerFilters}, item = items[chosen];
    const equipped = item && a.equip[Ascent.slotFor(item)] === chosen, favorites = a.favorites.includes(chosen);
    const buttons = item && owns(a, chosen) ?
      '<div class="row opts">' + control('asc-equip:' + chosen, equipped ? 'Rimuovi' : 'Equipaggia', false, true) +
      control('asc-favorite:' + chosen, favorites ? 'Togli dai preferiti' : 'Aggiungi ai preferiti') + '</div>' : '';
    const filters = '<div class="ascent-filter"><label>Cerca<input type="search" maxlength="64" id="ascent-search" value="' + h(f.query) + '"></label>' +
      select('locker-cat', 'Categoria', {all: 'Tutte', ...categories}, f.cat) +
      select('locker-set', 'Collezione', {all: 'Tutte', ...Object.fromEntries(sets.map(set => [set.id, set.name]))}, f.set) +
      select('locker-rarity', 'Rarità', {'-1': 'Tutte', ...Object.fromEntries(RAR.map((rar, i) => [i, rar]))}, f.rarity) +
      select('locker-only', 'Stato', {owned: 'Posseduti', favorites: 'Preferiti', all: 'Tutti'}, f.only) +
      select('locker-order', 'Ordina', {recent: 'Acquisizione', name: 'Nome', rarity: 'Rarità'}, f.order) + '</div>';
    show('locker', 'Armadietto', filters + '<div class="ascent-split"><div class="ascent-preview">' + canvas() +
      itemDetails(item, a, buttons) + '<div class="row">' + control('asc-random-item', 'Equipaggia casuale', !lockerItems(f).some(i => owns(a, i.id))) +
      control('asc-presets', 'Preset (' + a.presets.length + '/' + E.presetLimit + ')') + '</div></div><div><small id="ascent-locker-count"></small>' +
      '<div id="ascent-locker-items" class="ascent-items"></div></div></div>', 'EQUIPAGGIAMENTO');
    updateLockerItems();
    cosmeticCanvas(item, ascentOutfit(s));
  }
  function presets() {
    const {presets} = profile.s.ascent;
    const body = '<div class="row">' + control('asc-preset-new', 'Salva equipaggiamento', presets.length >= E.presetLimit, true) +
      control('asc-preset-random', 'Preset casuale', !presets.length) + control('locker', 'Torna all’armadietto') + '</div>' +
      (presets.length ? presets.map(p => row(p.name, Object.keys(p.equip).length + ' cosmetici',
        '<div class="row">' + control('asc-preset-use:' + p.id, 'Equipaggia') + control('asc-preset-rename:' + p.id, 'Rinomina') +
        control('asc-preset-copy:' + p.id, 'Duplica', presets.length >= E.presetLimit) + control('asc-preset-delete:' + p.id, 'Elimina') + '</div>')).join('') :
        empty('Salva qui l’equipaggiamento attuale per ritrovarlo in un’altra partita.'));
    show('ascent-presets', 'Preset cosmetici', body, 'ARMADIETTO');
  }
  function presetCommand(op, key) {
    const a = profile.s.ascent, p = a.presets.find(row => row.id === key);
    if (!p && !['new', 'random'].includes(op)) return;
    let name = p?.name;
    if (op === 'new' || op === 'rename' || op === 'copy') {
      name = prompt(op === 'rename' ? 'Rinomina preset' : 'Nome del preset', op === 'copy' ? p.name + ' · copia' : name || 'Equipaggiamento ' + (a.presets.length + 1));
      name = name?.trim().slice(0, 32);
      if (!name) return;
    }
    if (op === 'delete' && !confirm('Eliminare il preset «' + name + '»?')) return;
    withState(s => {
      const rows = s.ascent.presets, entry = rows.find(row => row.id === key);
      if (op === 'new' || op === 'copy') {
        if (rows.length >= E.presetLimit) return false;
        rows.push({id: 'preset-' + Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36),
          name, equip: {...(entry?.equip || s.ascent.equip)}, identity: {...(entry?.identity || s.ascent.identity)}});
      } else if (op === 'rename') entry.name = name;
      else if (op === 'delete') s.ascent.presets = rows.filter(row => row.id !== key);
      else {
        const next = op === 'random' ? pick(rows) : entry;
        if (!next) return false;
        Ascent.applyPreset(s, next.equip);
        s.ascent.identity = Ascent.normalizeIdentity(next.identity);
      }
      return true;
    }, 'Preset aggiornati', presets);
  }
  const shopTabs = {featured: 'In evidenza', daily: 'Giornaliere', weekly: 'Settimanali', skin: 'Skin',
    pick: 'Picconi', glider: 'Deltaplani', bag: 'Zaini', emote: 'Emote', wrap: 'Mimetiche', effects: 'Effetti',
    pack: 'Pacchetti', collection: 'Collezioni', seasonal: 'Stagionali', orders: 'Cronologia'};
  function store() {
    profile.refresh();
    const s = profile.s, a = s.ascent, rotation = Ascent.shop(s);
    let body = '<div class="ascent-store-head"><strong class="ascent-coins">' + fmt(s.coins) + ' monete</strong></div>' +
      nav(Object.fromEntries(Object.entries(shopTabs).map(([k, v]) => ['asc-shop:' + k, v])), 'asc-shop:' + shopTab);
    if (shopTab === 'orders') {
      body += a.purchases.length ? a.purchases.map(p => row(itemName(p.id), date(p.date) + ' · ' + fmt(p.price) + ' monete')).join('') : empty('Nessun acquisto registrato.');
    } else if (shopTab === 'collection' || shopTab === 'pack') {
      body += '<div class="ascent-cards">' + sets.map(set => {
        const quote = Ascent.offer(s, set.id);
        return '<article style="' + shade(set) + '">' + mark(set) + '<h3>' + h(set.name) + '</h3><p>' + h(set.description) + '</p>' +
          (shopTab === 'collection' ? control('asc-set:' + set.id, 'Apri collezione') :
          '<small>' + quote.items.length + ' oggetti mancanti</small>' + control('asc-quote:' + set.id, quote.items.length ? fmt(quote.price) + ' monete' : 'Posseduto', !quote.items.length)) + '</article>';
      }).join('') + '</div>';
    } else {
      if (shopTab === 'daily' || shopTab === 'weekly') {
        const next = (shopTab === 'daily' ? a.latestDay + 1 : Ascent.week(a.latestDay) + 7) * ASCENT.day;
        body += '<p class="soft">Prossima rotazione · ' + date(next, true) + '</p>';
      }
      const keys = rotation[shopTab] || Object.values(items).filter(i => i.price && i.source === 'Negozio' &&
        (i.cat === shopTab || shopTab === 'effects' && ['trail', 'elimination', 'victory'].includes(i.cat))).map(i => i.id);
      body += keys.length ? '<div class="ascent-cards">' + keys.map(key => {
        const it = items[key], owned = owns(a, key);
        return '<article style="' + shade(it) + '">' + mark(it) + '<small style="color:' + RC[it.rarity] + '">' + h(RAR[it.rarity]) +
          '</small><h3>' + h(it.name) + '</h3><p>' + h(it.description) + '</p><div class="row">' + control('asc-preview:shop:' + key, 'Anteprima') +
          control('asc-quote:' + key, owned ? 'Posseduto' : fmt(Ascent.offer(s, key).price) + ' monete', owned, !owned) + '</div></article>';
      }).join('') + '</div>' : empty('Nessuna offerta disponibile in questa sezione.');
    }
    show('shop', 'Negozio', body, 'EMPORIO DI KAIRON');
  }
  function quote(key) {
    profile.refresh();
    const s = profile.s, offer = Ascent.offer(s, key);
    if (!offer?.items.length) return;
    orderQuote = offer;
    show('ascent-quote', 'Conferma acquisto', '<div class="ascent-hero"><h3>' + h(offer.name) + '</h3><p>' +
      fmt(offer.price) + ' monete · saldo ' + fmt(s.coins) + '</p></div>' + offer.items.map(key => row(itemName(key), categories[items[key].cat])).join('') +
      '<div class="row opts">' + control('shop', 'Annulla') + control('asc-buy',
        s.coins < offer.price ? 'Monete insufficienti' : 'Acquista', s.coins < offer.price, true) + '</div>', 'NEGOZIO');
  }
  function collection(key = setKey) {
    const a = profile.s.ascent;
    setKey = key;
    const set = sets.find(s => s.id === key), members = set ? set.members : sets.flatMap(s => s.members);
    const count = members.filter(key => owns(a, key)).length;
    let body = progress(set?.name || 'Oggetti delle collezioni', count, members.length, fmt(count) + ' / ' + fmt(members.length) + ' · ' + pct(count, members.length));
    if (set) {
      body += '<div class="ascent-hero" style="' + shade(set) + '">' + mark(set) + '<p>' + h(set.description) + '</p><div class="row">' +
        control('collections', 'Tutte le collezioni') + control('asc-quote:' + set.id, 'Completa il set', count === members.length) + '</div></div>';
      body += title('Oggetti') + members.map(key => row(itemName(key), owns(a, key) ? 'Posseduto' : 'Da ottenere',
        control('asc-preview:collections:' + key, 'Anteprima'))).join('');
      body += title('Ricompense') + E.collectionCoins.map((coins, i) => row((i + 1) * 25 + '%', fmt(coins) + ' monete' +
        (i === 3 ? ' · ' + itemName(set.trophy) : '') + ((a.collections[set.id] || 0) > i ? ' · Ottenuta' : ''),
        i === 3 ? control('asc-preview:collections:' + set.trophy, 'Anteprima') : '')).join('');
    } else {
      body += grid([['Collezioni complete', Object.values(a.collections).filter(n => n === 4).length + ' / ' + sets.length],
        ['Armadietto', pct(Object.keys(a.owned).length, Object.keys(items).length)]]);
      body += '<div class="ascent-cards">' + sets.map(set => {
        const n = set.members.filter(key => owns(a, key)).length;
        return '<article style="' + shade(set) + '">' + mark(set) + '<h3>' + h(set.name) + '</h3><p>' + h(set.description) + '</p>' +
          progress('Collezione', n, set.members.length, n + ' / ' + set.members.length) + control('asc-set:' + set.id, 'Esplora') + '</article>';
      }).join('') + '</div>';
    }
    show('collections', 'Collezioni', body, 'ALBUM COSMETICO');
  }
  const missionTabs = {daily: 'Giornaliere', weekly: 'Settimanali', season: 'Stagionali', weapon: 'Maestria',
    faction: 'Fazioni', prestige: 'Prestigio', exploration: 'Esplorazione'};
  function missionCard(m) {
    const [xp, coins] = E.missions[m.kind];
    const complete = profile.s.ascent.missions[m.id], objective = ASCENT.labels[m.key] || 'Obiettivo dell’arma';
    return '<article class="ascent-mission"><div class="spread"><strong>' + h(m.weapon ? WEAPONS[m.weapon].name + ' · ' + m.name : m.name) +
      '</strong><small>' + (complete ? 'Completata' : m.end ? 'Fino al ' + date(m.end, true) : 'In corso') + '</small></div>' +
      progress(m.weapon ? m.name : objective, m.value, m.goal, fmt(Math.min(m.value, m.goal)) + ' / ' + fmt(m.goal)) +
      '<small>' + fmt(xp) + ' PE · ' + fmt(m.coins ?? coins) + ' monete' + (m.faction ? ' · +320 reputazione' :
        m.weapon ? ' · +' + E.mastery.challenge + ' PE maestria' : '') + '</small></article>';
  }
  function missions() {
    profile.refresh();
    const s = profile.s, kind = missionTab === 'weapon' ? 'mastery' : missionTab;
    const current = Ascent.missions(s).filter(m => m.kind === kind);
    let body = nav(Object.fromEntries(Object.entries(missionTabs).map(([k, v]) => ['asc-mission:' + k, v])), 'asc-mission:' + missionTab);
    body += current.length ? current.map(missionCard).join('') :
      empty(kind === 'prestige' ? 'Raggiungi il livello 100 per ricevere gli incarichi di prestigio.' : 'Nessuna missione disponibile in questo periodo.');
    if (kind === 'daily' || kind === 'weekly') {
      const period = kind === 'daily' ? 0 : 1;
      body += '<details class="ascent-details"><summary>Incarichi tradizionali</summary>';
      for (const [i, [key, goal, name, reward]] of quests.entries()) {
        if (questPeriod(i) !== period) continue;
        const q = s.quests[period], value = q.values[key] || 0;
        body += row(name, fmt(Math.min(value, goal)) + ' / ' + fmt(goal) + ' · ' + reward + ' monete e PE',
          control('asc-quest:' + i, q.claimed[i] ? 'Riscossa' : 'Riscuoti', !!q.claimed[i] || value < goal));
      }
      body += '</details>';
    }
    show('missions', 'Missioni', body, 'INCARICHI DELLA FRONTIERA');
  }
  function masteryView() {
    const s = profile.s, weapon = WEAPONS[weaponKey], a = s.ascent, w = a.mastery[weaponKey] || {}, p = Ascent.mastery(w);
    const challenge = Ascent.missions(s).find(m => m.weapon === weaponKey);
    const body = '<div class="ascent-filter">' + select('weapon', 'Arma', Object.fromEntries(Object.values(WEAPONS).map(w => [w.id, w.name])), weaponKey) + '</div>' +
      progress('Maestria ' + p.level + ' / 50', p.value, p.goal, p.goal ? fmt(p.goal - p.value) + ' PE al traguardo successivo' : 'Maestria massima') +
      grid([['PE maestria', fmt(w.xp)], ['Eliminazioni', fmt(w.kills)], ['Danni', fmt(w.damage)],
        [weapon.id === 'pickaxe' ? 'Colpi di piccone' : 'Spari', fmt(w.shots)], ['A segno', fmt(w.hits)], ['Precisione', pct(w.hits, w.shots)],
        ['Tempo impugnata', timeText(w.use || 0)], ['Record eliminazioni', fmt(w.record)], ['Serie migliore', fmt(w.killStreak)]]) +
      title('Sfida dell’arma') + missionCard(challenge) + title('Ricompense') +
      Object.entries(ASCENT.mastery[weaponKey]).map(([level, key]) => row('Livello ' + level + ' · ' + itemName(key),
        owns(a, key) ? 'Sbloccato' : 'Bloccato', control('asc-preview:mastery:' + key, 'Anteprima'))).join('');
    show('mastery', 'Maestria', body, weapon.name);
  }
  function rankView() {
    profile.refresh();
    const s = profile.s, a = s.ascent, season = Ascent.active(s), ent = season && a.season[season.id];
    const points = ent?.points ?? a.stats.rankPoints ?? s.arena, index = Ascent.rank(points), rn = ranks[index], goal = ranks[index + 1];
    const body = '<div class="ascent-hero"><h3>' + h(rn.name) + '</h3><p>Arena locale con bot · difficoltà Esperto</p><small>' +
      h(season?.name || 'Intervallo stagionale') + '</small></div>' +
      progress('Prossimo grado', points - rn.min, goal ? goal.min - rn.min : 0, goal ? fmt(goal.min - points) + ' punti per ' + goal.name : 'Grado massimo') +
      grid([['Punti', fmt(points)], ['Grado massimo', ranks[Ascent.rank(a.stats.rankBest || points)].name],
        ['Massimo stagionale', ranks[Ascent.rank(ent?.best || points)].name], ['Partite Arena', fmt(a.modes.arena.games)],
        ['Vittorie Arena', fmt(a.modes.arena.wins)], ['Eliminazioni Arena', fmt(a.modes.arena.kills)]]) + title('Gradi e traguardi') +
      ranks.map((r, i) => row(r.name, fmt(r.min) + ' punti' + (i === index ? ' · Attuale' : ''), r.rewards.length ?
        '<div class="row">' + r.rewards.map(key => control('asc-preview:ranked:' + key, categories[items[key].cat])).join('') + '</div>' : '')).join('');
    show('ranked', 'Competitiva', body, 'ARENA LOCALE');
  }
  function factionView() {
    const a = profile.s.ascent;
    const body = factions.map(f => {
      const xp = a.reputation[f.id] || 0, level = Ascent.factionLevel(xp);
      return '<section class="ascent-faction" style="' + shade(f) + '"><div class="ascent-hero">' + mark(f) + '<h3>' + h(f.name) +
        '</h3><p>' + h(f.description) + '</p>' + progress('Livello ' + level + ' · ' + ASCENT.factionNames[level - 1],
          xp % E.factionXP, level === 10 ? 0 : E.factionXP, fmt(xp) + ' reputazione') + '</div>' +
        Object.entries(f.rewards).map(([level, key]) => row(itemName(key), 'Reputazione ' + level + (owns(a, key) ? ' · Ottenuta' : ''),
          control('asc-preview:factions:' + key, 'Anteprima'))).join('') + '</section>';
    }).join('') + '<div class="row opts">' + control('asc-mission:faction', 'Missioni delle fazioni') + '</div>';
    show('factions', 'Fazioni', body, 'REPUTAZIONE');
  }
  function careerProfile() {
    const s = profile.s, a = s.ascent, p = Ascent.career(s);
    const current = ASCENT.prestige[a.prestige - 1], next = ASCENT.prestige[a.prestige];
    let body = identity(s) + '<div class="row">' + control('asc-identity', 'Personalizza identità') + '</div>' + progress('Esperienza carriera', p.value, p.goal, p.goal ?
      fmt(p.value) + ' / ' + fmt(p.goal) + ' PE · ' + fmt(p.goal - p.value) + ' al prossimo livello' : 'Livello massimo');
    body += grid([['PE totali', fmt(s.xp)], ['Medaglie', Object.keys(a.medals).length + ' / ' + medals.length],
      ['Monete', fmt(s.coins)], ['Prestigio', current?.roman || '—']]);
    if (next) body += row('Prestigio ' + next.roman + ' · ' + next.name,
      'Dal livello 100 · livello di carriera riportato a 1', control('asc-prestige', 'Avanza di prestigio', p.level !== 100, true)) +
      '<div class="ascent-items">' + itemTiles(next.rewards.map(key => items[key]), 'asc-preview:career:') + '</div>';
    else body += progress('Leggenda Zero · grado ' + (1 + Math.floor(a.legend / 5000)), a.legend % 5000, 5000, fmt(a.legend) + ' PE leggenda');
    return body;
  }
  function identityView() {
    const s = profile.s, appearance = s.ascent.identity, banner = Ascent.equipped(s, 'banner');
    const body = identity(s) + '<div class="ascent-filter"><label>Colore principale<input type="color" data-ascent-filter="identity-color" value="' +
      (appearance.color || banner?.colors[0] || '#9774ed') + '"></label>' +
      select('identity-frame', 'Cornice', {standard: 'Sottile', double: 'Doppia', cut: 'Tecnica'}, appearance.frame) +
      select('identity-effect', 'Effetto', {off: 'Nessuno', glow: 'Bagliore'}, appearance.effect) + '</div>' +
      '<div class="row">' + control('asc-identity-reset', 'Ripristina stile del banner') + control('asc-career:profile', 'Torna al profilo') + '</div>' +
      title('Elementi disponibili') + '<div class="ascent-items">' +
      itemTiles(Object.values(items).filter(item => ['title', 'banner', 'emblem'].includes(item.cat) && owns(s.ascent, item.id)), 'asc-preview:identity:') + '</div>';
    show('ascent-identity', 'Identità', body, 'CARRIERA');
  }
  function statistics() {
    const s = profile.s, a = s.ascent, t = a.stats;
    const arr = Object.keys(WEAPONS).filter(key => a.mastery[key]);
    const best = metric => WEAPONS[arr.reduce((leader, key) => (a.mastery[key][metric] || 0) >
      (a.mastery[leader]?.[metric] || 0) ? key : leader, '')]?.name || '—';
    const general = grid([
      ['Concluse', fmt(s.stats.games)], ['Vittorie', fmt(s.stats.wins)], ['Sconfitte', fmt(Math.max(0, s.stats.games - s.stats.wins))],
      ['Eliminazioni', fmt(s.stats.kills)], ['Morti registrate', fmt(t.deaths)], ['Assist', fmt(t.assists)],
      ['E/M registrato', t.deaths > 0 ? ((t.kills || 0) / t.deaths).toFixed(2) : '—'], ['Percentuale vittorie', pct(s.stats.wins, s.stats.games)],
      ['Danni inflitti', fmt(t.damage)], ['Danni ricevuti', fmt(t.damageTaken)], ['Precisione', pct(t.hits, t.shots)],
      ['Tempo registrato', timeText(t.duration || 0)], ['Sopravvivenza media', t.sessions ? timeText(t.survival / t.sessions) : '—'],
      ['Piazzamento medio', t.games ? '#' + (t.rankSum / t.games).toFixed(1) : '—']
    ]);
    const modes = MODES.map(([key, name]) => {
      const m = a.modes[key];
      if (['training', 'creative'].includes(key)) return row(name, fmt(m.sessions) + ' sessioni · ' + timeText(m.duration || 0));
      return row(name, fmt(m.games) + ' concluse · ' + fmt(m.wins) + ' vittorie · ' + fmt(m.kills) + ' eliminazioni' +
        (m.abandoned ? ' · ' + fmt(m.abandoned) + ' interrotte' : ''));
    }).join('');
    const exploring = grid([['Località principali', a.locations.length + ' / 13'], ['Segreti distinti', fmt(a.secrets.length)],
      ['Distanza', fmt(s.stats.travel) + ' m'], ['Distanza in veicolo', fmt(t.vehicleTravel) + ' m'], ['Forzieri e depositi', fmt(s.stats.chests)],
      ['Boss sconfitti', fmt(t.bosses)], ['Operazioni accettate', fmt(s.stats.contractsStarted)], ['Operazioni completate', fmt(s.stats.contractsCompleted)],
      ['Operazioni fallite', fmt(s.stats.contractsFailed)]]) + KAIRON_TYPES.map(type =>
      row(type.name, fmt(s.stats['operation_' + type.id]) + ' Operazioni completate')).join('') +
      (a.locations.length ? '<p class="ascent-discoveries">' + h(a.locations.join(' · ')) + '</p>' : '');
    const compared = MODES.filter(([key]) => a.modes[key].games);
    const largest = Math.max(1, ...compared.map(([key]) => a.modes[key].games));
    const chart = compared.length ? '<div class="ascent-hero">' + compared.map(([key, name]) =>
      progress(name, a.modes[key].games, largest, fmt(a.modes[key].games) + ' partite')).join('') + '</div>' : '';
    return general + title('Modalità') + chart + modes + title('Armi') + grid([['Preferita per utilizzo', best('use')],
      ['Più usata', best('shots')], ['Più eliminazioni', best('kills')]]) +
      arr.map(key => row(WEAPONS[key].name, fmt(a.mastery[key].damage) + ' danni · ' + pct(a.mastery[key].hits, a.mastery[key].shots) +
        ' precisione · Maestria ' + Ascent.mastery(a.mastery[key]).level,
        control('asc-weapon:' + key, 'Dettagli'))).join('') + title('Esplorazione e Operazioni') + exploring + title('Squadra') +
      grid([['Compagni rianimati', fmt(s.stats.revives)], ['Assist', fmt(t.assists)], ['Vittorie di squadra', fmt(t.teamWins)],
        ['Partite di squadra', fmt(t.teamGames)]]);
  }
  function history() {
    const s = profile.s, a = s.ascent, f = historyFilters, replays = new Set(replayArchive().map(item => item.id));
    const filters = '<div class="ascent-filter">' +
      select('history-mode', 'Modalità', {all: 'Tutte', ...Object.fromEntries(MODES.map(m => [m[0], m[1]]))}, f.mode) +
      select('history-result', 'Esito', {all: 'Tutti', wins: 'Vittorie', losses: 'Sconfitte', left: 'Interrotte'}, f.result) +
      select('history-period', 'Periodo', {all: 'Qualsiasi', '7': 'Ultimi 7 giorni', '30': 'Ultimi 30 giorni'}, f.period) +
      select('history-season', 'Stagione', {all: 'Tutte', ...Object.fromEntries(seasons.map(s => [s.id, s.theme])), other: 'Fuori stagione'}, f.season) + '</div>';
    const rows = a.history.filter(r => (f.mode === 'all' || f.mode === r.mode) &&
      (f.result === 'all' || (f.result === 'left' ? !r.completed : r.completed && (f.result === 'wins') === r.win)) &&
      (f.season === 'all' || (r.season || 'other') === f.season) &&
      (f.period === 'all' || r.date >= Date.now() - +f.period * ASCENT.day));
    const contents = rows.map(r => {
      const xp = Object.values(r.xp).reduce((sum, n) => sum + n, 0);
      const result = !r.completed ? 'Interrotta' : r.win ? 'Vittoria' : 'Sconfitta · #' + r.rank;
      return '<details class="ascent-details"><summary><strong>' + h(MOD[r.mode][1]) + '</strong> · ' + h(result) + ' · ' + date(r.date) +
        '</summary>' + grid([['Eliminazioni', fmt(r.stats.kills)], ['Assist', fmt(r.stats.assists)], ['Danni', fmt(r.stats.damage)],
          ['Durata', timeText(r.stats.duration || 0)], ['PE', fmt(xp)], ['Monete', fmt(r.coins)],
          ...(r.mode === 'arena' ? [['Punti Arena', (r.delta >= 0 ? '+' : '') + fmt(r.delta)]] : [])]) +
        '<small>' + h([r.difficulty, Ascent.seasonById(r.season)?.theme, r.identity.title && itemName(r.identity.title),
          r.identity.prestige && 'Prestigio ' + r.identity.prestige].filter(Boolean).join(' · ')) + '</small>' +
        (r.missions.length ? row('Missioni', r.missions.join(' · ')) : '') +
        (r.medals.length ? row('Medaglie', r.medals.map(id => medals.find(m => m.id === id)?.name || id).join(' · ')) : '') +
        (Object.keys(r.mastery).length ? row('Maestria', Object.entries(r.mastery).map(([k, n]) => WEAPONS[k].name + ' +' + fmt(n)).join(' · ')) : '') +
        (replays.has(r.replay) ? control('asc-replay:' + r.replay, 'Riproduci replay') : '') + '</details>';
    }).join('');
    const historical = Object.values(f).every(value => value === 'all') && s.history.length ?
      title('Partite delle versioni precedenti') + s.history.map(r => row(r.mode + ' · ' + r.date, '#' + r.rank + ' · ' + fmt(r.kills) + ' eliminazioni · ' + fmt(r.xp) + ' PE')).join('') : '';
    return filters + (contents || empty('Nessuna partita corrisponde ai filtri.')) + historical;
  }
  function medalView() {
    const s = profile.s, a = s.ascent;
    const labels = Object.fromEntries([...new Set(medals.map(m => m.group))].map(group => [group, group]));
    const body = '<div class="ascent-filter">' + select('medal', 'Categoria', {all: 'Tutte', ...labels}, medalTab) + '</div>';
    return body + medals.filter(m => medalTab === 'all' || m.group === medalTab).map(m => {
      const won = a.medals[m.id], obscured = m.secret && !won, value = Ascent.medalValue(s, m.metric);
      return '<article class="ascent-mission"><div class="spread"><strong style="color:' + RC[m.rarity] + '">' + h((obscured ? '?' : m.icon) +
        ' · ' + (obscured ? 'Medaglia segreta' : m.name)) + '</strong><small>' + h(RAR[m.rarity]) + '</small></div>' +
        (obscured ? '<small>Condizione nascosta</small>' : progress(ASCENT.labels[m.metric], value, m.goal, fmt(Math.min(value, m.goal)) + ' / ' + fmt(m.goal))) +
        (won ? '<small>Ottenuta il ' + date(won) + '</small>' : '') +
        (!obscured ? '<small>Ricompensa · ' + E.medalCoins + ' monete' + (m.reward ? ' · Titolo «' + h(itemName(m.reward)) + '»' : '') + '</small>' : '') + '</article>';
    }).join('');
  }
  function archives() {
    const s = profile.s, a = s.ascent, entries = seasons.filter(row => a.season[row.id]);
    return (entries.length ? entries.map(row => {
      const entry = a.season[row.id], value = Ascent.seasonProgress(row, entry);
      return '<article class="ascent-hero" style="' + shade(row) + '"><h3>' + h(row.name) + '</h3><small>' + date(row.start, true) +
        ' — ' + date(row.end, true) + '</small>' + grid([['Pass', value.level + ' / ' + value.max], ['Partite', fmt(entry.stats.games)],
        ['Vittorie', fmt(entry.stats.wins)], ['Danni', fmt(entry.stats.damage)], ['Grado massimo', ranks[Ascent.rank(entry.best)].name]]) +
        control('asc-season:' + row.id, 'Apri pass') + '</article>';
    }).join('') : empty('Nessuna stagione giocata.')) + (a.legacyLevel ? row('Stagione 01 · Frontiera Zero', 'Livello conservato ' +
        a.legacyLevel + ' · Partite originali nella cronologia', control('asc-season:legacy', 'Apri pass')) : '');
  }
  function career() {
    const views = {profile: 'Profilo', stats: 'Statistiche', history: 'Cronologia', medals: 'Medaglie', records: 'Record',
      rank: 'Classifica locale', archive: 'Stagioni'};
    const a = profile.s.ascent, t = a.stats;
    let body = nav(Object.fromEntries(Object.entries(views).map(([k, v]) => ['asc-career:' + k, v])), 'asc-career:' + careerTab);
    if (careerTab === 'profile') body += careerProfile();
    if (careerTab === 'stats') body += statistics();
    if (careerTab === 'history') body += history();
    if (careerTab === 'medals') body += medalView();
    if (careerTab === 'archive') body += archives();
    if (careerTab === 'records') body += grid([['Miglior posizione', profile.s.best ? '#' + profile.s.best : '—'],
      ['Eliminazioni in una partita', fmt(t.killRecord)], ['Serie di eliminazioni', fmt(t.streakRecord)],
      ['Serie di vittorie attuale', fmt(t.winStreak)], ['Serie di vittorie migliore', fmt(t.bestWinStreak)],
      ['Grado più alto', ranks[Ascent.rank(t.rankBest || 0)].name]]);
    if (careerTab === 'rank') body += '<p class="soft">I tuoi risultati locali ordinati per piazzamento ed eliminazioni.</p>' +
      (a.history.filter(r => r.completed).sort((x, y) => x.rank - y.rank || y.stats.kills - x.stats.kills).map(r =>
        row('#' + r.rank + ' · ' + MOD[r.mode][1], fmt(r.stats.kills) + ' eliminazioni · Prestigio ' +
          (ASCENT.prestige[r.identity.prestige - 1]?.roman || '—') + ' · ' + date(r.date))).join('') ||
          empty('Completa una partita per registrare il tuo primo risultato.'));
    show('career', 'Carriera', body, 'PROFILO LOCALE');
  }
  function result(g) {
    const r = g.reward, stats = r.stats || {}, outfit = g.player.outfit;
    const effect = g.result.win && outfit?.victory;
    const before = '<div class="ascent-result-hero' + (g.result.win ? ' neo-result-win' : ' neo-result-end') + (effect ? ' ascent-victory' : '') + '" style="' + (effect ? shade(effect) : '') + '">' +
      (effect ? mark(effect) : '') + '<strong>#' + g.place + '</strong><p>' + h(g.result.reason) + '</p></div>';
    let body = before + identity(profile.s, outfit) + grid([['Eliminazioni', fmt(stats.kills ?? g.player.kills)],
      ['Assist', fmt(stats.assists ?? g.ascentJournal.stats.assists)], ['Danni', fmt(stats.damage ?? g.ascentJournal.stats.damage)], ['Durata', timeText(g.time)],
      ['Esperienza', '+' + fmt(r.xp)], ['Monete', '+' + fmt(r.coins)]]);
    if (r.pending) body += row('Salvataggio in sospeso', 'Riprova per registrare i progressi di questa partita.', control('asc-bank-retry', 'Riprova', false, true));
    if (r.breakdown) {
      body += title('Progressione') + '<div class="ascent-result-progress">' +
        progress('Livello ' + r.career[1], Ascent.career(profile.s).value, Ascent.career(profile.s).goal,
          r.career[1] > r.career[0] ? 'Livello aumentato · ' + r.career[0] + ' → ' + r.career[1] : 'Carriera') +
        (r.pass[1] ? row('Pass battaglia', 'Livello ' + r.pass[0] + ' → ' + r.pass[1]) : '') + '</div><details class="ascent-details"><summary>Dettaglio esperienza</summary>' +
        Object.entries(r.breakdown).filter(([, n]) => n > 0).map(([key, n]) => row(key, '+' + fmt(n) + ' PE')).join('') + '</details>';
      if (Object.keys(r.mastery).length) body += title('Maestria') + Object.entries(r.mastery).map(([key, n]) => {
        const [start, end] = r.masteryLevels[key] || [1, 1];
        return row(WEAPONS[key].name, '+' + fmt(n) + ' PE · Livello ' + start + (end > start ? ' → ' + end : ''));
      }).join('');
      if (r.missions.length || r.medals.length || r.items.length) body += title('Ricompense') +
        r.missions.map(name => row(name, 'Missione completata')).join('') +
        r.medals.map(id => row(medals.find(m => m.id === id)?.name || id, 'Medaglia')).join('') +
        r.items.map(key => row(itemName(key), categories[items[key].cat])).join('');
      if (g.mode === 'arena') body += title('Competizione locale') + row(ranks[r.rank[1]].name,
        (r.delta >= 0 ? '+' : '') + fmt(r.delta) + ' punti' + (r.rank[1] > r.rank[0] ? ' · Promozione' : r.rank[1] < r.rank[0] ? ' · Retrocessione' : ''));
      if (Object.keys(r.reputation).length) body += title('Reputazione') +
        Object.entries(r.reputation).map(([key, value]) => row(factions.find(f => f.id === key).name, '+' + fmt(value) + ' reputazione')).join('');
    }
    body += '<div class="row opts">' + control('leave', 'Torna alla lobby', false, true) + control('again', 'Gioca ancora') +
      (!g.result.win && !g.sandbox && new Set(g.actors.filter(a => a.alive).map(a => a.team)).size > 1 ? control('spectate', 'Osserva partita') : '') +
      (effect ? control('asc-skip-effect', 'Salta effetto') : '') + '</div>';
    show('result', g.result.win ? 'Vittoria reale' : 'Partita conclusa', body, 'RISULTATO · ' + MOD[g.mode][1].toUpperCase());
  }
  function screenLoading(ctx, g, w, h) {
    const item = g.player.outfit?.loading;
    if (g.time >= 1.65 || g.player.state !== 'bus') return;
    ctx.save();
    ctx.globalAlpha = g.time > 1.3 ? (1.65 - g.time) / .35 : 1;
    const colors = item?.colors || ['#1a2851', '#82f5e1', '#29375f'];
    artwork(ctx, w, h, ...colors, visualTime(g.time));
    txt(ctx, 'SCHIERAMENTO', w / 2, h * .78, '#ffffff', 28);
    txt(ctx, item?.name || 'NEO FRONTIERA · 2.0 TEST', w / 2, h * .84, colors[1], 15);
    ctx.restore();
  }
  function action(command) {
    if (command === 'locker') { lockerFilter = {...profile.s.ascent.lockerFilters}; chosen = ''; locker(); return true; }
    if (command === 'shop') { store(); return true; }
    if (command === 'pass') {
      profile.refresh();
      const current = Ascent.active(profile.s);
      seasonKey = current?.id || '';
      page = current ? Math.floor((Ascent.seasonProgress(current, profile.s.ascent.season[current.id]).level - 1) / 10) * 10 + 1 : 1;
      passView();
      return true;
    }
    const views = {missions, career, mastery: masteryView, ranked: rankView, factions: factionView, collections: () => collection('')};
    if (Object.hasOwn(views, command)) { views[command](); return true; }
    if (!command.startsWith('asc-')) return false;
    const [op, key, value] = command.slice(4).split(':');
    switch (op) {
      case 'preview': preview(value, key); break;
      case 'back-preview':
        ({...views, pass: passView, shop: store, collections: collection, identity: identityView})[previewFrom]?.();
        break;
      case 'locker-select':
        if (!items[key]) break;
        chosen = key;
        if (owns(profile.s.ascent, key) && !profile.s.ascent.seen.includes(key)) withState(s => {
          s.ascent.seen.push(key);
          return true;
        });
        locker();
        break;
      case 'equip':
        withState(s => Ascent.equipItem(s, key), 'Equipaggiamento aggiornato',
          dialogView === 'ascent-preview' ? () => preview(key, previewFrom) : locker);
        break;
      case 'random-item': {
        const a = profile.s.ascent, pool = lockerItems(lockerFilter).filter(item =>
          owns(a, item.id) && a.equip[Ascent.slotFor(item)] !== item.id);
        if (pool.length) {
          chosen = pick(pool).id;
          withState(s => Ascent.equipItem(s, chosen), 'Scelta casuale equipaggiata', locker);
        } else toast('Il cosmetico disponibile è già equipaggiato.');
        break;
      }
      case 'favorite':
        withState(s => {
          const a = s.ascent;
          if (!owns(a, key)) return false;
          a.favorites = a.favorites.includes(key) ? a.favorites.filter(item => item !== key) : [...a.favorites, key];
          return true;
        }, null, locker);
        break;
      case 'presets': presets(); break;
      case 'preset-new': case 'preset-copy': case 'preset-use': case 'preset-delete': case 'preset-rename': case 'preset-random':
        presetCommand(op.slice(7), key);
        break;
      case 'shop': shopTab = key; store(); break;
      case 'set': collection(key); break;
      case 'quote': quote(key); break;
      case 'buy':
        if (!orderQuote) break;
        if (!withState((s, now, gained) => Ascent.buy(s, orderQuote.id, orderQuote.price, now, gained), 'Acquisto completato', store, true)) {
          toast('L’acquisto non è stato registrato.');
        }
        orderQuote = null;
        break;
      case 'season': seasonKey = key; page = 1; passView(); break;
      case 'pass-prev': page = Math.max(1, page - 10); passView(); break;
      case 'pass-next': page += 10; passView(); break;
      case 'pass-claim':
        withState((s, now, gained) => Ascent.claimPass(s, Ascent.seasonById(seasonKey), key, now, gained),
          gained => 'Ricompense riscosse' + (gained.coins > 0 ? ' · +' + fmt(gained.coins) + ' monete' : ''), passView, true);
        break;
      case 'legacy':
        withState(s => Ascent.claimLegacy(s, key), gained => '+' + fmt(gained.coins) + ' monete dal pass originale', passView);
        break;
      case 'premium': {
        const season = Ascent.seasonById(seasonKey);
        if (!season) break;
        if (profile.s.coins < season.premium) { toast('Monete insufficienti per il Premium.'); break; }
        if (confirm('Acquistare il Premium per ' + fmt(season.premium) + ' monete?')) {
          withState((s, now) => Ascent.buyPremium(s, season, now), 'Premium attivo · ricompense maturate disponibili', passView);
        }
        break;
      }
      case 'career': careerTab = key; career(); break;
      case 'identity': identityView(); break;
      case 'identity-reset': withState(s => { s.ascent.identity = Ascent.normalizeIdentity(null); return true; }, null, identityView); break;
      case 'prestige':
        if (confirm('Avanzare di prestigio e ricominciare dal livello 1?')) {
          withState((s, now, gained) => Ascent.raisePrestige(s, now, gained), 'Prestigio raggiunto', career, true);
        }
        break;
      case 'quest':
        withState(s => {
          const i = Number(key), quest = quests[i];
          if (!quest) return false;
          const [metric, goal,, reward] = quest, q = s.quests[questPeriod(i)];
          if (q.claimed[i] || (q.values[metric] || 0) < goal) return false;
          q.claimed[i] = true;
          s.coins += reward;
          Ascent.careerXP(s, reward);
          return true;
        }, 'Missione riscossa', missions, true);
        break;
      case 'mission': missionTab = key; missions(); break;
      case 'weapon': weaponKey = key; masteryView(); break;
      case 'replay': {
        const item = replayArchive().find(row => row.id === key);
        if (item) try { showReplay(item); } catch { toast('Replay danneggiato'); }
        break;
      }
      case 'bank-retry': if (game?.result) { game.bank(true); result(game); } break;
      case 'skip-effect': document.querySelector('.ascent-victory')?.classList.remove('ascent-victory'); break;
    }
    return true;
  }
  function saveLockerFilters() {
    if (lockerFilter && JSON.stringify(lockerFilter) !== JSON.stringify(profile.s.ascent.lockerFilters)) {
      withState(s => {
        s.ascent.lockerFilters = {...lockerFilter};
        return true;
      });
    }
  }
  document.addEventListener('input', event => {
    if (event.target.id !== 'ascent-search') return;
    lockerFilter.query = event.target.value.slice(0, 64);
    updateLockerItems();
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'ascent-search') { saveLockerFilters(); return; }
    const key = event.target.dataset.ascentFilter, value = event.target.value;
    if (!key) return;
    if (key.startsWith('locker-')) {
      const field = key.slice(7);
      lockerFilter[field] = field === 'rarity' ? Number(value) : value;
      saveLockerFilters();
      locker();
    } else if (key === 'season') { seasonKey = value; page = 1; passView(); }
    else if (key === 'pass-page') { page = Number(value); passView(); }
    else if (key.startsWith('identity-')) {
      withState(s => {
        s.ascent.identity = Ascent.normalizeIdentity({...s.ascent.identity, [key.slice(9)]: value});
        return true;
      }, null, identityView);
    }
    else if (key === 'weapon') { weaponKey = value; masteryView(); }
    else if (key === 'medal') { medalTab = value; career(); }
    else if (key.startsWith('history-')) {
      historyFilters[key.slice(8)] = value;
      career();
    }
  });
  return {home, action, result, screenLoading};
})();
