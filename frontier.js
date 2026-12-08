// Oltre la Frontiera. World coordinates remain compatible with the 1.1 island.
const FRONTIER_SIZE = 17920;
const sameLayer = (a, b) => (a.layer || '') === (b.layer || '');
const FRONTIER_SITES = [
  ['SELVA DI GIADA', 3700, 4480, 1060, '#397b62', '#a8cf77', 'Canopia', 'grove', 'wood'],
  ['CRIPTA NORD', 7000, 2960, 810, '#61777e', '#79ddd1', 'Reparto criogenico', 'radar', 'field'],
  ['BORGO AURORA', 10440, 4500, 830, '#a39986', '#ffd391', 'Piazza del mercato', 'market', 'town'],
  ['LAGO SPECCHIO', 7760, 6940, 1190, '#5e9d8b', '#a8f3eb', 'Piattaforma Specchio', 'antenna', 'field'],
  ['CIME DI RAME', 11840, 7340, 1020, '#a77d5f', '#fdba76', 'Cava Est', 'mine', 'works'],
  ['PORTO AMBRA', 3420, 9280, 900, '#7b8d85', '#ffe184', 'Scalo commerciale', 'crane', 'port'],
  ['OFFICINE ORIONE', 10200, 9880, 920, '#6d827e', '#ffd373', 'Linea di montaggio', 'robot', 'works'],
  ['BAIA DEL FARO', 5960, 12120, 960, '#a79873', '#ffedb0', 'Faro della Baia', 'beacon', 'wood'],
  ['ISOLA ECO', 12400, 12400, 790, '#655c88', '#ca9afe', 'Nucleo Eco', 'core', 'field'],
  ['DISTRETTO NEON', 2420, 6530, 1020, '#514675', '#ff74ec', 'Torre olografica', 'neon', 'neon'],
  ['AVAMPOSTO POLARE', 10470, 1810, 1190, '#c6dee3', '#d2f7ff', 'Radar climatico', 'radar', 'polar'],
  ['CRATERE ZERO', 10350, 15180, 1190, '#55444c', '#ffc069', 'Caldera', 'core', 'volcanic'],
  ['STAZIONE ZENITH', 15160, 8780, 1120, '#8295a1', '#ffaf77', 'Rampa di lancio', 'rocket', 'zenith']
];

const FRONTIER_PALETTES = {
  neon: ['#413b63', '#ac6bcc', '#312e53'],
  polar: ['#a0bbc5', '#e7f2ef', '#718f9e'],
  volcanic: ['#644c51', '#ad765e', '#423742'],
  zenith: ['#a6b0b0', '#e1d9cc', '#617784']
};

