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
  paintTerrain(c) {
    const S=this.size;
    c.fillStyle='#327d88'; c.fillRect(0,0,S,S); c.lineJoin='round'; c.lineCap='round';
    for (const coast of this.coasts) {this.trace(c,coast); c.strokeStyle='#e0cf9a'; c.lineWidth=72; c.stroke();}
    for (const coast of this.coasts) this.fill(c,coast,'#91aa74');
    c.save();
    c.beginPath();
    for (const coast of this.coasts) {
      c.moveTo(...coast[0]);
      for (let i = 1; i < coast.length; i++) c.lineTo(...coast[i]);
      c.closePath();
    }
    c.clip();
    for (const [x,y,rx,ry] of [[840,1390,330,265],[1070,985,300,220],[1140,2570,220,365],[2050,875,225,230],[2540,1970,210,195],[1890,2785,310,175],[2770,2810,120,220],[3040,2070,216,190]])
      this.oval(c,x*4,y*4,rx*4,ry*4,'#769968');
    for (const [x,y] of [[1800,2650],[2350,1450],[1200,2130]]) {
      c.fillStyle='#c2b881'; c.fillRect(x*4-340,y*4-230,680,460);
      c.strokeStyle='#a89d6d'; c.lineWidth=8;
      for (let row=-180;row<=180;row+=48) this.stroke(c,[[x*4-320,y*4+row],[x*4+320,y*4+row]],8,'#a89d6d');
    }
    for(const h of this.ridges) {this.oval(c,h.x,h.y,h.rx,h.ry,h.hue==='warm'?'#a7a483':'#9da98a'); this.oval(c,h.x,h.y,h.rx*.7,h.ry*.7,'#acb197');}
    paintFrontierTerrain(this,c);
    c.restore();
    for (const water of this.waterways || []) this.stroke(c,water.p,water.width,'#56a49c');
    this.stroke(c,this.river,368,'#56a49c');
    this.oval(c,1940*4,1735*4,231*4,178*4,'#56a49c');
    for (const p of this.landPads || []) {
      this.oval(c, p.x, p.y, p.rx + 13, p.ry + 13, '#86b4a1');
      this.oval(c, p.x, p.y, p.rx, p.ry, p.color);
    }
    drawCustomTerrain(this, c);
    for(const road of this.roads) {this.stroke(c,road.p,road.w+20,'#c5bc9b'); this.stroke(c,road.p,road.w,road.dirt?'#c9bc90':'#606d6b'); if(!road.dirt){c.setLineDash([48,72]); this.stroke(c,road.p,5,'#d7cb9e'); c.setLineDash([]);}}
    for (const bridge of this.bridges) {
      this.stroke(c,bridge.points,bridge.width+16,'#536e69');
      this.stroke(c,bridge.points,bridge.width,'#a79478');
    }
  }
  terrainChunk(cx,cy) {
    const key=cx+','+cy;
    if(this.chunkCache.has(key)) {const cached=this.chunkCache.get(key); this.chunkCache.delete(key); this.chunkCache.set(key,cached); return cached;}
    const canvas=this.surface(this.chunkSize),c=canvas.getContext('2d',{alpha:false});
    c.translate(-cx*this.chunkSize,-cy*this.chunkSize); this.paintTerrain(c);
    this.chunkCache.set(key,canvas);
    if(this.chunkCache.size>80) this.chunkCache.delete(this.chunkCache.keys().next().value);
    return canvas;
  }
  drawRidge(c, m) {
    const warm = m.hue === 'warm';
    const colors = warm ? ['#8e9b71', '#a4a481', '#908d79', '#b9ac8e', '#908979', '#c6b59b', '#aaa18b', '#d3c4a4'] : ['#8d9d76', '#a2ad8d', '#8a9988', '#b4b8a0', '#84938a', '#c3c4ae', '#a4afa0', '#d3d0b8'];
    const n = 19,
      noise = Array.from({
        length: n
      }, () => this.between(.81, 1.13));
    const ring = (scale, offset) => Array.from({
      length: n
    }, (_, i) => {
      const a = i * Math.PI * 2 / n;
      return [m.x + Math.cos(a) * m.rx * noise[i] * scale + offset * .3, m.y + Math.sin(a) * m.ry * noise[i] * scale - offset];
    });
    for (let i = 0; i < colors.length; i++) {
      const s = [1.11, 1.04, .89, .86, .61, .58, .35, .32][i],
        off = [-8, 0, 9, 16, 19, 30, 36, 43][i];
      this.fill(c, ring(s, off), colors[i]);
    }
    for (let i = 0; i < 26; i++) {
      const a = this.rand() * Math.PI * 2,
        s = this.between(.38, .96),
        x = m.x + Math.cos(a) * m.rx * .85 * s,
        y = m.y + Math.sin(a) * m.ry * .85 * s,
        sz = this.between(5, 14);
      this.fill(c, [[x - sz, y + 4], [x - 3, y - sz * .7], [x + sz, y], [x + sz * .4, y + sz * .3]], warm ? '#958c7c' : '#8c998d');
      this.fill(c, [[x - sz, y + 4], [x - 3, y - sz * .7], [x + sz * .3, y - 2]], warm ? '#d2bd9e' : '#cbd1b8');
    }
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
    ctx.fillStyle='#327d88'; ctx.fillRect(view.x,view.y,view.w,view.h);
    const minX=Math.max(0,Math.floor(view.x/chunk)), minY=Math.max(0,Math.floor(view.y/chunk));
    const maxX=Math.min(Math.ceil(this.size/chunk)-1,Math.floor((view.x+view.w)/chunk));
    const maxY=Math.min(Math.ceil(this.size/chunk)-1,Math.floor((view.y+view.h)/chunk));
    if (ctx.getTransform().a < .35 || (maxX - minX + 1) * (maxY - minY + 1) > 64) {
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
    for (let y=minY; y<=maxY; y++) for (let x=minX; x<=maxX; x++) ctx.drawImage(this.terrainChunk(x,y),x*chunk,y*chunk);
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
        c.fillStyle = 'rgba(37,54,49,.24)';
        c.fillRect(x + 5, y + 7, w, h);
      }
      c.fillStyle = b.style === 'works' ? '#abb0a0' : '#bfa686';
      c.fillRect(x, y, w, h);
      if (inside) {
        if (b.style === 'works') {
          c.fillStyle = '#969c92';
          for (let xx = x + 15; xx < x + w; xx += 25) c.fillRect(xx, y, 1, h);
          for (let yy = y + 15; yy < y + h; yy += 25) c.fillRect(x, yy, w, 1);
        } else {
          for (let yy = y + 8; yy < y + h - 4; yy += 10) {
            c.fillStyle = '#a99070';
            c.fillRect(x + 4, yy, w - 8, 1);
            for (let xx = x + 15 + yy % 3 * 7; xx < x + w - 7; xx += 37) c.fillRect(xx, yy, 1, 9);
          }
          c.fillStyle = b.style === 'wood' ? '#8b8671' : '#9d9682';
          c.fillRect(x + w * .38, y + h * .35, w * .32, h * .3);
          c.strokeStyle = '#b3aa8e';
          c.lineWidth = 2;
          c.strokeRect(x + w * .38 + 3, y + h * .35 + 3, w * .32 - 6, h * .3 - 6);
        }
      }
      for (const p of b.parts) {
        c.fillStyle = '#475951';
        c.fillRect(p.x, p.y, p.w, p.h);
        c.fillStyle = '#c3b9a0';
        c.fillRect(p.x + 1, p.y + 1, Math.max(1, p.w - 2), Math.min(3, p.h - 1));
      }
      // Crossing the sill removes the roof for an unobstructed indoor view.
      if (!inside) this.drawRoof(c, b);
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
    const {
      x,
      y,
      w,
      h
    } = b;
    const schemes = {
      town: ['#ac745f', '#cb8970', '#815e53'],
      port: ['#668b8c', '#8da4a0', '#536c70'],
      works: ['#788a8c', '#98a5a0', '#53696c'],
      wood: ['#a28463', '#b79c72', '#756d55'],
      field: ['#79928b', '#99a69a', '#576d64'],
      ...FRONTIER_PALETTES
    };
    const [main, light, dark] = schemes[b.style];
    c.fillStyle = '#4e5c56';
    c.fillRect(x - 2, y - 2, w + 4, h + 4);
    c.fillStyle = main;
    c.fillRect(x + 2, y + 2, w - 4, h - 4);
    c.fillStyle = light;
    c.fillRect(x + 2, y + 2, w - 4, 4);
    c.fillStyle = dark;
    c.fillRect(x + 2, y + h - 5, w - 4, 4);
    if (b.style === 'town' || b.style === 'wood') {
      const crest = y + h * .44;
      this.fill(c, [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 13, crest], [x + 13, crest]], light);
      c.fillStyle = dark;
      c.fillRect(x + 12, crest, w - 24, 3);
      for (let yy = y + 12; yy < y + h - 3; yy += 9) {
        c.fillStyle = '#454c452c';
        c.fillRect(x + 4, yy, w - 8, 1.4);
        for (let xx = x + 10 + Math.floor((yy - y) / 9) % 2 * 7; xx < x + w - 4; xx += 17) c.fillRect(xx, yy - 5, 1.5, 5);
      }
      c.fillStyle = '#66685a';
      c.fillRect(x + w * .72, y + h * .24, 11, 15);
      c.fillStyle = '#c3b6a0';
      c.fillRect(x + w * .72 - 1, y + h * .24 - 1, 12, 4);
    } else {
      for (let xx = x + 9; xx < x + w - 2; xx += 8) {
        c.fillStyle = '#cbd3bd50';
        c.fillRect(xx, y + 6, 1.4, h - 12);
      }
      const sx = x + w * .46,
        sy = y + h * .27;
      c.fillStyle = '#4e6669';
      c.fillRect(sx + 2, sy + 3, Math.min(w * .38, 43), 18);
      c.fillStyle = '#9caea3';
      c.fillRect(sx, sy, Math.min(w * .38, 43), 17);
      c.fillStyle = '#52757b';
      c.fillRect(sx + 3, sy + 3, Math.min(w * .38, 43) - 6, 11);
      c.fillStyle = '#9eb5ac';
      c.fillRect(sx + 14, sy + 3, 2, 11);
      c.fillStyle = '#485d60';
      c.fillRect(x + 10, y + h * .58, 16, 14);
      for (let j = 0; j < 3; j++) {
        c.fillStyle = '#a6afa2';
        c.fillRect(x + 12, y + h * .58 + 2 + j * 4, 11, 1.5);
      }
    }
  }
  makeAtlas() {
    this.atlas = this.surface(640);
    const c = this.atlas.getContext('2d', {
        alpha: false
      }),
      s = this.atlas.width / this.size;
    c.scale(s, s);
    this.paintTerrain(c);
    for (const p of this.props) {
      if (p.kind === 'pine' || p.kind === 'tree') {
        const r = p.r * .82;
        this.oval(c, p.x + 3, p.y + 3, r, r * .79, '#577956');
        this.oval(c, p.x, p.y, r * .78, r * .78, p.kind === 'pine' ? '#537e60' : '#6b915d');
      } else if (p.kind === 'rock') this.oval(c, p.x, p.y, p.r * .7, p.r * .56, '#82897c');
    }
    this.buildings.forEach(b => this.drawRoof(c, b));
    for (const o of this.landmarks || []) drawFrontierLandmark(c, o, 0, true);
    for (const o of this.links || []) if (!o.layer && !o.hidden) this.oval(c, o.x, o.y, 37, 37, '#8ef0eb');
  }
  drawMap(ctx, x, y, w, h) {
    ctx.drawImage(this.atlas, x, y, w, h);
  }
}
