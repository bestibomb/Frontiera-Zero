class Pool {
  constructor(limit) {
    this.items = [];
    this.free = [];
    this.limit = limit;
  }
  add(data) {
    if (this.items.length >= this.limit) return;
    const o = Object.assign(this.free.pop() || {}, data);
    this.items.push(o);
    return o;
  }
  tick(dt, fn) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i];
      o.life -= dt;
      if (o.life <= 0 || fn(o, dt) === false) {
        this.free.push(o);
        this.items[i] = this.items[this.items.length - 1];
        this.items.pop();
      }
    }
  }
}
class SpatialGrid {
  constructor(cell = 128) {
    this.cell = cell;
    this.cells = new Map();
    this.buckets = [];
  }
  clear() {
    for (const list of this.cells.values()) {
      list.length = 0;
      if (this.buckets.length < 512) this.buckets.push(list);
    }
    this.cells.clear();
  }
  put(o, x = o.x, y = o.y, w = 0, h = 0) {
    const s = this.cell;
    for (let j = Math.floor(y / s); j <= Math.floor((y + h) / s); j++) for (let i = Math.floor(x / s); i <= Math.floor((x + w) / s); i++) {
      const k = i + j * 512;
      let list = this.cells.get(k);
      if (!list) this.cells.set(k, list = this.buckets.pop() || []);
      list.push(o);
    }
  }
  find(x, y, r, padding, test, scope, height, bullet, layer) {
    const s = this.cell, search = r + padding;
    const left = Math.floor((x - search) / s), right = Math.floor((x + search) / s);
    const bottom = Math.floor((y + search) / s);
    for (let j = Math.floor((y - search) / s); j <= bottom; j++) for (let i = left; i <= right; i++) {
      const list = this.cells.get(i + j * 512);
      if (list) for (const o of list) if (test.call(scope, o, x, y, r, height, bullet, layer)) return o;
    }
    return null;
  }
  near(x, y, r, out) {
    return this.nearRect(x - r, y - r, x + r, y + r, out);
  }
  nearRect(x1, y1, x2, y2, out = new Set()) {
    out.clear();
    const s = this.cell;
    for (let j = Math.floor(y1 / s); j <= Math.floor(y2 / s); j++) for (let i = Math.floor(x1 / s); i <= Math.floor(x2 / s); i++) {
      const list = this.cells.get(i + j * 512);
      if (list) for (const o of list) out.add(o);
    }
    return out;
  }
}