function expandFrontier(island) {
  const prop = (...args) => island.addProp(...args);
  const road = (w, p, dirt = false) => island.roads.push({w, p, dirt});
  island.size = FRONTIER_SIZE;
  island.layers = new Map();
  island.links = [];
  island.devices = [];
  island.landmarks = [];
  island.sites = FRONTIER_SITES;
  island.waterways = [
    {p: [[2890, 3930], [3250, 4090], [3650, 4200], [4190, 4040], [4710, 3720]], width: 74}
  ];
  island.landPads = [
    {x: 7985, y: 6765, rx: 285, ry: 173, color: '#719b8c'},
    {x: 8120, y: 7170, rx: 128, ry: 90, color: '#a5b88a'},
    {x: 7300, y: 6980, rx: 120, ry: 88, color: '#9ab186'}
  ];
  island.hazards = [
    {x: 10350, y: 15180, rx: 610, ry: 460, color: '#f67a38', kind: 'lava'},
    {x: 10900, y: 15630, rx: 300, ry: 120, color: '#ff8238', kind: 'lava'},
    {x: 12400, y: 12400, rx: 135, ry: 120, color: '#c489ff', kind: 'anomaly'},
    {x: 10050, y: 1530, rx: 490, ry: 265, color: '#9ed3e0', kind: 'ice'}
  ];
  // Overlapping headlands extend the original shoreline without moving its landmarks.
  for (const poly of [
    [[1350, 4920], [2100, 4930], [3550, 5480], [4000, 6970], [3480, 8150], [1980, 8600], [760, 7820], [590, 6560], [880, 5600]],
    [[7460, 1750], [8350, 970], [9200, 535], [10670, 540], [11840, 1130], [12670, 2220], [11850, 3380], [10000, 3320], [8020, 3060]],
    [[12600, 6760], [14520, 6650], [15940, 7070], [16910, 7990], [16680, 9240], [15810, 10380], [14250, 10340], [12500, 9700], [12120, 8340]],
    [[8110, 12640], [10250, 12720], [11520, 13790], [12400, 15050], [11970, 16300], [10830, 17040], [8960, 16900], [7680, 15860], [7300, 14700]],
    [[1250, 8800], [2410, 8200], [3400, 8730], [3280, 10350], [2230, 11490], [970, 10940], [610, 10110]],
    [[1260, 11100], [2800, 10600], [3930, 11230], [4450, 12350], [3710, 13690], [2140, 13850], [1070, 12890]]
  ]) island.coasts.push(island.roughCoast(poly, 53));

  road(112, [[2420, 6520], [3040, 6520], [3920, 6380], [4440, 6600]]);
  road(105, [[2420, 6520], [2210, 7710], [2620, 9170], [2960, 9280]]);
  road(91, [[7600, 3420], [8530, 2690], [9560, 2250], [10470, 1990], [11140, 2510], [11080, 3810], [11080, 4520]]);
  road(116, [[12140, 7320], [13170, 7670], [14400, 8740], [15160, 8780], [16000, 8550]]);
  road(99, [[15160, 8780], [14690, 9470], [13510, 9510], [11560, 9200]]);
  road(92, [[8160, 11680], [8940, 13020], [9470, 14180], [9600, 15180], [11130, 15180], [11550, 15750]]);
  road(74, [[9470, 14180], [10550, 14230], [11550, 14580], [11550, 15750], [10630, 16330], [9440, 16040], [9600, 15180]], true);
  road(75, [[2620, 9170], [2260, 10600], [2140, 11450], [2660, 12660], [3540, 12860], [4340, 11800]], true);
  road(70, [[3700, 4620], [3700, 4170], [3850, 3780], [4580, 3560]], true);
  road(85, [[6840, 6840], [7760, 6840], [8590, 6840], [9540, 6640]]);
  road(85, [[7760, 6840], [8050, 7140], [8280, 7580], [9630, 7560]]);
  road(59, [[7300, 6980], [7300, 6840]], true);
  road(65, [[7985, 6765], [7985, 6840]], true);
  road(86, [[10500, 10400], [11120, 11100], [11500, 11800], [11850, 12445], [12370, 12445]], true);
  road(80, [[3210, 9310], [2830, 9510], [2060, 9490], [1790, 9300]]);
  road(55, [[5960, 12120], [5440, 12380], [5090, 12680], [4460, 12730]], true);
  island.makeMasks();

  const furnish = (x, y, w, h, direction, style, name) => {
    if ([[x + 14, y + 14], [x + w - 14, y + h - 14], [x + w / 2, y + h / 2]].some(([px, py]) => island.water(px, py))) return null;
    if (island.buildings.some(b => x < b.x + b.w + 36 && x + w + 36 > b.x && y < b.y + b.h + 36 && y + h + 36 > b.y)) return null;
    island.props = island.props.filter(p => !p.solid || p.x + p.r < x - 20 || p.x - p.r > x + w + 20 || p.y + p.r < y - 20 || p.y - p.r > y + h + 20);
    const building = island.createHouse(x, y, w, h, direction, style);
    building.sign = name;
    prop('chest', x + w * .73, y + h * .31, 12, 72, false, {quality: 0});
    return building;
  };

  function device(kind, x, y, name, extra = {}) {
    const item = prop(kind, x, y, 19, 100, false, {name, frontier: true, ...extra});
    island.devices.push(item);
    return item;
  }

  function link(a, b, mode = 'level', hidden = false) {
    const kind = {level: 'stairs', portal: 'portal', zip: 'zip', tunnel: 'tunnel'}[mode];
    const make = (from, to) => device(kind, from.x, from.y, to.name, {
      layer: from.layer, pair: {x: to.x, y: to.y, layer: to.layer},
      fromName: from.name, hidden
    });
    const first = make(a, b), second = make(b, a);
    island.links.push(first, second);
    return first;
  }

  function layer(id, name, x, y, color, log, {roof = false, vault = false} = {}) {
    const room = {id, name, x: x - 260, y: y - 172, w: 520, h: 344, color, roof};
    island.layers.set(id, room);
    const wall = (dx, dy, w, h, gate = false) => {
      const o = {x: x + dx, y: y + dy, w, h, fixed: true, layer: id, gate};
      room.parts.push(o);
      if (gate) device('door', o.x + w / 2, o.y + h / 2, 'Porta blindata', {layer: id, wall: o});
    };
    room.parts = [];
    room.fixtures = [
      {x: x - 212, y: y - 100, w: 54, h: 26},
      {x: x - 212, y: y + 93, w: 64, h: 24},
      {x: x + 157, y: y + 89, w: 62, h: 30},
      {x: x + 48, y: y - 126, w: 54, h: 23}
    ];
    for (const fixture of room.fixtures) {
      room.parts.push({...fixture, fixed: true, layer: id, fixture: true});
    }
    wall(-260, -172, 520, 12);
    wall(-260, 160, 520, 12);
    wall(-260, -160, 12, 320);
    wall(248, -160, 12, 320);
    wall(-7, -160, 14, 108);
    wall(-7, 52, 14, 108);
    if (!roof) wall(-7, -52, 14, 104, true);
    for (const [dx, dy] of [[-94, 90], [91, -90]]) prop('crate', x + dx, y + dy, 19, 95, true, {layer: id});
    device('log', x - 123, y - 107, 'Registro Kairon', {layer: id, message: log});
    const cache = {layer: id, quality: 2, locked: vault};
    const chest = prop(vault ? 'vault' : 'chest', x + 169, y - 88, 16, 120, false, {...cache, frontier: vault, name: 'Caveau Kairon'});
    if (vault) device('generator', x + 102, y + 95, 'Alimenta il caveau', {layer: id, target: chest});
    island.lootSpots.push({x: x - 150, y: y + 85, layer: id, quality: 1}, {x: x + 123, y, layer: id, quality: 1});
    room.west = {x: x - 190, y, layer: id, name};
    room.east = {x: x + 190, y, layer: id, name};
    return room;
  }

  const developments = [
    [['Campo abbandonato', -270, 165], ['Rovine Kairon', 145, -245, 142, 106]],
    [['Alloggi perimetrali', 275, 126], ['Sicurezza', -312, 132]],
    [['Mercato', -290, 142], ['Deposito civico', 245, -239, 191, 131], ['Residenze', 296, 135]],
    [['Laboratorio Specchio', 155, -238, 172, 108], ['Capanno est', 625, 85]],
    [['Deposito minerario', -256, 150], ['Frantoio', 180, -242, 172, 130], ['Cava', 300, 180]],
    [['Terminal merci', -335, -230, 215, 125], ['Dogana', 220, 165], ['Carburante', -265, 150]],
    [['Hangar Orione', -312, -239, 220, 138], ['Officina veicoli', 180, 130], ['Laboratorio', -268, 154]],
    [['Rifugio del guardiano', -312, 155], ['Casa costiera', 220, -233]],
    [['Rovine sperimentali', -270, -186], ['Laboratorio Eco', 112, 137, 175, 130]],
    [['Galleria commerciale', -385, -271, 225, 148], ['Laboratorio fotonico', 152, -285, 207, 159], ['Torre emitter', -338, 165, 165, 163], ['Mercato deserto', 150, 178, 212, 150], ['Nodo telecom', 430, 50, 140, 123]],
    [['Hangar polare', -384, 120, 239, 154], ['Laboratorio climatico', 154, -202, 228, 134], ['Bunker bianco', 266, 205, 155, 112], ['Corpo di guardia', -265, -249]],
    [['Laboratorio collassato', -708, -435, 204, 138], ['Deposito basaltico', 655, 180, 173, 132], ['Stazione geotermica', -563, 454, 183, 142]],
    [['Centro controllo', -355, -330, 230, 164], ['Hangar orbitale', 180, -320, 278, 177], ['Sistemi energetici', -305, 154, 224, 153], ['Deposito tecnologico', 165, 178, 215, 142], ['Sicurezza lancio', 487, 156, 169, 126]]
  ];

  for (const [i, site] of FRONTIER_SITES.entries()) {
    const [name, x, y, radius, , accent, sign, icon, style] = site;
    if (i >= 9) island.pois.push({name, x, y, major: true});
    island.landmarks.push({x, y, r: i === 11 ? 116 : 76, sign, icon, accent, name});
    for (const [label, dx, dy, w = 151, h = 108] of developments[i]) furnish(x + dx, y + dy, w, h, dy < 0 ? 'S' : 'N', style, label);
    for (let k = 0; k < 35; k++) {
      const theta = island.rand() * Math.PI * 2, distance = island.between(260, radius * .94);
      const px = x + Math.cos(theta) * distance, py = y + Math.sin(theta) * distance;
      if (!island.free(px, py) || island.roadCell[island.index(px, py)] || island.hazardAt(px, py, 'lava') || island.nearHouse(px, py, 36)) continue;
      const kind = i === 0 ? (k % 3 ? 'bush' : 'tree') : i === 10 ? (k % 2 ? 'pine' : 'rock') :
        [4, 8, 11].includes(i) ? 'rock' : [2, 5, 6, 9, 12].includes(i) ? 'crate' : 'bush';
      const detail = i === 10 ? 'snow' : [4, 8, 11].includes(i) && k % 3 === 0 ? 'crystal' : '';
      prop(kind, px, py, island.between(14, 32), 90, kind !== 'bush', {detail, accent});
    }
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI * 2 / 10;
      island.lootSpots.push({...island.safePoint(x + Math.cos(a) * 365, y + Math.sin(a) * 305), quality: 0});
    }
    if (i >= 9) {
      const p = island.safePoint(x + 78, y + 207), kind = i === 10 ? 'rover' : i === 12 ? 'truck' : 'car';
      island.vehicles.push({...p, kind, angle: 0, hp: 380, maxHp: 380, fuel: 100, speed: 0, driver: null});
    }
  }

  for (const [name, x, y, style] of [
    ['RIFUGIO DELLE DUNE', 2710, 12480, 'wood'], ['POSTO RADIO KAIRON', 1890, 10520, 'field'],
    ['RIMESSA DELLE MAREE', 3250, 12900, 'port'], ['OSSERVATORIO BOREALE', 8900, 1370, 'polar'],
    ['PRESIDIO EST', 15980, 8180, 'zenith'], ['SERRA BASALTICA', 9320, 16100, 'volcanic'],
    ['RIFUGIO DEL FRASSINO', 8170, 14500, 'wood'], ['STAZIONE DI SERVIZIO', 14220, 9430, 'works'],
    ['POSTAZIONE COSTIERA', 3670, 11920, 'field'], ['FATTORIA SALMASTRA', 2490, 11350, 'wood']
  ]) {
    if (!furnish(x - 70, y - 90, 140, 106, 'S', style, name)) continue;
    island.pois.push({name, x, y, minor: true});
    island.lootSpots.push(island.safePoint(x + 95, y + 55));
  }

  function access(room, x, y, name, hidden = false, side = 'west') {
    const p = island.safePoint(x, y);
    const endpoint = link({...p, name}, room[side], 'level', hidden);
    return endpoint;
  }
  const cripta = layer('cripta', 'Cripta Nord · B1', 7000, 2960, '#526b76', 'Le letture di Specchio crescono in sincronia con Eco. Il reparto ha sigillato i campioni.', {vault: true});
  access(cripta, 7010, 2900, 'Cripta Nord · ingresso');
  access(cripta, 7370, 3110, 'Cripta Nord · uscita di servizio', true, 'east');
  const selva = layer('selva', 'Selva di Giada · Grotta', 3700, 4480, '#526d62', 'Le rovine precedono l’arrivo di Kairon. Il simbolo sul pilastro coincide con i diagrammi di Eco.');
  access(selva, 3910, 4290, 'Sentiero delle rovine', true);
  access(selva, 3470, 4290, 'Campo della Selva', true, 'east');
  const torre = layer('aurora-1', 'Borgo Aurora · Piano 1', 10440, 4500, '#a08771', 'Ultimo avviso comunale. Il deposito di Porto Ambra resta chiuso ai civili.');
  const roof = layer('aurora-tetto', 'Borgo Aurora · Tetto', 10440, 4500, '#89968b', 'Dalla torre si osservano i segnali dell’Antenna Zenith.', {roof: true});
  access(torre, 10455, 4605, 'Piazza del mercato');
  link({...torre.east, name: torre.name}, {...roof.west, name: roof.name});
  access(roof, 10730, 4640, 'Scala antincendio', false, 'east');

  const mine = layer('miniera', 'Cime di Rame · Galleria', 11840, 7340, '#8a6e59', 'Filone di rame interrotto da una vena luminosa. Trasporto di emergenza verso Zenith.');
  access(mine, 11760, 7200, 'Ingresso della cava');
  access(mine, 12180, 7660, 'Montacarichi est', false, 'east');

  const ship = layer('cargo', 'Cargo Ambra · Stiva', 2000, 9500, '#6c8289', 'Manifesto 37. Casse refrigerate per Avamposto Polare. Il resto del carico è diretto a Eco.');
  access(ship, 2050, 9490, 'Rampa del Cargo Ambra');
  access(ship, 1790, 9300, 'Portello del Cargo Ambra', false, 'east');
  const cabin = layer('cargo-cabine', 'Cargo Ambra · Cabine', 1950, 9370, '#7f7971', 'Diario di coperta. Le luci sulla Baia si sono spente poco dopo la chiamata di soccorso.');
  link({...ship.east, x: ship.east.x - 75, name: ship.name}, cabin.west);
  access(cabin, 1940, 9340, 'Passerella di coperta', false, 'east');
  island.landmarks.push({x: 1900, y: 9320, r: 145, icon: 'ship', sign: 'Cargo Ambra', accent: '#ffe184'});
  island.landmarks.push({x: 1960, y: 9400, r: 67, icon: 'market', sign: 'Cabina di coperta', accent: '#ffe184'});

  const bay = layer('baia', 'Baia del Faro · Grotta marina', 5960, 12120, '#557b84', 'Il vecchio faro trasmette ancora il segnale di evacuazione. Aprire il deposito prima dell’alta marea.', {vault: true});
  access(bay, 5730, 12250, 'Rifugio costiero', true);
  access(bay, 5500, 12520, 'Molo occidentale', true, 'east');

  const eco = layer('eco', 'Isola Eco · Laboratorio isolato', 12400, 12400, '#685785',
    'Revisione del Protocollo Eco. Il nucleo risponde ai campioni della Selva. Bloccare la risonanza prima del prossimo trasferimento.');
  access(eco, 12620, 12590, 'Pozzo del laboratorio', true);
  access(eco, 12220, 12645, 'Cunicolo di raffreddamento', true, 'east');

  const neon = layer('neon', 'Distretto Neon · Servizi', 2420, 6530, '#635687', 'Quando è mancata la rete, gli ologrammi hanno continuato a ripetere l’ultimo messaggio.');
  access(neon, 2150, 6530, 'Passaggio commerciale');
  access(neon, 2730, 6540, 'Nodo telecom', false, 'east');
  const polar = layer('polare', 'Avamposto Polare · Ghiacciaio', 10470, 1810, '#7392a6', 'Il freddo rallenta le reazioni. Lo stesso campione a Cratere Zero non ha superato la soglia.');
  access(polar, 10480, 2025, 'Radar climatico');
  access(polar, 10890, 2010, 'Hangar di servizio', false, 'east');
  const crater = layer('cratere', 'Cratere Zero · Condotto', 10350, 15180, '#89584f', 'La perforazione ha raggiunto il condotto naturale prima dell’ordine di arresto.', {vault: true});
  access(crater, 9635, 15030, 'Passerella occidentale');
  access(crater, 11115, 15180, 'Passerella orientale', false, 'east');
  const zenith = layer('zenith', 'Stazione Zenith · Manutenzione', 15160, 8780, '#698297', 'Finestra orbitale annullata. I dati del nucleo confermano che la sorgente di Eco è ancora attiva.', {vault: true});
  access(zenith, 14920, 8780, 'Centro controllo');
  access(zenith, 15410, 8780, 'Deposito tecnologico', false, 'east');

  const surfaceLink = (mode, a, b) => link({...island.safePoint(...a.slice(0, 2)), name: a[2]}, {...island.safePoint(...b.slice(0, 2)), name: b[2]}, mode);
  surfaceLink('zip', [11650, 7120, 'Cava Est'], [12720, 7730, 'Torre panoramica']);
  surfaceLink('portal', [12630, 12450, 'Isola Eco'], [15010, 9190, 'Stazione Zenith']);
  surfaceLink('tunnel', [9370, 14020, 'Passo di Cratere Zero'], [9180, 12980, 'Colle delle Felci']);
  const tower = island.safePoint(12730, 7705);
  for (const o of island.props) {
    if (!o.pair || o.frontier) continue;
    const nearest = FRONTIER_SITES.reduce((best, site) =>
      Math.hypot(site[1] - o.pair.x, site[2] - o.pair.y) < Math.hypot(best[1] - o.pair.x, best[2] - o.pair.y) ? site : best);
    o.name = nearest[0];
  }
  island.landmarks.push({...tower, r: 53, icon: 'radar', sign: 'Torre panoramica', accent: '#fdba76'});
  for (const [x, y, sign] of [[7480, 6690, 'Pontile nord'], [7310, 7000, 'Isolotto delle canne'], [8140, 7180, 'Zattera di ricerca']]) {
    island.landmarks.push({x, y, r: 43, icon: 'deck', sign, accent: '#afe7da'});
  }
  island.landmarks.push({x: 5410, y: 12680, r: 67, icon: 'deck', sign: 'Pontile del faro', accent: '#e5d6ac'});
  const station = island.safePoint(14165, 9435);
  prop('pump', station.x, station.y, 13, 105);
  device('workbench', 10220, 9815, 'Banco armi Orione');
  device('repair', 10320, 9720, 'Officina Orione');
  device('log', 7970, 6870, 'Registro di Specchio', {message: 'La sorgente non nasce nel lago. Le correnti la trasportano qui dalle strutture di Eco.'});
  device('log', 12610, 12280, 'Ultimo segnale di Eco', {message: 'Il portale è stabile verso Zenith. Attraversare solo dopo la dispersione dell’anomalia.'});
  device('submerged', 7560, 7110, 'Recupera il deposito sommerso', {quality: 1});
  island.vehicles.push({kind: 'boat', x: 7620, y: 7070, angle: 0, hp: 300, maxHp: 300, fuel: 100, speed: 0, driver: null});
  for (const [x, y] of [[7120, 2930], [14650, 8710], [2620, 9460], [10470, 16200]]) {
    island.guardSpots ||= [];
    island.guardSpots.push(island.safePoint(x, y));
  }
}


