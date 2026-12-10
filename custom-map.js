const MAP_SIZE = FRONTIER_SIZE;
const MAP_STORAGE = 'frontiera-zero.maps.v1';
const MAP_MAX_BYTES = 512 * 1024;
const MAP_ENTITY_LIMIT = 240;
const MAP_TYPES = {
  land: 'Terreno erboso', hill: 'Rilievo', road: 'Strada', water: 'Corso d’acqua',
  house: 'Edificio', tree: 'Albero', rock: 'Roccia', decoration: 'Decorazione',
  spawn: 'Punto di spawn', chest: 'Forziere', loot: 'Bottino', vehicle: 'Veicolo',
  boss: 'Custode Solare', npc: 'Ricognitore', poi: 'Località'
};

function mapNumber(value, lo, hi, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(clamp(value, lo, hi)) : fallback;
}

function sanitizeMapObject(o) {
  if (!plainRecord(o) || !Object.hasOwn(MAP_TYPES, o.type) || ![o.x, o.y].every(Number.isFinite)) {
    throw new Error('Oggetto mappa non valido');
  }
  const {type} = o, x = mapNumber(o.x, 0, MAP_SIZE - 1), y = mapNumber(o.y, 0, MAP_SIZE - 1);
  const object = {type, x, y};
  if (['land', 'hill', 'house', 'road', 'water'].includes(type)) object.width = mapNumber(o.width, type === 'house' ? 65 : 32, 1800, type === 'house' ? 120 : 180);
  if (['land', 'hill', 'house'].includes(type)) object.height = mapNumber(o.height, type === 'house' ? 65 : 32, 1800, type === 'house' ? 90 : 140);
  if (['road', 'water'].includes(type)) {
    object.endX = mapNumber(o.endX, 0, MAP_SIZE - 1, clamp(x + 650, 0, MAP_SIZE - 1));
    object.endY = mapNumber(o.endY, 0, MAP_SIZE - 1, y);
  }
  if (type === 'house') object.door = ['N', 'S', 'E', 'W'].includes(o.door) ? o.door : 'S';
  if (['tree', 'rock', 'decoration'].includes(type)) object.radius = mapNumber(o.radius, 8, 75, 23);
  if (type === 'vehicle') {
    object.kind = Object.hasOwn(VEHN, o.kind) ? o.kind : 'car';
    object.fuel = mapNumber(o.fuel, 0, 100, 100);
  }
  if (type === 'loot') {
    const ids = [...Object.keys(WEAPONS).filter(id => id !== 'pickaxe'), ...Object.keys(CONSUM)];
    object.item = ids.includes(o.item) ? o.item : 'rifle';
    object.rarity = mapNumber(o.rarity, 0, 6, 2);
    object.quantity = mapNumber(o.quantity, 1, 5, 1);
  }
  if (type === 'poi') object.name = typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 38) : 'Nuova località';
  return object;
}

function decodeCustomMap(data) {
  if (!plainRecord(data) || data.format !== 'frontiera-zero-map' || data.version !== 1 ||
      typeof data.name !== 'string' || !Array.isArray(data.objects) || data.objects.length > MAP_ENTITY_LIMIT) {
    throw new Error('Mappa non supportata o troppo grande');
  }
  return {
    format: data.format, version: 1, name: data.name.trim().slice(0, 48) || 'Mappa personalizzata',
    objects: data.objects.map(sanitizeMapObject)
  };
}

function customMapArchive() {
  try {
    const json = profile.storage?.getItem(MAP_STORAGE);
    if (!json || json.length > MAP_MAX_BYTES) return [];
    const maps = JSON.parse(json);
    return maps.slice(0, 12).flatMap(map => {
      try { return [decodeCustomMap(map)]; } catch { return []; }
    });
  } catch { return []; }
}

function persistMaps(maps) {
  try {
    profile.storage.setItem(MAP_STORAGE, JSON.stringify(maps));
    return true;
  } catch {
    toast('Archivio mappe non disponibile');
    return false;
  }
}

function terrainCells(island, minX, minY, maxX, maxY, visit) {
  const tile = island.size / island.grid;
  for (let j = Math.max(0, Math.floor(minY / tile)); j <= Math.min(island.grid - 1, Math.floor(maxY / tile)); j++) {
    for (let i = Math.max(0, Math.floor(minX / tile)); i <= Math.min(island.grid - 1, Math.floor(maxX / tile)); i++) {
      visit((i + .5) * tile, (j + .5) * tile, j * island.grid + i);
    }
  }
}

