// Isola, terreno e cartografia
class Island {
  constructor(seed = 1, custom = null, legacy = false) {
    this.size = 3840;
    this.seed = Number(seed) >>> 0;
    this.props = [];
    this.buildings = [];
    this.vehicles = [];
    this.lootSpots = [];
    this.pois = [{
      name: 'SELVA DI GIADA',
      x: 925,
      y: 1120
    }, {
      name: 'CRIPTA NORD',
      x: 1750,
      y: 740
    }, {
      name: 'BORGO AURORA',
      x: 2610,
      y: 1125
    }, {
      name: 'LAGO SPECCHIO',
      x: 1940,
      y: 1735
    }, {
      name: 'CIME DI RAME',
      x: 2960,
      y: 1835
    }, {
      name: 'PORTO AMBRA',
      x: 855,
      y: 2320
    }, {
      name: 'OFFICINE ORIONE',
      x: 2550,
      y: 2470
    }, {
      name: 'BAIA DEL FARO',
      x: 1490,
      y: 3030
    }, {
      name: 'ISOLA ECO',
      x: 3100,
      y: 3100
    }];
    this.coasts = [this.roughCoast([[373, 1820], [560, 1590], [437, 1340], [550, 1100], [717, 996], [679, 846], [973, 735], [1101, 510], [1345, 443], [1450, 251], [1672, 315], [1800, 544], [2023, 466], [2150, 357], [2353, 447], [2452, 609], [2714, 539], [2916, 672], [2850, 866], [3102, 927], [3240, 1120], [3200, 1300], [3400, 1430], [3500, 1680], [3365, 1965], [3470, 2090], [3410, 2325], [3195, 2355], [3120, 2553], [2940, 2700], [2852, 2980], [2670, 3190], [2460, 3265], [2400, 3430], [2160, 3480], [1960, 3375], [1815, 3475], [1593, 3415], [1415, 3500], [1150, 3350], [979, 3240], [882, 2995], [657, 2930], [540, 2700], [401, 2635], [430, 2430], [298, 2290], [350, 2090], [264, 1992]], 23), this.roughCoast([[2870, 3060], [3020, 2880], [3210, 2890], [3350, 3040], [3290, 3250], [3130, 3380], [2900, 3300]], 17), this.roughCoast([[255, 1395], [326, 1250], [405, 1290], [430, 1405], [330, 1490]], 8), this.roughCoast([[2330, 233], [2390, 165], [2480, 240], [2440, 310]], 7)];
    this.river = [[1170, 305], [1215, 515], [1335, 665], [1390, 785], [1340, 950], [1395, 1080], [1550, 1185], [1600, 1340], [1790, 1475], [1840, 1580], [1945, 1725], [2015, 1870], [2080, 2010], [2030, 2140], [1900, 2220], [1795, 2365], [1780, 2475], [1640, 2600], [1570, 2770], [1410, 2900], [1340, 3020], [1190, 3110], [1110, 3250], [1000, 3380]];
    this.roads = [{
      w: 48,
      p: [[655, 2460], [853, 2460], [1030, 2370], [1160, 2210], [1200, 1890], [1110, 1650], [1000, 1480], [947, 1290], [1060, 1165], [1310, 1165], [1480, 1150], [1650, 1075], [1900, 1060], [2120, 1130], [2345, 1130], [2770, 1130], [2980, 1245], [3060, 1490]]
    }, {
      w: 49,
      p: [[740, 2320], [1030, 2320], [1195, 2385], [1430, 2385], [1650, 2300], [1900, 2300], [2130, 2370], [2350, 2430], [2760, 2430], [2890, 2300], [3010, 2080], [3035, 1830], [3060, 1490]]
    }, {
      w: 43,
      p: [[2600, 1000], [2600, 1300], [2440, 1495], [2385, 1660], [2420, 1890], [2300, 2100], [2350, 2430], [2340, 2580], [2240, 2790], [2040, 2920], [1815, 3000], [1540, 3060], [1310, 3060], [1085, 2950], [920, 2745], [853, 2460]]
    }, {
      w: 30,
      dirt: true,
      p: [[947, 1290], [790, 1160], [810, 975], [960, 895], [1150, 890], [1330, 850], [1575, 820], [1650, 740], [1830, 740], [1900, 855], [1900, 1060]]
    }, {
      w: 25,
      dirt: true,
      p: [[2435, 1495], [2570, 1540], [2690, 1630], [2740, 1800], [2850, 1925], [3035, 1830]]
    }, {
      w: 27,
      dirt: true,
      p: [[2350, 2430], [2450, 2675], [2625, 2770], [2760, 2855]]
    }];
    this.ridges = [{
      x: 2885,
      y: 1730,
      rx: 285,
      ry: 390,
      hue: 'warm'
    }, {
      x: 2250,
      y: 720,
      rx: 245,
      ry: 207,
      hue: 'cool'
    }, {
      x: 1450,
      y: 2005,
      rx: 220,
      ry: 266,
      hue: 'cool'
    }, {
      x: 2140,
      y: 3180,
      rx: 205,
      ry: 172,
      hue: 'warm'
    }];
    this.makeMasks();
    this.makeTowns();
    this.makeProps();
    this.expandWorld(legacy);
    if (custom) applyCustomMap(this, custom);
    this.terrainMaterial = neoTerrainMaterial(this);
    this.roofCache = new Map();
    this.roofPixels = 0;
    this.makeAtlas();
  }
  rand() {
    this.seed = Math.imul(this.seed, 1664525) + 1013904223 >>> 0;
    return this.seed / 4294967296;
  }
  between(lo, hi) {
    return lo + (hi - lo) * this.rand();
  }
  roughCoast(points, jitter) {
    const result = [];
    points.forEach(([x, y], i) => {
      const [x2, y2] = points[(i + 1) % points.length];
      const dx = x2 - x,
        dy = y2 - y,
        d = Math.hypot(dx, dy),
        steps = Math.ceil(d / 56);
      for (let j = 0; j < steps; j++) {
        const k = j / steps,
          offset = j ? this.between(-jitter, jitter) : 0;
        result.push([x + dx * k - dy / d * offset, y + dy * k + dx / d * offset]);
      }
    });
    return result;
  }
  inPolygon(x, y, poly) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  nearLine(x, y, points, r) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i];
      if (x < Math.min(ax, bx) - r || x > Math.max(ax, bx) + r || y < Math.min(ay, by) - r || y > Math.max(ay, by) + r) continue;
      const dx = bx - ax,
        dy = by - ay;
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if ((x - ax - dx * k) ** 2 + (y - ay - dy * k) ** 2 <= r * r) return true;
    }
    return false;
  }
  makeMasks() {
    const cell = this.size > 3840 ? 32 : 16;
    this.grid = Math.ceil(this.size / cell);
    const grid = this.grid;
    this.wet = new Uint8Array(grid * grid);
    this.bareWater = new Uint8Array(grid * grid);
    this.roadCell = new Uint8Array(grid * grid);
    this.hills = new Uint8Array(grid * grid);
    const coasts = this.coasts.map(poly => {
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
      return {poly, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)};
    });
    const scale = this.size > 3840 ? 4 : 1;
    for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) {
      const x = i * cell + cell / 2,
        y = j * cell + cell / 2,
        k = j * grid + i;
      const road = this.roads.some(r => this.nearLine(x, y, r.p, r.w * .5 + 3));
      const ocean = !coasts.some(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && this.inPolygon(x, y, b.poly));
      const lake = ((x / scale - 1940) / 231) ** 2 + ((y / scale - 1735) / 178) ** 2 < 1;
      const pad = this.landPads?.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
      const water = !pad && (ocean || lake || this.nearLine(x, y, this.river, 46 * scale) ||
        this.waterways?.some(o => this.nearLine(x, y, o.p, o.width / 2)));
      this.bareWater[k] = water;
      this.wet[k] = water && !road;
      this.roadCell[k] = road;
      this.hills[k] = this.ridges.some(h => ((x - h.x) / h.rx) ** 2 + ((y - h.y) / h.ry) ** 2 < .71);
    }
  }
  index(x, y) {
    return Math.floor(y / (this.size / this.grid)) * this.grid + Math.floor(x / (this.size / this.grid));
  }
  water(x, y) {
    return x < 0 || y < 0 || x >= this.size || y >= this.size || !!this.wet[this.index(x, y)];
  }
  isMountain(x, y) {
    return !this.water(x, y) && !!this.hills[this.index(x, y)];
  }
  elevation(x, y) {
    let maximum = 0;
    for (const ridge of this.ridges) {
      const fraction = 1 - ((x - ridge.x) / ridge.rx) ** 2 - ((y - ridge.y) / ridge.ry) ** 2;
      if (fraction > maximum) maximum = fraction;
    }
    return maximum * 56;
  }
  createHouse(x, y, w, h, door, style, placeLoot = true) {
    const b = {
      x,
      y,
      w,
      h,
      door,
      style,
      variant: Math.floor(this.rand() * 5),
      parts: []
    };
    const wall = (wx, wy, ww, wh) => b.parts.push({
      x: wx,
      y: wy,
      w: ww,
      h: wh
    });
    const gap = 50,
      t = 9;
    for (const [side, vert, wx, wy, len] of [['N', false, x, y, w], ['S', false, x, y + h - t, w], ['W', true, x, y, h], ['E', true, x + w - t, y, h]]) {
      if (side !== door) {
        wall(wx, wy, vert ? t : len, vert ? len : t);
        continue;
      }
      const s = (len - gap) * .5;
      wall(wx, wy, vert ? t : s, vert ? s : t);
      wall(wx + (vert ? 0 : s + gap), wy + (vert ? s + gap : 0), vert ? t : s, vert ? s : t);
    }
    this.buildings.push(b);
    if (!placeLoot) return b;
    this.lootSpots.push({
      x: x + w * .5,
      y: y + h * .5
    });
    if (w > 115) this.lootSpots.push({
      x: x + w * .26,
      y: y + h * .32
    });
    return b;
  }
  makeTowns() {
    const clusters = [['port', [[652, 2160, 119, 104, 'S'], [797, 2165, 100, 95, 'S'], [923, 2170, 102, 97, 'S'], [730, 2350, 103, 71, 'N'], [894, 2355, 80, 74, 'N'], [617, 2500, 120, 103, 'N'], [765, 2515, 80, 116, 'N'], [936, 2505, 125, 81, 'N']]], ['town', [[2290, 995, 115, 89, 'S'], [2445, 964, 93, 123, 'S'], [2660, 985, 99, 87, 'S'], [2795, 1020, 98, 91, 'W'], [2320, 1170, 103, 97, 'N'], [2460, 1170, 87, 136, 'N'], [2650, 1170, 134, 91, 'N'], [2780, 1300, 83, 71, 'W']]], ['works', [[2340, 2220, 118, 110, 'S'], [2500, 2215, 173, 124, 'S'], [2700, 2250, 112, 107, 'S'], [2420, 2475, 157, 122, 'N'], [2620, 2490, 145, 111, 'N'], [2795, 2455, 73, 81, 'W']]], ['wood', [[1405, 3100, 102, 76, 'N'], [1530, 3125, 91, 88, 'N'], [1600, 2945, 95, 84, 'S'], [750, 1020, 94, 83, 'E'], [970, 955, 83, 72, 'N']]], ['field', [[1665, 636, 138, 76, 'S'], [1810, 765, 92, 98, 'N'], [1130, 1740, 90, 80, 'W'], [2260, 1970, 96, 79, 'E'], [3000, 3040, 109, 89, 'S'], [3120, 3125, 81, 75, 'W']]]];
    clusters.forEach(([style, list]) => list.forEach(row => this.createHouse(...row, style)));
  }
  nearHouse(x, y, r) {
    return this.buildings.some(b => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);
  }
  addProp(kind, x, y, r, hp, solid = false, extra = {}) {
    const p = {
      kind,
      x,
      y,
      r,
      hp,
      maxHp: hp,
      solid,
      open: false,
      ...extra
    };
    this.props.push(p);
    return p;
  }
  makeProps() {
    const prop = (...a) => this.addProp(...a);
    const paired = (kind, a, b, r) => {
      prop(kind, ...a, r, 160, false, {
        pair: {
          x: b[0],
          y: b[1]
        }
      });
      prop(kind, ...b, r, 160, false, {
        pair: {
          x: a[0],
          y: a[1]
        }
      });
    };
    paired('portal', [3080, 3030], [1625, 655], 20);
    paired('zip', [2700, 1890], [3000, 1595], 16);
    paired('tunnel', [1370, 1985], [1585, 1980], 23);
    prop('bunker', 1740, 719, 21, 290);
    prop('secret', 3130, 3065, 15, 160);
    prop('pad', 1655, 3070, 21, 120);
    prop('pad', 2400, 1510, 21, 120);
    prop('vending', 2460, 1100, 14, 230);
    prop('vending', 824, 2300, 14, 230);
    prop('vending', 2525, 2400, 14, 230);
    prop('van', 2400, 2365, 24, 450);
    prop('van', 1070, 2240, 24, 450);
    prop('van', 2715, 1275, 24, 450);
    prop('npc', 2700, 1090, 14, 180);
    prop('npc', 875, 2275, 14, 180);
    prop('pump', 995, 2414, 11, 100);
    prop('pump', 1022, 2414, 11, 100);
    prop('pump', 2465, 2375, 11, 100);
    prop('pump', 2495, 2375, 11, 100);
    this.buildings.forEach((b, i) => {
      if (i % 3 !== 1) prop('chest', b.x + b.w * .31, b.y + b.h * .4, 13, 70);
      if (i % 4 === 0) prop('crate', b.x + b.w + 21, b.y + b.h * .35, 14, 65, true);
    });
    [[780, 930], [990, 1120], [1650, 630], [1350, 1840], [2890, 1665], [2875, 1770], [1510, 2985], [3150, 3280], [2140, 3130]].forEach(p => prop('chest', ...p, 14, 70));
    const clusters = [[840, 1390, 330, 265], [1070, 985, 300, 220], [1140, 2570, 220, 365], [2050, 875, 225, 230], [2540, 1970, 210, 195], [1890, 2785, 310, 175], [2770, 2810, 120, 220], [3040, 2070, 216, 190], [2980, 3150, 111, 130]];
    for (let i = 0; i < 1550; i++) {
      if (this.props.length >= 440) break;
      let x, y;
      if (i % 4 !== 0) {
        const [cx, cy, rx, ry] = clusters[i % clusters.length],
          a = this.rand() * Math.PI * 2,
          k = Math.sqrt(this.rand());
        x = cx + Math.cos(a) * rx * k;
        y = cy + Math.sin(a) * ry * k;
      } else {
        x = this.between(360, 3440);
        y = this.between(350, 3440);
      }
      const stone = this.isMountain(x, y) || this.rand() < .17,
        kind = stone ? 'rock' : this.rand() < .62 ? 'pine' : 'tree';
      const r = stone ? this.between(13, 28) : this.between(17, 29);
      if (this.water(x, y) || this.roadCell[this.index(x, y)] || this.nearHouse(x, y, r + 15) || this.props.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + r + 9) ** 2)) continue;
      prop(kind, x, y, r, stone ? 125 : 90, true);
    }
    const ride = (kind, x, y, angle, hp) => this.vehicles.push({
      kind,
      x,
      y,
      angle,
      hp,
      maxHp: hp,
      fuel: 100,
      speed: 0,
      driver: null
    });
    ride('car', 1035, 2390, -.7, 310);
    ride('car', 2740, 1110, .12, 310);
    ride('truck', 2600, 2395, Math.PI, 470);
    ride('truck', 796, 2450, 0, 470);
    ride('bike', 1700, 758, 0, 190);
    ride('bike', 1490, 3074, -.13, 190);
    ride('rover', 2920, 1920, -.8, 380);
    ride('rover', 1805, 3005, .3, 380);
    ride('boat', 1915, 1750, -.6, 300);
    ride('boat', 2050, 2035, 1.3, 300);
    ride('boat', 2820, 3070, .7, 300);
    for (let i = 0; i < 145; i++) this.lootSpots.push(this.safePoint());
  }
  hazardAt(x, y, kind) {
    if (kind === 'lava' && this.roadCell[this.index(x, y)]) return false;
    return !!this.hazards?.some(h => h.kind === kind && ((x - h.x) / h.rx) ** 2 + ((y - h.y) / h.ry) ** 2 < 1);
  }
  free(x, y) {
    if (x < 45 || x > this.size - 45 || y < 45 || y > this.size - 45 || this.water(x, y) || this.hazardAt(x, y, 'lava')) return false;
    for (const b of this.buildings) {
      if (x < b.x - 16 || x > b.x + b.w + 16 || y < b.y - 16 || y > b.y + b.h + 16) continue;
      if (b.parts.some(p => x >= p.x - 15 && x <= p.x + p.w + 15 && y >= p.y - 15 && y <= p.y + p.h + 15)) return false;
    }
    return !this.props.some(o => o.solid && o.hp > 0 && (x - o.x) ** 2 + (y - o.y) ** 2 < (o.r + 16) ** 2);
  }
  safePoint(x, y) {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      if (this.free(x, y)) return {
        x,
        y
      };
      for (let ring = 1; ring < 37; ring++) {
        const a0 = this.rand() * 6.28,
          steps = Math.min(35, ring * 5);
        for (let i = 0; i < steps; i++) {
          const a = a0 + Math.PI * 2 * i / steps,
            xx = x + Math.cos(a) * ring * 28,
            yy = y + Math.sin(a) * ring * 28;
          if (this.free(xx, yy)) return {
            x: xx,
            y: yy
          };
        }
      }
    }
    for (let i = 0; i < 350; i++) {
      const xx = this.between(this.size * .096, this.size * .904),
        yy = this.between(this.size * .091, this.size * .898);
      if (this.free(xx, yy)) return {
        x: xx,
        y: yy
      };
    }
    return {
      x: this.size * .677,
      y: this.size * .294
    };
  }
  surface(w, h = w) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  trace(c, pts, close = true) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (close) c.closePath();
  }
  stroke(c, pts, width, color) {
    this.trace(c, pts, false);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  oval(c, x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  fill(c, pts, color) {
    this.trace(c, pts);
    c.fillStyle = color;
    c.fill();
  }
  visible(o, v, r = 0) {
    return o.x + (o.w || 0) + r > v.x && o.y + (o.h || 0) + r > v.y && o.x - r < v.x + v.w && o.y - r < v.y + v.h;
  }
  expandWorld(legacy) {
    const scale = 4;
    const oldBuildings = this.buildings.map(b => ({x:b.x, y:b.y, w:b.w, h:b.h}));
    const houseFor = p => oldBuildings.find(b => p.x >= b.x && p.x <= b.x+b.w && p.y >= b.y && p.y <= b.y+b.h);
    for (const spot of this.lootSpots) {
      const house = houseFor(spot);
      if (house) { spot.x += house.x*3; spot.y += house.y*3; }
      else { spot.x *= scale; spot.y *= scale; }
    }
    for (const b of this.buildings) {
      const dx=b.x*3, dy=b.y*3;
      b.x+=dx; b.y+=dy;
      for (const p of b.parts) { p.x+=dx; p.y+=dy; }
    }
    for (const list of [this.pois,this.props,this.vehicles]) for (const p of list) {
      const house = list === this.props && houseFor(p);
      if (house) { p.x+=house.x*3; p.y+=house.y*3; }
      else { p.x*=scale; p.y*=scale; }
      if (p.pair) { p.pair.x*=scale; p.pair.y*=scale; }
    }
    this.coasts.forEach(poly => poly.forEach(p => {p[0]*=scale; p[1]*=scale;}));
    this.river.forEach(p => {p[0]*=scale; p[1]*=scale;});
    for (const road of this.roads) { road.w*=scale; road.p.forEach(p => {p[0]*=scale; p[1]*=scale;}); }
    for (const h of this.ridges) { h.x*=scale; h.y*=scale; h.rx*=scale; h.ry*=scale; }
    this.size*=scale;
    this.chunkSize=512;
    this.chunkCache=new Map();
    this.customTerrain = [];
    const extra=[['PIANA DEL VENTO',1350,1470],['FATTORIA DEL SOLE',1800,2650],['CASCINA DORATA',2350,1450],['COLLE DELLE FELCI',2300,3050],['STAZIONE DEL NORD',2130,940],['VILLAGGIO DELLE DUNE',1200,2130]];
    for (const [name,x,y] of extra) this.pois.push({name,x:x*scale,y:y*scale});
    for (const poi of this.pois.slice(9)) for (let n=0;n<3;n++) {
      const x=poi.x+(n-1)*145,y=poi.y+100,w=105,h=82,t=9;
      if (this.water(x+w/2,y+h/2)) continue;
      const b={x,y,w,h,door:'S',style:'field',variant:n,parts:[{x,y,w,h:t},{x,y,w:t,h},{x:x+w-t,y,w:t,h},{x,y:y+h-t,w:28,h:t},{x:x+77,y:y+h-t,w:28,h:t}]};
      this.buildings.push(b); this.lootSpots.push({x:x+w/2,y:y+h/2});
      this.addProp('chest',x+34,y+34,13,70);
    }
    const nearRoad = (x, y, radius) => this.roads.some(road => this.nearLine(x,y,road.p,road.w/2+radius+12));
    for (const prop of this.props.filter(p => p.solid && (this.roadCell[this.index(p.x,p.y)] || nearRoad(p.x,p.y,p.r)))) {
      const origin = {x:prop.x,y:prop.y};
      for (let attempt=0;attempt<400;attempt++) {
        const angle=this.rand()*Math.PI*2, radius=80+attempt*3;
        const x=origin.x+Math.cos(angle)*radius, y=origin.y+Math.sin(angle)*radius;
        if (this.water(x,y) || this.roadCell[this.index(x,y)] || nearRoad(x,y,prop.r) || this.nearHouse(x,y,prop.r+45)) continue;
        if (this.props.some(other => other!==prop && other.solid && (other.x-x)**2+(other.y-y)**2 < (other.r+prop.r+30)**2)) continue;
        prop.x=x; prop.y=y; break;
      }
    }
    const occupied=new Map(),cell=110;
    const put=o=>{const key=Math.floor(o.x/cell)+','+Math.floor(o.y/cell); if(!occupied.has(key)) occupied.set(key,[]); occupied.get(key).push(o);};
    this.props.filter(p=>p.solid).forEach(put);
    let trees = this.props.filter(p => p.kind === 'tree' || p.kind === 'pine').length;
    let rocks = this.props.filter(p => p.kind === 'rock').length;
    const treeTarget = Math.round(trees * 16 * .35), rockTarget = Math.round(rocks * 16 * .25);
    const clear=(x,y,r)=>{
      const cx=Math.floor(x/cell),cy=Math.floor(y/cell);
      for(let j=cy-1;j<=cy+1;j++) for(let i=cx-1;i<=cx+1;i++) for(const p of occupied.get(i+','+j)||[]) if((p.x-x)**2+(p.y-y)**2<(p.r+r+30)**2) return false;
      return true;
    };
    const forests=[[840,1390,330,265],[1070,985,300,220],[1140,2570,220,365],[2050,875,225,230],[2540,1970,210,195],[1890,2785,310,175],[2770,2810,120,220],[3040,2070,216,190]];
    for(let i=0;i<22000 && (trees < treeTarget || rocks < rockTarget);i++) {
      const f=forests[i%forests.length], angle=this.rand()*Math.PI*2, radius=Math.sqrt(this.rand());
      const x=(f[0]+Math.cos(angle)*f[2]*radius)*scale, y=(f[1]+Math.sin(angle)*f[3]*radius)*scale;
      const stone = trees >= treeTarget || rocks < rockTarget && this.rand() < (rockTarget - rocks) / (treeTarget - trees + rockTarget - rocks);
      const r=stone?this.between(13,28):this.between(17,29);
      if(this.water(x,y)||this.roadCell[this.index(x,y)]||nearRoad(x,y,r)||this.nearHouse(x,y,r+45)||!clear(x,y,r)) continue;
      put(this.addProp(stone?'rock':this.rand()<.62?'pine':'tree',x,y,r,stone?125:90,true));
      if (stone) rocks++; else trees++;
    }
    for(const poi of this.pois) {
      const p=this.safePoint(poi.x+120,poi.y+120);
      this.vehicles.push({kind:'car',x:p.x,y:p.y,angle:0,hp:310,maxHp:310,fuel:100,speed:0,driver:null});
      for(let i=0;i<4;i++) this.lootSpots.push(this.safePoint(poi.x+this.between(-220,220),poi.y+this.between(-220,220)));
    }
    // Hidden caches use the same interaction and loot rules as the original island.
    for (const [kind, x, y] of [['bunker', 2200, 800], ['bunker', 1460, 2050], ['secret', 1070, 980], ['secret', 1910, 2800]]) {
      const p = this.safePoint(x * scale, y * scale);
      this.addProp(kind, p.x, p.y, kind === 'bunker' ? 21 : 15, kind === 'bunker' ? 290 : 160);
    }
    if (!legacy) expandFrontier(this);
    this.buildingGrid = new SpatialGrid(512);
    this.visibleBuildings = new Set();
    for (const b of this.buildings) this.buildingGrid.put(b,b.x,b.y,b.w,b.h);
    this.makeRoadGraph();
    this.bridges = [];
    for (const road of this.roads) for (let i=1;i<road.p.length;i++) {
      const [x,y]=road.p[i-1], [ex,ey]=road.p[i];
      const steps=Math.ceil(Math.hypot(ex-x,ey-y)/32);
      let start=null;
      for (let j=0;j<=steps;j++) {
        const t=j/steps, px=x+(ex-x)*t, py=y+(ey-y)*t;
        const wet=px>=0 && py>=0 && px<this.size && py<this.size && this.bareWater[this.index(px,py)];
        if (wet && start===null) start=Math.max(0,(j-1)/steps);
        if ((!wet || j===steps) && start!==null) {
          this.bridges.push({points:[[x+(ex-x)*start,y+(ey-y)*start],[px,py]],width:road.w});
          start=null;
        }
      }
    }
  }
  makeRoadGraph() {
    this.roadNodes = [];
    this.routeCache = new Map();
    const connect = (a, b) => {
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      a.edges.push({node:b, length});
      b.edges.push({node:a, length});
    };
    for (const road of this.roads) {
      let previous = null;
      for (const [x, y] of road.p) {
        const node = {x, y, id: this.roadNodes.length, edges:[]};
        this.roadNodes.push(node);
        if (previous) connect(previous, node);
        previous = node;
      }
    }
    for (let i=0; i<this.roadNodes.length; i++) for (let j=i+1; j<this.roadNodes.length; j++) {
      const a=this.roadNodes[i], b=this.roadNodes[j];
      if (Math.hypot(a.x-b.x,a.y-b.y) <= 330 && !a.edges.some(e => e.node === b) && !this.water((a.x+b.x)/2,(a.y+b.y)/2) && !this.hazardAt((a.x+b.x)/2,(a.y+b.y)/2,'lava')) connect(a,b);
    }
  }
  roadRoute(start, destination) {
    const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
    const nearest = p => {
      let best = null, distanceSquared = Infinity;
      for (const n of this.roadNodes) {
        const distanceToNode = (p.x - n.x) ** 2 + (p.y - n.y) ** 2;
        if (distanceToNode < distanceSquared) { best = n; distanceSquared = distanceToNode; }
      }
      return best;
    };
    const first=nearest(start), last=nearest(destination);
    if (!first || !last || distance(start,first)>3000 || distance(destination,last)>3000) return [];
    const key = first.id * this.roadNodes.length + last.id;
    const cached = this.routeCache.get(key);
    const acceptable = length => distance(start,first) + length + distance(last,destination) <= distance(start,destination) * 2.5;
    if (cached) return acceptable(cached.length) ? cached.path.slice() : [];
    const distances=new Map([[first,0]]), previous=new Map(), remaining=new Set(this.roadNodes);
    while (remaining.size) {
      let current=null;
      for (const n of remaining) if (distances.has(n) && (!current || distances.get(n)<distances.get(current))) current=n;
      if (!current || current===last) break;
      remaining.delete(current);
      for (const edge of current.edges) {
        const cost=distances.get(current)+edge.length;
        if (cost < (distances.get(edge.node) ?? Infinity)) {distances.set(edge.node,cost); previous.set(edge.node,current);}
      }
    }
    const length = distances.get(last) ?? Infinity;
    const result = [];
    if (length !== Infinity) for (let node = last; node; node = previous.get(node)) result.unshift(node);
    if (this.routeCache.size >= 256) this.routeCache.delete(this.routeCache.keys().next().value);
    this.routeCache.set(key, {path: result, length});
    return acceptable(length) ? result.slice() : [];
  }
  paintTerrain(c, detail = 0, view = {x: 0, y: 0, w: this.size, h: this.size}) {
    const {size, terrainMaterial: {land}} = this;
    c.fillStyle = NEO_WATER;
    c.fillRect(0, 0, size, size);
    c.lineJoin = c.lineCap = 'round';
    for (const [width, color] of [[255, '#238ba0'], [165, '#36b1b2'], [98, '#78d6c3'], [83, '#eaf2cb'], [63, '#edcf93'], [32, NEO_CLIFF]]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(land);
    }
    c.save();
    c.clip(land);
    c.fillStyle = NEO_GRASS;
    c.fill(land);

    for (const [x, y, rx, ry] of [[840,1390,330,265],[1070,985,300,220],[1140,2570,220,365],[2050,875,225,230],
      [2540,1970,210,195],[1890,2785,310,175],[2770,2810,120,220],[3040,2070,216,190]]) {
      const shade = c.createRadialGradient(x * 4, y * 4, 90, x * 4, y * 4, rx * 4);
      shade.addColorStop(0, '#267a62');
      shade.addColorStop(1, '#267a6200');
      this.oval(c, x * 4, y * 4, rx * 4, ry * 4, shade);
    }
    for (const [x, y] of [[1800,2650],[2350,1450],[1200,2130]]) {
      c.fillStyle = '#c9aa72';
      c.fillRect(x * 4 - 340, y * 4 - 230, 680, 460);
      for (let row = -180; row <= 180; row += 48) this.stroke(c, [[x * 4 - 320, y * 4 + row], [x * 4 + 320, y * 4 + row]], 8, '#9f8456');
    }
    paintFrontierTerrain(this, c);
    for (const ridge of this.ridges) if (!ridge.custom && this.visible(ridge, view, Math.max(ridge.rx, ridge.ry))) paintNeoRidge(this, c, ridge);
    paintNeoSiteGround(this, c, view);
    if (detail) neoGroundTexture(this, c, detail);
    c.restore();

    for (const water of this.waterways || []) paintNeoWatercourse(this, c, water.p, water.width);
    paintNeoWatercourse(this, c, this.river, 368);
    const lx = 7760, ly = 6940;
    this.oval(c, lx, ly, 931, 719, '#68d4c3');
    this.oval(c, lx, ly, 897, 684, '#3bb9b4');
    this.oval(c, lx + 34, ly - 20, 800, 570, '#238b9e');
    this.oval(c, lx + 108, ly - 44, 688, 460, '#217d95');
    for (const p of this.landPads || []) {
      this.oval(c, p.x, p.y, p.rx + 15, p.ry + 15, '#7bdbc2');
      this.oval(c, p.x, p.y, p.rx, p.ry, '#d6c984');
      this.oval(c, p.x, p.y, p.rx * .9, p.ry * .84, p.color);
    }
    drawCustomTerrain(this, c);
    if (detail) paintNeoLots(this, c, view);
    for (const road of this.roads) {
      this.stroke(c, road.p, road.w + 18, road.dirt ? '#a49163' : '#aaae95');
      this.stroke(c, road.p, road.w, road.dirt ? '#d0b783' : '#455b66');
      if (!road.dirt) {
        c.setLineDash([48, 72]);
        this.stroke(c, road.p, 5, '#dce4c1');
        c.setLineDash([]);
      }
    }
    for (const bridge of this.bridges) {
      this.stroke(c, bridge.points, bridge.width + 16, '#365d66');
      this.stroke(c, bridge.points, bridge.width, '#b8a17d');
      if (!detail) continue;
      const [[x, y], [ex, ey]] = bridge.points;
      const length = Math.hypot(ex - x, ey - y);
      if (!length) continue;
      const nx = (y - ey) / length * bridge.width * .42, ny = (ex - x) / length * bridge.width * .42;
      c.save();
      c.setLineDash([3, 10]);
      this.stroke(c, bridge.points, bridge.width * .84, '#947a60');
      c.setLineDash([]);
      for (const sign of [-1, 1]) this.stroke(c,
        [[x + sign * nx, y + sign * ny], [ex + sign * nx, ey + sign * ny]], 4, '#e8daab');
      c.restore();
    }
  }
  terrainChunk(cx, cy, detail = 2) {
    const key = cx + ',' + cy;
    const cached = this.chunkCache.get(key);
    if (cached?.detail === detail) {
      this.chunkCache.delete(key);
      this.chunkCache.set(key, cached);
      return cached.canvas;
    }
    const canvas = cached?.canvas || this.surface(this.chunkSize);
    const c = canvas.getContext('2d', {alpha: false});
    c.setTransform(1, 0, 0, 1, -cx * this.chunkSize, -cy * this.chunkSize);
    this.paintTerrain(c, detail, {x: cx * this.chunkSize, y: cy * this.chunkSize, w: this.chunkSize, h: this.chunkSize});
    this.chunkCache.delete(key);
    this.chunkCache.set(key, {canvas, detail});
    if (this.chunkCache.size > 48) this.chunkCache.delete(this.chunkCache.keys().next().value);
    return canvas;
  }
  drawParking(c, x, y, w, h) {
    c.fillStyle = '#828a7d';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#d5ccaa';
    for (let i = 6; i < w - 9; i += 24) c.fillRect(x + i, y + 3, 2, h * .6);
  }
  drawBridges(c) {
    const bridge = (ax, ay, bx, by, width) => {
      const d = Math.hypot(bx - ax, by - ay);
      if (d < 5) return;
      c.save();
      c.translate(ax, ay);
      c.rotate(Math.atan2(by - ay, bx - ax));
      c.fillStyle = '#536e69';
      c.fillRect(-3, -width / 2 - 5, d + 6, width + 14);
      c.fillStyle = '#9f8c72';
      c.fillRect(-3, -width / 2, d + 6, width);
      for (let n = 0; n < d; n += 10) {
        c.fillStyle = n % 20 ? '#786e5c' : '#8b7b62';
        c.fillRect(n, -width / 2, 1.6, width);
        if (n % 40 === 0) {
          c.fillStyle = '#4e5e58';
          c.fillRect(n - 2, -width / 2 - 7, 5, 7);
          c.fillRect(n - 2, width / 2, 5, 7);
        }
      }
      c.fillStyle = '#ddd0a3';
      c.fillRect(-3, -width / 2 - 3, d + 6, 3);
      c.fillRect(-3, width / 2, d + 6, 3);
      c.restore();
    };
    for (const r of this.roads) for (let i = 1; i < r.p.length; i++) {
      const [x, y] = r.p[i - 1],
        [ex, ey] = r.p[i],
        dx = ex - x,
        dy = ey - y,
        n = Math.ceil(Math.hypot(dx, dy) / 7);
      let start = null;
      for (let s = 0; s <= n; s++) {
        const k = s / n,
          xx = x + dx * k,
          yy = y + dy * k,
          wet = this.bareWater[this.index(xx, yy)];
        if (wet && start === null) start = Math.max(0, (s - 1) / n);
        if ((!wet || s === n) && start !== null) {
          bridge(x + dx * start, y + dy * start, xx, yy, r.w);
          start = null;
        }
      }
    }
  }
  drawDocks(c) {
    // Boardwalks extend from the bank. Players can swim next to their boats.
    const dock = (x, y, n, angle) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.fillStyle = '#496d66';
      c.fillRect(2, 2, n, 11);
      c.fillStyle = '#b5956f';
      c.fillRect(0, -4, n, 11);
      c.fillStyle = '#776e58';
      for (let i = 0; i < n; i += 7) c.fillRect(i, -4, 1.4, 11);
      c.fillStyle = '#5e6250';
      for (let i = 0; i < n; i += 28) {
        c.fillRect(i, -8, 3, 5);
        c.fillRect(i, 5, 3, 6);
      }
      c.restore();
    };
    dock(1740, 1685, 90, .16);
    dock(489, 2450, 73, -3.04);
    dock(2930, 3065, 82, -3.04);
  }
  drawGround(ctx, view) {
    const chunk=this.chunkSize;
    ctx.fillStyle = NEO_WATER;
    ctx.fillRect(view.x, view.y, view.w, view.h);
    const last = Math.ceil(this.size / chunk) - 1;
    const minX = Math.max(0, Math.floor(view.x / chunk)), minY = Math.max(0, Math.floor(view.y / chunk));
    const maxX = Math.min(last, Math.floor((view.x + view.w) / chunk));
    const maxY = Math.min(last, Math.floor((view.y + view.h) / chunk));
    if (minX > maxX || minY > maxY) return;
    if (ctx.getTransform().a < .35 || (maxX - minX + 1) * (maxY - minY + 1) > 40) {
      if (!this.terrainOverview) {
        this.terrainOverview = this.surface(1024);
        const overview = this.terrainOverview.getContext('2d', {alpha: false});
        const scale = this.terrainOverview.width / this.size;
        overview.scale(scale, scale);
        this.paintTerrain(overview);
      }
      ctx.drawImage(this.terrainOverview, 0, 0, this.size, this.size);
      return;
    }
    const detail = profile.status.decoration < 25 ? 0 : profile.status.decoration < 70 ? 1 : 2;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      ctx.drawImage(this.terrainChunk(x, y, detail), x * chunk, y * chunk);
    }
  }
  drawBuildings(c, view, actor) {
    const nearby = this.buildingGrid.nearRect(view.x - 160, view.y - 160, view.x + view.w + 160, view.y + view.h + 160, this.visibleBuildings);
    nearby.forEach(b => {
      if (!this.visible(b, view, 12)) return;
      const {
        x,
        y,
        w,
        h
      } = b;
      const inside = actor && actor.x > x - 16 && actor.x < x + w + 16 && actor.y > y - 16 && actor.y < y + h + 16;
      c.save();
      if (profile.status.shadows) {
        this.fill(c, [[x, y], [x + w, y], [x + w + 18, y + 15], [x + w + 18, y + h + 15],
          [x + 12, y + h + 15], [x, y + h]], '#16354857');
      }
      if (inside) drawNeoInterior(c, b);
      else this.drawRoof(c, b);
      if (b.sign && c.getTransform().a > .42) txt(c, b.sign, x + w / 2, y + 13, '#fff0d6', 11);
      const doorPos = {
        N: [x + w / 2, y],
        S: [x + w / 2, y + h],
        E: [x + w, y + h / 2],
        W: [x, y + h / 2]
      }[b.door];
      c.translate(doorPos[0], doorPos[1]);
      const angle = {
        N: Math.PI,
        S: 0,
        W: Math.PI / 2,
        E: -Math.PI / 2
      }[b.door];
      c.rotate(angle);
      c.fillStyle = '#d7d0aa';
      c.fillRect(-22, 0, 44, 7);
      c.fillStyle = '#938e77';
      c.fillRect(-23, 6, 46, 3);
      c.restore();
    });
  }
  drawRoof(c, b) {
    if (c.getTransform().a < .35) {
      const [base, light, dark] = neoRoofPalette(b);
      c.fillStyle = dark;
      c.fillRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
      c.fillStyle = base;
      c.fillRect(b.x, b.y, b.w, b.h);
      c.fillStyle = light;
      c.fillRect(b.x, b.y, b.w, b.h * .24);
      return;
    }
    const pixels = Math.ceil(b.w + 4) * Math.ceil(b.h + 4);
    if (pixels > 128 * 1024) {
      drawNeoRoof(this, c, b);
      return;
    }
    let sprite = this.roofCache.get(b);
    if (sprite) this.roofCache.delete(b);
    else {
      sprite = this.surface(Math.ceil(b.w + 4), Math.ceil(b.h + 4));
      drawNeoRoof(this, sprite.getContext('2d'), {...b, x: 2, y: 2, palette: neoRoofPalette(b)});
      this.roofPixels += pixels;
    }
    this.roofCache.set(b, sprite);
    while (this.roofPixels > 2 * 1024 * 1024) {
      const oldest = this.roofCache.keys().next().value;
      const evicted = this.roofCache.get(oldest);
      this.roofPixels -= evicted.width * evicted.height;
      this.roofCache.delete(oldest);
    }
    c.drawImage(sprite, b.x - 2, b.y - 2);
  }
  makeAtlas() {
    this.atlas = this.surface(960);
    const c = this.atlas.getContext('2d', {
        alpha: false
      }),
      s = this.atlas.width / this.size;
    c.scale(s, s);
    this.paintTerrain(c);
    for (const p of this.props) {
      if (p.kind === 'pine' || p.kind === 'tree') {
        const r = p.r * .82;
        this.oval(c, p.x + 3, p.y + 3, r, r * .79, '#316852');
        this.oval(c, p.x, p.y, r * .78, r * .78, p.kind === 'pine' ? '#286e5b' : '#51a65f');
      } else if (p.kind === 'rock') this.oval(c, p.x, p.y, p.r * .7, p.r * .56, '#8c9095');
    }
    this.buildings.forEach(b => this.drawRoof(c, b));
    for (const o of this.landmarks || []) drawFrontierLandmark(c, o);
    for (const o of this.links || []) if (!o.layer && !o.hidden) this.oval(c, o.x, o.y, 37, 37, '#8ef0eb');
  }
  drawMap(ctx, x, y, w, h) {
    ctx.drawImage(this.atlas, x, y, w, h);
  }
}