function paintFrontierTerrain(island, c) {
  for (const [, x, y, radius, color] of island.sites || []) {
    const shade = c.createRadialGradient(x, y, radius * .44, x, y, radius);
    shade.addColorStop(0, color);
    shade.addColorStop(1, color + '00');
    island.oval(c, x, y, radius, radius, shade);
    c.fillStyle = '#e2e8cf2c';
    for (let k = 0; k < 84; k++) {
      const t = k * 2.399963, r = radius * Math.sqrt((k + 1) / 85) * .85;
      c.fillRect(x + Math.cos(t) * r, y + Math.sin(t) * r, 7 + k % 5 * 2, 2 + k % 3);
    }
  }
  for (const h of island.hazards || []) {
    island.oval(c, h.x, h.y, h.rx + 40, h.ry + 40, h.kind === 'ice' ? '#bdd7d9' : '#372f3c');
    island.oval(c, h.x, h.y, h.rx, h.ry, h.color);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399963, x = h.x + Math.cos(a) * h.rx * .7, y = h.y + Math.sin(a) * h.ry * .68;
      island.stroke(c, [[x - 25, y + 7], [x, y], [x + 29, y + 6]], 3, h.kind === 'ice' ? '#dcf8fa' : '#ffe094');
    }
  }
}

function drawFrontierLandmark(c, o, t = 0, reduced = false) {
  const {x, y, accent, icon, r} = o;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#17232855';
  c.beginPath(); c.ellipse(8, 11, r, r * .48, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 3;
  c.fillStyle = '#394750';
  c.strokeStyle = accent;
  if (icon === 'deck') {
    c.fillStyle = '#ad9376';
    c.fillRect(-r, -20, r * 2, 40);
    c.strokeRect(-r, -20, r * 2, 40);
    for (let i = -r + 10; i < r; i += 9) c.fillRect(i, -19, 3, 38);
  } else if (icon === 'core') {
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(0, 0, r * (.46 + i * .24), r * (.29 + i * .17), 0, 0, Math.PI * 2);
      c.fillStyle = i ? '#41465044' : '#3a294b';
      c.fill(); c.stroke();
    }
    c.fillStyle = accent;
    c.beginPath(); c.moveTo(-14, 3); c.lineTo(-7, -34); c.lineTo(12, -43); c.lineTo(26, -5); c.lineTo(4, 17); c.closePath(); c.fill();
  } else if (icon === 'rocket') {
    c.strokeRect(-66, -48, 132, 96);
    c.fillRect(-66, -48, 132, 96);
    for (let i = -54; i < 58; i += 14) c.strokeRect(i, 36, 7, 7);
    c.fillStyle = '#d9e3de';
    c.beginPath(); c.moveTo(-25, 30); c.lineTo(-12, -38); c.lineTo(0, -72); c.lineTo(13, -38);
    c.lineTo(27, 30); c.lineTo(13, 24); c.lineTo(0, 36); c.lineTo(-13, 24); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#537e9a'; c.fillRect(-6, -29, 12, 14);
  } else if (icon === 'beacon') {
    if (!reduced) {
      c.save(); c.rotate(t * .62);
      const beam = c.createLinearGradient(0, 0, 362, 0);
      beam.addColorStop(0, '#fff2a875'); beam.addColorStop(1, '#fff2a800');
      c.fillStyle = beam;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(362, -36); c.lineTo(362, 36); c.closePath(); c.fill(); c.restore();
    }
    c.fillStyle = '#e6debf'; c.fillRect(-18, -38, 36, 65);
    c.fillStyle = '#be6357'; c.fillRect(-18, -22, 36, 12); c.fillRect(-18, 12, 36, 10);
    c.fillStyle = accent; c.fillRect(-12, -41, 24, 15); c.strokeRect(-12, -41, 24, 15);
  } else if (icon === 'ship') {
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r + 43, -52); c.lineTo(r - 26, -52);
    c.lineTo(r, -19); c.lineTo(r, 48); c.lineTo(-r + 48, 48); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#718284'; c.fillRect(-r + 45, -43, r * 1.61, 82);
    for (let i = -75; i <= 76; i += 52) {
      c.fillStyle = i % 2 ? '#a9795b' : '#739395'; c.fillRect(i, -29, 43, 26); c.strokeRect(i, -29, 43, 26);
    }
  } else if (['radar', 'antenna', 'neon'].includes(icon)) {
    c.fillRect(-52, -27, 104, 57);
    c.strokeRect(-52, -27, 104, 57);
    c.save(); c.rotate(icon === 'neon' ? 0 : t * .48);
    c.beginPath(); c.ellipse(0, 0, 35, icon === 'neon' ? 23 : 12, 0, 0, Math.PI * 2); c.stroke();
    if (icon === 'neon') {
      c.fillStyle = '#a576ff47'; c.fill();
      c.strokeRect(-25, -25 - Math.sin(t * 3) * 4, 50, 37);
    }
    c.beginPath(); c.moveTo(-27, 0); c.lineTo(36, 0); c.stroke(); c.restore();
  } else {
    c.fillRect(-r * .7, -31, r * 1.4, 62);
    c.strokeRect(-r * .7, -31, r * 1.4, 62);
    for (let i = -36; i < 48; i += 24) {
      c.fillStyle = accent; c.fillRect(i - 6, -16, 13, 32);
      c.fillStyle = '#33444b'; c.fillRect(i - 3, -9, 8, 16);
    }
    if (['mine', 'crane', 'robot'].includes(icon)) {
      c.beginPath(); c.moveTo(-24, 23); c.lineTo(-17, -47); c.lineTo(46, -47); c.lineTo(38, -20); c.stroke();
    }
  }
  if (!reduced) txt(c, o.sign, 0, r * .58 + 12, accent, 12);
  c.restore();
}