function applyCustomMap(island, map) {
  island.customTerrain = [];
  island.customSpawns = [];
  island.customLoot = [];
  island.customBoss = null;
  const terrain = [];
  const roads = [];
  for (const o of map.objects) {
    const {type, x, y, width, height} = o;
    if (type === 'land' || type === 'hill') {
      island.customTerrain.push(o);
      const rx = width / 2, ry = height / 2;
      if (type === 'hill') island.ridges.push({x, y, rx, ry, hue: 'warm', custom: true});
      terrain.push(() => terrainCells(island, x - rx, y - ry, x + rx, y + ry, (px, py, i) => {
        const q = ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2;
        if (q < 1) island.bareWater[i] = 0;
        if (type === 'hill' && q < .71) island.hills[i] = 1;
      }));
    } else if (type === 'road' || type === 'water') {
      const points = [[x, y], [o.endX, o.endY]], radius = width / 2;
      const paint = set => terrainCells(island, Math.min(x, o.endX) - radius, Math.min(y, o.endY) - radius,
        Math.max(x, o.endX) + radius, Math.max(y, o.endY) + radius, (px, py, i) => {
          if (island.nearLine(px, py, points, radius)) set(i);
        });
      if (type === 'road') {
        island.roads.push({w: width, p: points});
        roads.push(() => paint(i => island.roadCell[i] = 1));
      } else {
        island.customTerrain.push(o);
        terrain.push(() => paint(i => island.bareWater[i] = 1));
      }
    } else if (type === 'house') {
      island.createHouse(clamp(x - width / 2, 0, island.size - width), clamp(y - height / 2, 0, island.size - height),
        width, height, o.door, 'town', false);
    } else if (type === 'spawn') island.customSpawns.push({x, y});
    else if (type === 'boss') island.customBoss = {x, y};
    else if (type === 'loot') island.customLoot.push(o);
    else if (type === 'poi') island.pois.push({x, y, name: o.name});
    else if (type === 'vehicle') {
      const hp = {car: 310, truck: 470, bike: 190, rover: 380, boat: 300}[o.kind];
      island.vehicles.push({kind: o.kind, x, y, angle: 0, hp, maxHp: hp, fuel: o.fuel, speed: 0, driver: null});
    } else {
      const decoration = type === 'decoration', solid = type === 'tree' || type === 'rock';
      island.addProp(decoration ? 'bush' : type, x, y, o.radius || 15, type === 'rock' ? 125 : 90, solid,
        decoration ? {decorative: true, decorationRank: (x * 17 + y * 31) % 100} : {});
    }
  }
  for (const paint of terrain) paint();
  for (const paint of roads) paint();
  for (let i = 0; i < island.wet.length; i++) island.wet[i] = island.bareWater[i] && !island.roadCell[i];
  island.buildingGrid.clear();
  for (const b of island.buildings) island.buildingGrid.put(b, b.x, b.y, b.w, b.h);
  if (roads.length) island.makeRoadGraph();
}

function drawCustomTerrain(island, c) {
  for (const o of island.customTerrain || []) {
    if (o.type === 'water') paintNeoWatercourse(island, c, [[o.x, o.y], [o.endX, o.endY]], o.width);
    else if (o.type === 'hill') paintNeoRidge(island, c, {x: o.x, y: o.y, rx: o.width / 2, ry: o.height / 2, hue: 'warm'});
    else island.oval(c, o.x, o.y, o.width / 2, o.height / 2, NEO_GRASS);
  }
}

function customSpawn(island, id) {
  const list = island.customSpawns;
  if (!list?.length) return null;
  const p = list[id % list.length];
  const offset = id >= list.length ? 35 + (id % 8) * 7 : 0;
  return island.safePoint(p.x + Math.cos(id) * offset, p.y + Math.sin(id) * offset);
}

function configureCustomMatch(match) {
  const {island, actors, player} = match;
  if (island.customSpawns.length) {
    for (const a of actors) {
      const point = customSpawn(island, a.id);
      if (match.sandbox || a.player) {
        Object.assign(a, point);
        a.state = 'ground';
        a.protect = 2;
      }
      a.dest = point;
    }
  }
  if (island.customBoss) {
    const guard = actors.find(a => a.boss) || actors.find(a => !a.player && a.team !== player.team);
    if (guard) {
      const point = island.safePoint(island.customBoss.x, island.customBoss.y);
      Object.assign(guard, point, {state: 'ground', dest: point, boss: true, name: 'Custode Solare',
        color: '#e8a447', hp: 175, shield: 100});
      guard.inv.slots[1] = guard.inv.make('nova');
    }
  }
  for (const o of island.customLoot) {
    const item = player.inv.make(o.item, o.rarity, o.quantity);
    match.drop(o.x, o.y, item);
  }
}
