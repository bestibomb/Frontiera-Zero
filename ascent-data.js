/* Configurazione di carriera, collezioni e stagioni. Gli ID persistono nei profili. */
const ASCENT = (() => {
  const day = 864e5;
  const economy = {
    prices: [80, 120, 180, 260, 380, 520, 650],
    premium: 950, bundleRate: .8, dailyRate: .9, weeklyRate: .85, historyLimit: 80, presetLimit: 20,
    levelCoins: 20, prestigeCoins: 200, collectionCoins: [25, 45, 70, 120],
    levelXP: level => 240 + 15 * level + 25 * Math.floor(level / 10),
    masteryXP: level => 120 + 18 * level,
    seasonXP: level => level < 100 ? 780 : 1150 + 20 * (level - 100),
    factionXP: 420, matchGoldLimit: 125,
    xp: {match: 65, survival: 1.1, kill: 34, assist: 22, damage: .08, win: 150,
      revive: 45, boss: 75, visit: 32, secret: 38, medal: 45, ranked: 35},
    mastery: {hit: 3, damage: .19, kill: 36, use: .22, challenge: 125},
    missions: {daily: [110, 30], weekly: [360, 95], season: [520, 120],
      faction: [245, 55], mastery: [155, 25], prestige: [650, 140], exploration: [190, 45]},
    matchCoins: {complete: 18, win: 52}, medalCoins: 10, masteryCoins: 25,
    ranked: {performance: 28, placementCost: 17, kill: 10, assist: 5, win: 30, damage: 120, tierCost: 1.8}
  };
  const categories = {
    skin: 'Personaggi', pick: 'Picconi', glider: 'Deltaplani', bag: 'Zaini', wrap: 'Mimetiche',
    emote: 'Emote', elimination: 'Effetti di eliminazione', trail: 'Scie', victory: 'Effetti di vittoria',
    banner: 'Banner', emblem: 'Emblemi', title: 'Titoli', loading: 'Schermate di caricamento'
  };
  const details = {
    skin: 'Armatura del personaggio', pick: 'Aspetto del piccone', glider: 'Livrea per la discesa',
    bag: 'Modulo dorsale', wrap: 'Finitura dell’arma impugnata', emote: 'Animazione del comando emote',
    elimination: 'Effetto visivo sulla tua eliminazione di un avversario', trail: 'Scia durante la discesa e lo sprint',
    victory: 'Animazione sulla schermata di vittoria', banner: 'Sfondo e cornice della scheda profilo',
    emblem: 'Simbolo sulla scheda profilo', title: 'Nome di battaglia nella scheda profilo',
    loading: 'Illustrazione dello schieramento'
  };
  const items = Object.create(null);
  const add = (id, cat, name, rarity, colors, extra = {}) => {
    if (Object.hasOwn(items, id)) throw new Error('Cosmetico già definito: ' + id);
    items[id] = {id, cat, name, rarity, colors, description: details[cat], source: 'Negozio',
      price: economy.prices[rarity], icon: '◆', motion: Array.from(id).reduce((n, c) => n + c.charCodeAt(0), 0) % 3, ...extra};
    return id;
  };
  for (const [cat, rows] of Object.entries(COS)) for (const [i, [name, color, price]] of rows.entries()) {
    add('classic-' + cat + '-' + i, cat, name, Math.min(i, 3), [color, '#ecf4ff', '#172027'],
      {source: i ? 'Negozio' : 'Dotazione iniziale', price, legacy: [cat, i], icon: ['✦', '★', '♫'][i % 3]});
  }
  const sets = [
    ['kairon', 'Divisione Kairon', 'Armature da contenimento e strumenti per la ricerca sul campo.', ['#e87e42', '#ffd6a9', '#27252c'], 'Custode del Nucleo', '⬡'],
    ['spectres', 'Spettri', 'Tessuti opachi e circuiti a bassa emissione per l’infiltrazione.', ['#713faa', '#d2a9fa', '#17152e'], 'Ombra di Eco', '◈'],
    ['guardians', 'Guardiani della Frontiera', 'Equipaggiamento riparabile per ricognizioni fuori strada.', ['#608e59', '#d6ae77', '#2c3628'], 'Scudo dell’Isola', '✿'],
    ['neon', 'Neon Overdrive', 'Insegne urbane e fibre luminose recuperate nel Distretto Neon.', ['#36cbd9', '#f67dc2', '#2b1952'], 'Frequenza Libera', 'ϟ'],
    ['arctic', 'Operazione Artica', 'Livree ad alta visibilità e isolamento per l’Avamposto Polare.', ['#becddf', '#8ad6ff', '#395d7e'], 'Vetta Bianca', '❄'],
    ['inferno', 'Inferno Zero', 'Piastre in basalto e schermature per la caldera.', ['#b44138', '#ffac62', '#301a22'], 'Cuore di Basalto', '▲'],
    ['zenith', 'Progetto Zenith', 'Materiali aerospaziali e segnaletica da orbita bassa.', ['#8aaee5', '#eff5ff', '#233b69'], 'Prima Orbita', '✧'],
    ['quantum', 'Frattura Quantica', 'Prismi e giunti che riprendono la geometria dei portali.', ['#805bec', '#6af5e9', '#1d1839'], 'Cartografo del Varco', '◇'],
    ['veterans', 'Veterani della Frontiera', 'Tele in verde oliva e accessori da campo color sabbia.', ['#81834c', '#f2d5a5', '#34372e'], 'Ultimo Avamposto', '✚'],
    ['legends', 'Leggende Zero', 'Metalli bruniti e oro per le cerimonie della Frontiera.', ['#d3a247', '#fff0bd', '#2b2023'], 'Araldo di Zero', '✪']
  ].map(([id, name, description, colors, title, icon], index) => {
    const names = [['skin', 'Operatore'], ['pick', 'Lama'], ['bag', 'Modulo'], ['glider', 'Ala'],
      ['wrap', 'Circuito'], ['emblem', 'Sigillo'], ['title', title]];
    const members = names.map(([cat, prefix], i) => add(id + '-' + cat, cat,
      cat === 'title' ? prefix : prefix + ' · ' + name, cat === 'skin' ? 3 + index % 2 : 1 + (index + i) % 3,
      colors, {set: id, icon}));
    members.push(add(id + '-variant', 'skin', 'Variante antiriflesso · ' + name, 4,
      [colors[2], colors[1], colors[0]], {set: id, icon, variantOf: id + '-skin'}));
    const trophy = add(id + '-trophy', 'banner', 'Vessillo · ' + name, 4, colors, {icon, source: 'Completamento della collezione ' + name});
    return {id, name, description, colors, icon, members, trophy};
  });
  [
    ['morrow-trail', 'trail', 'Scia Aurora', ['#61caad', '#e4ffb7', '#142c2b'], '✧'],
    ['signal-victory', 'victory', 'Segnale Pulito', ['#9659c8', '#f9dcff', '#221733'], '✦'],
    ['amber-elimination', 'elimination', 'Schegge d’Ambra', ['#cc7348', '#ffed91', '#422326'], '◇'],
    ['view-loading', 'loading', 'Orizzonte di Specchio', ['#4f8ac3', '#b9ffff', '#172642'], '▧'],
    ['echo-emote', 'emote', 'Segnale Specchio', ['#4f8ac3', '#b9ffff', '#172642'], '♫']
  ].forEach(([id, cat, name, colors, icon]) => add(id, cat, name, 2, colors, {icon}));
  const prestige = ['Recluta della Frontiera', 'Esploratore', 'Operatore', 'Veterano', 'Specialista',
    'Comandante', 'Élite', 'Spettro', 'Eroe della Frontiera', 'Leggenda Zero'].map((name, i) => {
    const number = i + 1, roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i];
    const colors = [RC[2 + i % 4], '#fff0b0', '#271e31'], source = 'Prestigio ' + roman;
    const rewards = [
      add('prestige-title-' + number, 'title', name, 4, colors, {source}),
      add('prestige-emblem-' + number, 'emblem', 'Ordine ' + roman, 4, colors, {icon: roman, source}),
      add('prestige-banner-' + number, 'banner', 'Stendardo ' + roman, 4, colors, {icon: roman, source})
    ];
    return {number, name, roman, rewards};
  });
  const rankNames = ['Bronzo', 'Argento', 'Oro', 'Platino', 'Diamante'].flatMap(name =>
    ['I', 'II', 'III'].map(n => name + ' ' + n)).concat('Élite', 'Campione', 'Leggenda');
  const ranks = rankNames.map((name, i) => {
    const colors = [RC[Math.min(5, Math.floor(i / 3))], '#fff0c1', '#192034'];
    const rewards = i > 0 && (i % 3 === 0 || i >= 15) ? [
      add('rank-title-' + i, 'title', 'Arena · ' + name, 4, colors, {source: 'Massimo stagionale in Arena'}),
      add('rank-emblem-' + i, 'emblem', 'Scudo · ' + name, 4, colors, {source: 'Massimo stagionale in Arena'}),
      add('rank-wrap-' + i, 'wrap', 'Giada d’Arena · ' + name, 4, colors, {source: 'Massimo stagionale in Arena'})
    ] : [];
    return {name, min: 70 * i + 14 * i * i, rewards};
  });
  const factions = [
    ['kairon', 'Divisione Kairon', 'Contiene le anomalie e studia le fonti di energia dell’isola.', 'contractsCompleted'],
    ['spectres', 'Gli Spettri', 'Segue registri e passaggi nascosti per ricostruire gli esperimenti di Eco.', 'secrets'],
    ['guardians', 'Guardiani della Frontiera', 'Mette in sicurezza i rifornimenti e protegge le squadre isolate.', 'chests']
  ].map(([id, name, description, metric]) => {
    const {colors, icon} = sets.find(set => set.id === id);
    const rewards = Object.fromEntries([[2, 'emblem', 'Insegna'], [4, 'title', 'Alleato'], [7, 'bag', 'Dotazione'], [10, 'skin', 'Uniforme']].map(([level, cat, label]) =>
      [level, add('faction-' + id + '-' + cat, cat, label + ' · ' + name, level < 7 ? 2 : 4, colors, {icon, source: 'Reputazione con ' + name})]));
    return {id, name, description, metric, colors, icon, rewards};
  });
  const factionNames = ['Sconosciuto', 'Recluta', 'Alleato', 'Operatore', 'Veterano', 'Fidato', 'Specialista', 'Comandante', 'Eroe', 'Leggenda'];
  const styles = [
    ['Desertica', '#bd9662'], ['Forestale', '#658e58'], ['Artica', '#c4edf3'], ['Carbonio', '#384457'],
    ['Neon', '#e479f7'], ['Vulcanica', '#ec623d'], ['Quantica', '#8a79ff'], ['Diamante', '#7fe0fa'], ['Leggendaria Zero', '#ffd470']
  ];
  const mastery = Object.fromEntries(Object.values(WEAPONS).map(w => {
    const source = 'Maestria · ' + w.name;
    return [w.id, Object.fromEntries([
      [5, add('mastery-' + w.id + '-emblem', 'emblem', 'Specialista · ' + w.name, 2, ['#80cfff', '#fff2ce', '#1e334b'], {source})],
      ...styles.map(([name, color], i) => [10 + 5 * i, add('mastery-' + w.id + '-' + (10 + 5 * i), 'wrap',
        name + ' · ' + w.name, Math.min(5, 1 + Math.floor(i / 2)), [color, '#f2f7ff', '#19242b'], {source, weapon: w.id})])
    ])];
  }));
  const levelRewards = Object.fromEntries([[5, 'Ricognitore'], [10, 'Custode'], [20, 'Esploratore delle Cime'], [30, 'Navigatore'],
    [40, 'Pioniere'], [50, 'Apripista'], [60, 'Guardia Scelta'], [70, 'Sentinella'], [80, 'Eroe dell’Isola'], [90, 'Avanguardia Zero'], [100, 'Centenario']].map(([level, name]) =>
    [level, add('level-title-' + level, 'title', name, 3, ['#9abbf6', '#f7e4c4', '#212638'], {source: 'Livello di carriera ' + level})]));
  const medalGroups = [
    ['Combattimento', 'kills', [1, 25, 100, 500, 1000], ['Primo sangue', 'Predatore', 'Inarrestabile']],
    ['Combattimento', 'killRecord', [5, 10, 20], ['Incursore', 'Dominio', 'Tempesta di piombo']],
    ['Sopravvivenza', 'topTen', [1, 10, 50, 150], ['Sopravvissuto']],
    ['Sopravvivenza', 'wins', [1, 10, 25, 50, 100], ['Campione della Frontiera', 'Campione', 'Veterano della Tempesta', 'Re della Frontiera', 'Leggenda della Frontiera']],
    ['Esplorazione', 'locations', [1, 4, 8, 13], ['Cartografo', 'Apripista dell’Isola', 'Orizzonti', 'Esploratore']],
    ['Esplorazione', 'chests', [5, 25, 100, 400]],
    ['Costruzioni', 'builds', [10, 50, 200, 1000], ['Costruttore', 'Ingegnere', 'Fortificatore', 'Architetto']],
    ['Costruzioni', 'demolished', [10, 50, 150, 500], ['Breccia', 'Assediante', 'Demolitore scelto', 'Demolitore']],
    ['Veicoli', 'vehicleTravel', [250, 1500, 5000, 20000], ['Al volante', 'Pilota', 'Pilota esperto', 'Asso del volante']],
    ['Lavoro di squadra', 'revives', [1, 5, 20, 50], ['Soccorritore', 'Squadra medica', 'Angelo custode', 'Medico da Campo']],
    ['Lavoro di squadra', 'assists', [1, 10, 50, 150], ['Spalla', 'Fuoco di supporto', 'Compagno fidato', 'Squadra d’acciaio']],
    ['Operazioni Kairon', 'contractsCompleted', [1, 10, 30, 60, 100], ['Operatore Kairon', 'Agente sul campo', 'Intervento rapido', 'Responsabile operativo', 'Agente Kairon']],
    ['Boss', 'bosses', [1, 5, 15, 25], ['Spezza-scudi', 'Colosso', 'Flagello dei boss', 'Cacciatore di Boss']],
    ['Collezionismo', 'sets', [1, 3, 5, 10], ['Curatore', 'Archivista', 'Custode di reliquie', 'Collezionista']],
    ['Progressione', 'careerPeak', [5, 25, 50, 100]],
    ['Progressione', 'mastered', [1, 3, 5, 10], ['Armaiolo', 'Specialista d’arsenale', 'Maestro delle Armi', 'Arsenale Zero']],
    ['Competizione', 'rankedGames', [1, 10, 30, 100], ['Contendente', 'Duellante', 'Veterano d’Arena', 'Gladiatore']],
    ['Obiettivi segreti', 'secrets', [1, 3, 6, 12], ['Il primo indizio', 'Spettro della Frontiera', 'Custode di Eco', 'Archivio proibito']],
    ['Obiettivi segreti', 'longKills', [1], ['Cecchino']]
  ];
  const labels = {
    games: 'partite concluse', kills: 'eliminazioni', killRecord: 'eliminazioni in una partita',
    topTen: 'piazzamenti nei primi dieci (Battle Royale)', wins: 'vittorie', locations: 'località principali diverse',
    chests: 'depositi o forzieri aperti', builds: 'strutture costruite', demolished: 'strutture costruite distrutte',
    vehicleTravel: 'metri a bordo', revives: 'rianimazioni', assists: 'assist', contractsCompleted: 'Operazioni Kairon completate',
    bosses: 'boss sconfitti', sets: 'collezioni complete', careerPeak: 'livello carriera raggiunto',
    mastered: 'armi a maestria 50', rankedGames: 'partite Arena', secrets: 'segreti distinti',
    longKills: 'eliminazioni oltre 500 unità', travel: 'metri percorsi', damage: 'danni inflitti',
    damageTaken: 'danni ricevuti', teamWins: 'vittorie di squadra', deaths: 'morti'
  };
  const icons = ['✦', '◇', '✧', '▧', '➤', '✚', '⬢', '▲', '▣', '★', '✪', '◈'];
  const medals = medalGroups.flatMap(([group, metric, targets, names = []], groupIndex) => targets.map((goal, i) => {
    const id = 'medal-' + metric + '-' + goal;
    const name = names[i] || (metric === 'chests' ? 'Rifornimenti' : 'Ascesa') + ' ' + goal;
    const rarity = metric === 'secrets' ? i + 2 : metric === 'wins' && goal === 100 ? 5 : i;
    const icon = icons[groupIndex % icons.length], colors = [RC[rarity], '#fcf2dc', '#262238'];
    const reward = names[i] ? add(id + '-title', 'title', name, rarity, colors, {icon, source: 'Medaglia ' + name}) : null;
    return {id, group, metric, goal, name, rarity, reward, icon, secret: group === 'Obiettivi segreti'};
  }));
  const seasonColors = ['#9b72f6', '#7affe1', '#211533'];
  const main = {
    1: ['skin', 'Ranger Zero', ['#556b94', '#83f0e2', '#18233d']],
    10: ['emblem', 'Segnale Kairon'], 20: ['pick', 'Lama Quantica'], 30: ['elimination', 'Impulso Dimensionale'],
    40: ['glider', 'Ali Dimensionali'], 50: ['skin', 'Operatore Neon', ['#38bcce', '#f67dc2', '#29204a']],
    60: ['bag', 'Reattore Zero'], 70: ['wrap', 'Frattura Instabile'],
    80: ['skin', 'Spettro', ['#44305f', '#d292fa', '#1b162b']],
    90: ['victory', 'Singolarità'], 100: ['skin', 'Comandante Kairon', ['#b55c37', '#ffcf82', '#261c26']]
  };
  const motifs = ['Prisma', 'Eco', 'Intervallo', 'Apertura', 'Orbita', 'Vortice', 'Risonanza', 'Parallasse', 'Nucleo', 'Rifrazione'];
  const hues = ['#906cf2', '#44bdc0', '#a8bee6', '#d47bba', '#eb986d'];
  const tracks = Array.from({length: 150}, (_, i) => {
    const level = i + 1, milestone = main[level], bonus = level > 100;
    const kinds = bonus ? ['skin', 'emblem', 'title', 'trail', 'elimination', 'victory', 'wrap'] :
      ['emote', 'banner', 'skin', 'loading', 'trail', 'title', 'glider', 'emblem', 'wrap', 'bag', 'pick', 'victory', 'elimination'];
    const [cat, name, colors = [hues[i % hues.length], i % 3 ? '#8df8e3' : '#ffe5a2', '#211934']] =
      milestone || [kinds[i % kinds.length], motifs[i % motifs.length] + ' · ' +
        (bonus ? ['Dorato', 'Energetico', 'Oscuro', 'Iridescente', 'Prismatico'][Math.floor((i - 100) / 10)] + ' ' + level : 'Vettore ' + level)];
    const premium = bonus || !!milestone && level >= 20;
    const variantOf = bonus && cat === 'skin' ? 's02-' + [1, 50, 80, 100][i % 4] : undefined;
    const paint = variantOf || bonus ? [['#d3a247', '#fff0bd', '#281d25'], ['#4fc4df', '#c7ff9a', '#172239'],
      ['#402863', '#d28fff', '#151526'], ['#aa77ce', '#8af6ed', '#2a234b'], ['#db675e', '#ffda93', '#36274a']][Math.floor((i - 100) / 10)] : milestone?.[2] || colors;
    const item = {item: add('s02-' + level, cat, name, bonus ? 4 + i % 2 : milestone ? (level === 100 ? 4 : 3) : 1 + i % 3,
      paint, {source: 'Frattura Dimensionale · ' + (premium ? 'Premium' : 'Gratuito') + ' ' + level,
        icon: icons[i % icons.length], variantOf, animated: bonus && cat === 'emblem'})};
    const extraPremium = premium ? null : i % 5 === 2 ? {coins: 60} : {item: add('s02-premium-' + level,
      ['wrap', 'trail', 'banner', 'emote', 'emblem', 'loading', 'victory'][i % 7], 'Spettro di fase · ' + level,
      2 + i % 3, [hues[(i + 2) % hues.length], '#efd2ff', '#211934'], {source: 'Frattura Dimensionale · Premium ' + level, icon: icons[(i + 3) % icons.length]})};
    return {level, free: bonus ? null : premium ? {coins: 35 + (level % 10 === 0 ? 20 : 0)} : item,
      premium: premium ? item : extraPremium};
  });
  const horizonColors = ['#69a0d4', '#b5f9dc', '#212743'];
  const horizonMotifs = ['Sestante', 'Portolano', 'Antenna', 'Meridiano', 'Faro', 'Cresta', 'Aliseo', 'Bussola', 'Equinozio', 'Vetta'];
  const horizonTracks = Array.from({length: 150}, (_, i) => {
    const level = i + 1, bonus = level > 100;
    const freeKinds = ['skin', 'emote', 'emblem', 'wrap', 'pick', 'bag', 'loading', 'banner', 'trail', 'title'];
    const premiumKinds = ['victory', 'glider', 'elimination', 'banner', 'wrap', 'emblem', 'title', 'skin', 'trail', 'loading'];
    const palette = ['#69a0d4', '#61c9b0', '#f3a56a', '#a990e8', '#d2c077'];
    const create = (lane, kind, color) => ({item: add('s03-' + lane + '-' + level, kind,
      horizonMotifs[i % horizonMotifs.length] + ' · ' + (lane === 'free' ? 'Rilievo ' : bonus ? 'Anomalia ' : 'Rotta ') + level,
      bonus ? 4 + i % 2 : 1 + (i + (lane === 'premium' ? 1 : 0)) % 4, [color, horizonColors[1], horizonColors[2]],
      {source: 'Rotta Zenith · ' + (lane === 'free' ? 'Gratuito' : 'Premium') + ' ' + level,
        icon: icons[i % icons.length], animated: bonus && kind === 'emblem'})});
    return {level, free: bonus ? null : i % 7 === 5 ? {coins: 50} :
      create('free', freeKinds[i % freeKinds.length], palette[i % palette.length]),
      premium: !bonus && i % 6 === 4 ? {coins: 65} :
        create('premium', premiumKinds[(i + 1) % premiumKinds.length], palette[(i + 2) % palette.length])};
  });
  const seasons = [{
    id: 's02', name: 'Stagione 02 — Frattura Dimensionale', theme: 'Frattura Dimensionale',
    description: 'Un varco tra Eco e Zenith ha spezzato il segnale di Kairon. Recupera i registri e segui le anomalie attraverso l’isola.',
    start: Date.UTC(2026, 11, 1), end: Date.UTC(2027, 5, 1), colors: seasonColors,
    premium: economy.premium, xp: economy.seasonXP, tracks, rankReset: 0,
    missions: [['contractsCompleted', 12, 'Ricostruisci il segnale'], ['damage', 6500, 'Linea di contenimento'],
      ['games', 25, 'Diario di schieramento'], ['wins', 8, 'Controllo della Frattura']],
    event: {name: 'Segnali dalla Frattura', metric: 'newSecrets', goal: 3, coins: 100},
    shop: [add('s02-merchant-trail', 'trail', 'Polvere di fase', 3, seasonColors, {source: 'Negozio stagionale'}),
      add('s02-merchant-emote', 'emote', 'Segnale dal Varco', 2, seasonColors, {source: 'Negozio stagionale', icon: '◇'})]
  }, {
    id: 's03', name: 'Stagione 03 — Rotta Zenith', theme: 'Rotta Zenith',
    description: 'Il segnale è tornato. Da Zenith, i cartografi aprono una rotta tra le stazioni e le torri della Frontiera.',
    start: Date.UTC(2027, 5, 1), end: Date.UTC(2027, 11, 1), colors: horizonColors,
    premium: economy.premium, xp: economy.seasonXP, tracks: horizonTracks, rankReset: 0,
    missions: [['vehicleTravel', 4400, 'Mappa delle rotte'], ['chests', 45, 'Casse di vettovagliamento'],
      ['topTen', 12, 'Zona di rilevamento'], ['contractsCompleted', 15, 'Collaudo Zenith']],
    event: {name: 'Rotta di ricognizione', metric: 'travel', goal: 9500, coins: 120},
    shop: [add('s03-merchant-glider', 'glider', 'Vela del meridiano', 3, horizonColors, {source: 'Negozio stagionale'})]
  }];
  const daily = [['chests', 4, 'Scorte immediate'], ['travel', 650, 'Ricognizione rapida'], ['kills', 4, 'Pattuglia di risposta'],
    ['damage', 450, 'Fuoco di copertura'], ['games', 2, 'Doppio schieramento'], ['contractsCompleted', 1, 'Canale Kairon']];
  const weekly = [['topTen', 6, 'Zona sicura'], ['games', 9, 'Rotazione della Frontiera'], ['builds', 28, 'Copertura avanzata'],
    ['chests', 18, 'Riserva strategica'], ['kills', 22, 'Pressione costante'], ['vehicleTravel', 1600, 'Convoglio']];
  return {day, economy, categories, items, sets, prestige, ranks, factions, factionNames, mastery,
    levelRewards, medals, labels, seasons, daily, weekly};
})();