function drawFrontierRoom(c, room, view, schematic = false) {
  c.fillStyle = '#151d29';
  c.fillRect(view.x, view.y, view.w, view.h);
  c.fillStyle = room.color;
  c.fillRect(room.x, room.y, room.w, room.h);
  c.fillStyle = '#eff5df1e';
  for (let i = 20; i < room.w; i += 32) c.fillRect(room.x + i, room.y + 13, 1, room.h - 26);
  for (let i = 20; i < room.h; i += 32) c.fillRect(room.x + 13, room.y + i, room.w - 26, 1);
  c.fillStyle = '#d1d9a25c';
  c.fillRect(room.x + 12, room.y + room.h / 2 - 24, room.w - 24, 48);
  for (const p of room.parts) {
    if (p.fixture) {
      c.fillStyle = '#394c55';
      c.fillRect(p.x, p.y, p.w, p.h);
      c.fillStyle = '#b6dadd';
      for (let i = 4; i < p.w - 6; i += 15) c.fillRect(p.x + i, p.y + 5, 8, 4);
      continue;
    }
    c.fillStyle = p.gate ? p.open || schematic ? '#77daba' : '#e28e51' : '#283a44';
    c.fillRect(p.x, p.y, p.w, p.h);
    if (!p.gate) {
      c.fillStyle = '#e9e7ce70';
      c.fillRect(p.x, p.y, p.w, 2);
    }
  }
  txt(c, room.name, room.x + room.w / 2, room.y + 39, '#ffffff', 19);
}

