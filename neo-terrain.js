// Procedural materials. World coordinates still come from Island and its masks.
const NEO_WATER = '#176a81';
const NEO_GRASS = '#66a875';
const NEO_CLIFF = '#316d64';

function neoTerrainMaterial(island) {
  const land = new Path2D();
  for (const polygon of island.coasts) {
    // All subpaths wind the same way so overlapping headlands form a union.
    const area = polygon.reduce((sum, p, i) => {
      const q = polygon[(i + 1) % polygon.length];
      return sum + p[0] * q[1] - p[1] * q[0];
    }, 0);
    const points = area < 0 ? [...polygon].reverse() : polygon;
    land.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) land.lineTo(...points[i]);
    land.closePath();
  }
  return {land, textures: new Map()};
}

// The variation depends only on coordinates, and never advances the world generator.
function neoNoise(x, y) {
  let n = Math.imul(x + 311, 374761393) + Math.imul(y + 911, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

function neoGroundTexture(island, c, detail) {
  const textures = island.terrainMaterial.textures;
  if (!textures.has(detail)) {
    const tile = island.surface(256);
    const brush = tile.getContext('2d');
    for (let i = 0; i < detail * 85; i++) {
      const x = Math.floor(neoNoise(i, 1) * 256), y = Math.floor(neoNoise(i, 2) * 256);
      brush.fillStyle = i % 3 ? '#193f3830' : '#f6f7c650';
      brush.fillRect(x, y, 2 + i % 5, 1 + i % 3);
      if (detail === 2 && i % 5 === 0) {
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x - 1, y - 5);
        brush.lineTo(x + 2, y - 2);
        brush.fill();
      }
    }
    textures.set(detail, tile);
  }
  c.fillStyle = c.createPattern(textures.get(detail), 'repeat');
  c.fillRect(0, 0, island.size, island.size);
}

function paintNeoRidge(island, c, ridge) {
  const {x, y, rx, ry} = ridge;
  const snowy = y < 3200 && x > 8200;
  const warm = ridge.hue === 'warm';
  const colors = snowy ? ['#668d9a', '#8eb8c2', '#b9dde1', '#ecfbf2'] :
    warm ? ['#70534e', '#925f4e', '#bd805e', '#eab283'] : ['#486f66', '#638e76', '#84a384', '#b6c798'];
  const rim = Array.from({length: 18}, (_, i) => .88 + neoNoise(Math.floor(x) + i, Math.floor(y)) * .14);
  const ring = (scale, shift) => rim.map((noise, i) => {
    const angle = i * Math.PI / 9;
    return [x + Math.cos(angle) * rx * noise * scale, y + Math.sin(angle) * ry * noise * scale - shift];
  });
  const scales = [1, .84, .63, .39];
  for (const [i, scale] of scales.entries()) {
    const points = ring(scale, i * ry * .09);
    island.fill(c, points, colors[i]);
    for (let k = 1; k < points.length / 2; k += 2) {
      const a = points[k], b = points[k + 1];
      island.fill(c, [a, b, [b[0], b[1] + ry * .045], [a[0], a[1] + ry * .066]], '#25384724');
    }
  }
}

function paintNeoWatercourse(island, c, points, width) {
  island.stroke(c, points, width + 15, '#4d947c');
  island.stroke(c, points, width, '#5dcab6');
  island.stroke(c, points, width * .8, '#329ca7');
  island.stroke(c, points, width * .51, '#238399');
  island.stroke(c, points, width * .19, '#1f7e95');
}

function drawNeoWater(c, island, view, time, graphics) {
  if (!graphics.atmosphere || !graphics.particles) return;
  const step = Math.max(168, Math.sqrt(view.w * view.h / 64));
  const density = graphics.particles / 100;
  const firstX = Math.floor(view.x / step), firstY = Math.floor(view.y / step);
  c.beginPath();
  for (let row = firstY; row * step < view.y + view.h; row++) {
    for (let col = firstX; col * step < view.x + view.w; col++) {
      const n = neoNoise(col, row);
      if (n > density) continue;
      const x = (col + .2 + .6 * n) * step, y = (row + .2 + .6 * neoNoise(row, col)) * step;
      const drift = Math.sin(n * 26 + time * 1.4) * 8;
      if (!island.water(x - 22, y) || !island.water(x + 22, y)) continue;
      c.moveTo(x - 12 + drift, y);
      c.quadraticCurveTo(x + drift, y - 3, x + 12 + drift, y);
      c.moveTo(x - 6 - drift, y + 6);
      c.lineTo(x + 8 - drift, y + 6);
    }
  }
  c.strokeStyle = '#b7ffff74';
  c.lineWidth = 1.5;
  c.stroke();
}

function paintNeoSiteGround(island, c, view) {
  for (const [name, x, y, , , accent, , icon] of island.sites || []) {
    if (['grove', 'beacon', 'core'].includes(icon)) continue;
    const urban = ['market', 'neon'].includes(icon);
    const wide = ['rocket', 'robot', 'crane'].includes(icon);
    const rx = wide ? 335 : 220, ry = urban ? 191 : 157;
    if (!island.visible({x, y}, view, rx + 10)) continue;
    const tile = urban ? '#263c552d' : '#28485b29';
    const octagon = [[x - rx, y - ry + 43], [x - rx + 43, y - ry], [x + rx - 43, y - ry],
      [x + rx, y - ry + 43], [x + rx, y + ry - 43], [x + rx - 43, y + ry],
      [x - rx + 43, y + ry], [x - rx, y + ry - 43]];
    island.fill(c, octagon, tile);
    island.stroke(c, [...octagon, octagon[0]], 4, '#e1f4dd54');
    c.save();
    island.trace(c, octagon);
    c.clip();
    c.fillStyle = '#d1e4dc36';
    for (let dx = -rx + 40; dx < rx; dx += 48) c.fillRect(x + dx, y - ry, 1.4, ry * 2);
    for (let dy = -ry + 40; dy < ry; dy += 48) c.fillRect(x - rx, y + dy, rx * 2, 1.4);
    c.restore();
    for (const side of [-1, 1]) {
      const col = x + (rx - 31) * side;
      island.stroke(c, [[col, y - 96], [col, y + 96]], 3, accent + '7d');
      for (const py of [-110, 110]) island.oval(c, col, y + py, 5, 5, accent);
    }
    if (name === 'BORGO AURORA') {
      for (const side of [-1, 1]) {
        const col = x + side * 194;
        island.oval(c, col, y - 118, 45, 28, '#56987985');
        island.oval(c, col, y - 121, 30, 18, '#a2c4789c');
        island.stroke(c, [[col - 22, y - 120], [col + 22, y - 120]], 3, '#d6d894');
      }
    }
  }
}

function paintNeoLots(island, c, view) {
  for (const b of island.buildings) {
    if (!island.visible(b, view, 58)) continue;
    const {x, y, w, h, style} = b;
    const yard = style === 'town' || style === 'wood';
    const concrete = style === 'polar' ? '#b1c9d3' : style === 'neon' ? '#5d6387' : '#92a39b';
    if (island.water(x + w / 2, y + h / 2)) continue;
    c.fillStyle = yard ? '#81a679' : concrete;
    c.fillRect(x - 13, y - 11, w + 26, h + 24);
    c.strokeStyle = yard ? '#d5ce9c88' : '#e5eee69c';
    c.lineWidth = 2;
    c.strokeRect(x - 12, y - 10, w + 24, h + 22);
    c.fillStyle = yard ? '#d9bc89' : '#617381';
    if (b.door === 'S' || b.door === 'N') {
      c.fillRect(x + w / 2 - 16, b.door === 'S' ? y + h : y - 19, 32, 19);
    } else {
      c.fillRect(b.door === 'E' ? x + w : x - 19, y + h / 2 - 16, 19, 32);
    }
  }
}