function drawFrontierDevice(c, o, t) {
  if (!o.frontier || o.kind === 'portal' || o.kind === 'zip' || o.kind === 'tunnel') return false;
  const colors = {door: '#e59159', stairs: '#95e3dc', log: '#a3c8fd', vault: '#ffc478',
    generator: '#86dfa2', repair: '#a3e0ee', workbench: '#ffd8a4', submerged: '#92e7dd'};
  const glyphs = {stairs: '↕', log: '≡', vault: '◆', generator: 'ϟ', repair: '+', workbench: '↑', submerged: '◇'};
  if (o.kind === 'door' || o.open) return true;
  dot(c, o.x, o.y, 13 + Math.sin(t * 3) * 1.6, '#22313ae8', colors[o.kind], 2);
  txt(c, glyphs[o.kind], o.x, o.y, colors[o.kind], 15);
  return true;
}

function drawFrontierScenery(c, island, seen, t, graphics) {
  for (const o of island.landmarks || []) if (seen(o, o.icon === 'beacon' ? 380 : 160)) {
    drawFrontierLandmark(c, o, t, !graphics.lighting);
  }
  if (!graphics.atmosphere) return;
  const lake = {x: 7760, y: 6940};
  if (seen(lake, 975)) {
    c.strokeStyle = '#b3eaf25e';
    c.lineWidth = 2;
    for (let i = 0; i < 48; i++) {
      const x = lake.x + (i * 193 % 1660) - 830, y = lake.y + (i * 83 % 1300) - 650;
      if (!seen({x, y}, 12) || !island.water(x, y)) continue;
      const drift = Math.sin(i + t * 1.4) * 7;
      c.beginPath(); c.moveTo(x + drift - 10, y); c.quadraticCurveTo(x + drift, y - 3, x + drift + 10, y); c.stroke();
    }
  }
  for (const h of island.hazards || []) {
    if (h.kind === 'ice' || !seen(h, h.rx + 40)) continue;
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4 + t * .13, r = (.3 + (i % 7) * .1);
      const x = h.x + Math.cos(a) * r * h.rx, y = h.y + Math.sin(a) * r * h.ry;
      if (island.hazardAt(x, y, h.kind)) dot(c, x, y - 11 * ((t + i * .27) % 1), 2 + i % 3, '#ffe4a3aa');
    }
  }
}


function frontierPrompt(o, a, time) {
  switch (o.kind) {
    case 'stairs':
    case 'portal':
    case 'zip':
    case 'tunnel': return time >= (a.transitionAt || 0) ? (o.kind === 'zip' ? 'Teleferica · ' : 'Vai a ') + o.name : '';
    case 'door': return o.wall.open ? 'Chiudi porta blindata' : 'Apri porta blindata';
    case 'vault': return o.locked ? 'Caveau · alimentazione assente' : 'Apri caveau Kairon';
    case 'generator': return o.target.locked ? o.name : '';
    case 'workbench': return o.name;
    case 'submerged': return o.name;
    case 'log': return 'Leggi · ' + o.name;
    default: return '';
  }
}

function frontierInteract(g, a, o) {
  const confirm = (message, sound = 'pickup') => {
    g.sound(sound, a);
    g.burst(a, '#8ee8d9', 7);
    if (a.player) toast(message);
  };
  if (o.kind === 'stairs' || o.kind === 'portal' || o.kind === 'tunnel') {
    if (g.time < (a.transitionAt || 0)) return;
    const dest = o.pair, layer = dest.layer || '';
    const p = layer ? dest : g.island.safePoint(dest.x, dest.y);
    if (a.player) {
      (g.discovered ||= new Set()).add(o);
      if (o.hidden) g.ascentJournal.secrets.add(o.layer ? o.name : o.fromName);
      const reverse = g.island.links.find(other => sameLayer(other, o.pair) && dist(other, o.pair) < 1 && sameLayer(other.pair, o));
      if (reverse) g.discovered.add(reverse);
      g.building = false;
    }
    Object.assign(a, {x: p.x, y: p.y, layer, height: 0, slide: 0, jumpT: 0, swim: false,
      goal: null, target: null, roadRoute: null, transitionAt: g.time + 1.15, enteredLayerAt: g.time});
    if (a.player) {
      g.cam.x = a.x;
      g.cam.y = a.y;
      input.aimWorld = null;
    }
    confirm(o.name, 'portal');
  } else if (o.kind === 'door') {
    if (o.wall.open && g.actors.some(b => b.alive && sameLayer(a, b) && rectHits(b.x, b.y, 13, o.wall))) return;
    o.wall.open = !o.wall.open;
    confirm(o.wall.open ? 'Porta aperta' : 'Porta chiusa', 'edit');
  } else if (o.kind === 'generator') {
    o.target.locked = false;
    confirm('Caveau alimentato', 'reward');
  } else if (o.kind === 'vault' || o.kind === 'submerged') {
    if (o.locked) {
      if (a.player) toast('Attiva il generatore del caveau');
      return;
    }
    if (o.open) return;
    o.open = true;
    g.scatter(o, o.kind === 'vault' ? 5 : 3, o.quality);
    if (a.player) {
      g.count('chests');
      g.ascentJournal.secrets.add(o.name);
    }
    confirm('Deposito recuperato', 'chest');
  } else if (o.kind === 'log' && a.player) {
    g.ascentJournal.secrets.add(o.name);
    g.tell(o.message);
    confirm(o.message);
  } else if (o.kind === 'workbench' && a.player) {
    openVending(true);
    g.sound('edit', a);
  } else if (o.kind === 'repair' && a.vehicle) {
    if (a.mats.metal < 15) {
      if (a.player) toast('Servono 15 unità di metallo');
      return;
    }
    a.mats.metal -= 15;
    a.vehicle.hp = Math.min(a.vehicle.maxHp, a.vehicle.hp + 150);
    confirm('Integrità ripristinata · +150', 'edit');
  }
}

function frontierBotLink(g, a, outside) {
  const links = g.island.links;
  if (a.layer) {
    const exits = links.filter(o => sameLayer(a, o) && !o.pair.layer);
    if (outside) return exits.reduce((best, o) => !best || dist(o.pair, g.storm.to) < dist(best.pair, g.storm.to) ? o : best, null) ||
      links.find(o => sameLayer(a, o));
    if (a.team === g.player.team && g.player.alive && g.player.layer !== a.layer) {
      const toward = links.find(o => sameLayer(a, o) && (o.pair.layer || '') === (g.player.layer || ''));
      if (toward) return toward;
    }
    if (!a.guardLayer && g.time - a.enteredLayerAt > 18 + a.id % 12) return exits[a.id % exits.length] || links.find(o => sameLayer(a, o));
    return null;
  }
  if (a.vehicle || g.time < (a.transitionAt || 0)) return null;
  const nearby = g.static.near(a.x, a.y, 200);
  if (outside) return g.closest(nearby, a, 175, o => o.frontier && o.pair && !o.pair.layer &&
    dist(o.pair, g.storm.to) + 375 < dist(a, g.storm.to));
  const following = a.team === g.player.team && g.player.alive && g.player.layer;
  if (following) {
    const entries = links.filter(o => !o.layer && (o.pair.layer === following ||
      following === 'aurora-tetto' && o.pair.layer === 'aurora-1'));
    const direct = g.closest(entries, a, 1600);
    if (direct) return direct;
  }
  if (a.id % 4 === 1 && Math.floor(g.time / 12 + a.id) % 4 === 0) {
    return g.closest(nearby, a, 170, o => !!o.pair?.layer && !o.layer && !o.hidden);
  }
  return null;
}

function frontierRoomWaypoint(g, a, goal) {
  const room = g.island.layers.get(a.layer);
  if (!room || !goal) return goal;
  const x = room.x + room.w / 2, y = room.y + room.h / 2;
  const side = Math.sign(a.x - x);
  if (side === Math.sign(goal.x - x)) return goal;
  if (Math.abs(a.y - y) <= 23) {
    if (Math.abs(a.x - x) < 32 && Math.abs(goal.y - y) <= 28) return goal;
    return {x: x - side * 34, y};
  }
  return {x: x + side * 25, y};
}

