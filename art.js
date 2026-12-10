// Illustrazioni e animazioni Canvas
// All sprite coordinates are local to the illustrated object. Positive x faces east.
const Art = (() => {
  const ink = '#172c42',
    steel = '#acc3c1',
    lamp = '#baf5e7';
  const palettes = ['#ff9b63', '#54e0c3', '#c59af4', '#ffcf58', '#ee759e', '#81b9ff', '#ade383'];
  const rarityColors = ['#bac3c8', '#72d28e', '#67b8fa', '#b581f1', '#ffa458', '#f7da67', '#65ece9'];
  const spriteCache = new Map();
  function hash(value) {
    let result = 0;
    for (const char of String(value ?? '')) result = result * 31 + char.charCodeAt(0) >>> 0;
    return result;
  }
  function accent(value, fallback = palettes[0]) {
    if (value === undefined || value === null || value === '' || value === 'base' || value === 'default') return fallback;
    if (typeof value === 'string' && /^(#|rgb\(|hsl\()/.test(value)) return value;
    return palettes[(typeof value === 'number' ? Math.abs(value) : hash(value)) % palettes.length];
  }
  function shape(c, points, fill, stroke, width = 1.5) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function line(c, points, color, width = 1.5) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function oval(c, x, y, rx, ry, fill, stroke, width = 1) {
    c.beginPath();
    c.ellipse(x, y, Math.max(.05, rx), Math.max(.05, ry), 0, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function box(c, x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function cornerBox(c, x, y, w, h, cut, fill, stroke, width) {
    shape(c, [x + cut, y, x + w - cut, y, x + w, y + cut, x + w, y + h - cut, x + w - cut, y + h, x + cut, y + h, x, y + h - cut, x, y + cut], fill, stroke, width);
  }
  function withOrigin(c, x, y, angle, paint) {
    c.save();
    c.translate(x, y);
    if (angle) c.rotate(angle);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    paint();
    c.restore();
  }
  function cached(key, w, h, paint) {
    if (spriteCache.has(key)) return spriteCache.get(key);
    const canvas = document.createElement('canvas'),
      factor = 2;
    canvas.width = w * factor;
    canvas.height = h * factor;
    const c = canvas.getContext('2d');
    c.scale(factor, factor);
    c.translate(w / 2, h / 2);
    c.lineCap = c.lineJoin = 'round';
    paint(c);
    const sprite = {
      canvas,
      w,
      h
    };
    spriteCache.set(key, sprite);
    if (spriteCache.size > 192) spriteCache.delete(spriteCache.keys().next().value);
    return sprite;
  }
  function stamp(c, sprite, x, y, scale = 1) {
    c.drawImage(sprite.canvas, x - sprite.w * scale / 2, y - sprite.h * scale / 2, sprite.w * scale, sprite.h * scale);
  }
  function shadow(c, x, y, rx, ry) {
    if (!profile.status.shadows) return;
    oval(c, x + 7, y + 6, rx * 1.12, ry, '#182f5049');
  }
  function visor(c, x, y, s, trim) {
    withOrigin(c, x, y, 0, () => {
      c.scale(s, s);
      shape(c, [-8, -5, -4, -9, 3, -9, 8, -5, 9, 3, 5, 8, -2, 9, -7, 5], '#304e59', ink, 2);
      shape(c, [-7, -4, -3, -8, 2, -8, 5, -5, 0, -2, -6, 0], '#93bdc7');
      shape(c, [5, -6, 9, -4, 10, 2, 7, 5, 4, 3, 5, -1], '#132941');
      line(c, [7, -5, 8, -2, 9, 1, 7, 3], trim, 1.8);
      line(c, [-7, 1, -4, 5, 0, 6], '#527a83', 1.2);
    });
  }
  // Weapon silhouettes also render in inventory slots and on the ground.
  function weapon(c, id, x, y, size, color) {
    withOrigin(c, x, y, 0, () => {
      c.scale(size / 40, size / 40);
      const tone = color || '#a4b7b7';
      if (id === 'pickaxe') {
        line(c, [-12, 14, 9, -12], ink, 5);
        line(c, [-12, 14, 9, -12], '#ab7951', 2.4);
        shape(c, [-6, -14, 3, -17, 12, -14, 19, -6, 20, 1, 11, -7, 5, -9, -5, -10, -11, -7], tone, ink, 1.5);
      } else if (['bandage', 'medkit', 'mini', 'shield', 'dash', 'grenade'].includes(id)) {
        if (id === 'medkit') {
          cornerBox(c, -14, -8, 28, 19, 3, '#ecded0', ink, 2);
          box(c, -8, -11, 16, 3, ink);
          box(c, -3, -6, 6, 14, '#e56e5b');
          box(c, -7, -2, 14, 5, '#e56e5b');
        } else if (id === 'bandage') {
          shape(c, [-12, -5, -6, -10, 12, -5, 13, 6, 7, 10, -11, 4], '#ebdec3', ink);
          line(c, [-7, -8, -6, 5], '#bda784', 3);
          line(c, [0, -6, 1, 7], '#bda784', 2);
          line(c, [7, -5, 8, 7], '#c45f53', 3);
        } else if (id === 'grenade') {
          shape(c, [-6, -8, 4, -10, 9, -3, 10, 5, 6, 10, -4, 11, -10, 5, -10, -2], '#65845e', ink, 2);
          shape(c, [-5, -12, 4, -13, 7, -10, 10, -11, 13, -5, 11, -3, 7, -8, -4, -8], '#b6b995', ink);
          line(c, [-7, -2, 6, -3], '#aec887');
          line(c, [-3, 1, -1, 7], '#345747', 2);
        } else if (id === 'dash') {
          cornerBox(c, -11, -12, 22, 25, 5, '#394762', ink, 2);
          shape(c, [0, -10, -7, 2, -1, 2, -4, 10, 8, -4, 2, -3, 6, -10], '#93f5dc');
        } else {
          const small = id === 'mini';
          c.scale(small ? .8 : 1, small ? .8 : 1);
          shape(c, [-5, -12, 5, -12, 5, -6, 10, -2, 11, 8, 7, 12, -7, 12, -11, 8, -10, -2, -5, -6], '#90d8df', ink, 2);
          shape(c, [-8, 2, -2, 0, 4, 2, 9, 0, 9, 8, 6, 10, -6, 10, -9, 8], small ? '#62d1ad' : '#398ad2');
          box(c, -5, -14, 10, 4, '#e2cb94');
          line(c, [-7, -1, -8, 6], '#dcfff2', 1.6);
        }
      } else if (id === 'pistol') {
        shape(c, [-13, -7, 13, -7, 17, -4, 15, 0, -4, 1, -6, 12, -13, 10, -10, 1, -14, -1], tone, ink, 2);
        box(c, -10, -5, 18, 2, '#dde3cb');
        line(c, [-6, 1, 1, 4, 4, 0], ink, 1.6);
      } else if (id === 'rocket') {
        shape(c, [-17, -5, 12, -6, 18, -8, 18, 6, 12, 4, -18, 6, -20, 8, -20, -7], tone, ink, 2);
        box(c, -9, -6, 4, 12, '#e4a654');
        box(c, 5, -6, 4, 11, '#3f5b5e');
        shape(c, [-5, 5, 0, 5, -2, 12, -7, 10], ink);
        box(c, -2, -10, 8, 3, ink);
      } else if (id === 'arc' || id === 'nova') {
        shape(c, [-20, 0, -15, -7, -6, -9, -2, -6, 9, -7, 18, -4, 21, -1, 17, 1, 9, 0, 5, 4, -3, 4, -7, 11, -12, 9, -10, 3, -16, 3], tone, ink, 1.8);
        line(c, [-12, -3, -5, -5, 0, -2, 8, -4, 15, -3], id === 'arc' ? '#9df4f1' : '#ffe582', 2);
      } else if (id === 'shotgun') {
        shape(c, [-20, 3, -16, -2, -8, -2, -3, -5, 18, -5, 18, -1, 2, 0, -4, 3, -7, 2, -16, 7], tone, ink, 1.8);
        box(c, 2, -2, 10, 4, '#a57352');
        line(c, [-17, 4, -10, 0], '#cb9764', 2);
      } else if (['rifle', 'smg', 'sniper'].includes(id)) {
        const short = id === 'smg',
          long = id === 'sniper';
        shape(c, [-19, -4, -13, -4, -10, -1, -7, -5, 5, -5, 8, -3, short ? 13 : 20, -3, short ? 13 : 20, 0, 7, 0, 4, 3, -1, 3, -1, 9, -5, 9, -7, 3, -11, 3, -17, 6, -20, 5], tone, ink, 1.7);
        line(c, [-7, -3, 2, -3], '#deebda', 1.2);
        line(c, [-10, 3, -12, 8], ink, 2.7);
        if (long) {
          cornerBox(c, -6, -9, 12, 4, 1, '#365561', ink, 1);
          box(c, -3, -6, 5, 2, ink);
        } else box(c, 0, -5, 6, 4, '#758180');
      } else {
        // Loose ammunition, currency, and building materials.
        if (id === 'card') {
          cornerBox(c, -14, -9, 28, 18, 3, '#4e9fb7', ink, 2);
          line(c, [-9, -5, 9, -5], '#a9e3ed', 2);
          line(c, [-3, 3, 4, 3], '#def5f4', 2);
          line(c, [.5, 0, .5, 6], '#def5f4', 2);
        } else if (['coin', 'coins', 'gold'].includes(id)) {
          oval(c, 0, 0, 10, 10, '#edb75d', ink, 2);
          oval(c, 0, 0, 6.8, 6.8, null, '#fff0ac', 1.8);
        } else if (['wood', 'stone', 'metal'].includes(id)) {
          shape(c, [-13, -3, 0, -9, 13, -4, 13, 4, 0, 10, -13, 4], id === 'wood' ? '#b57e52' : id === 'stone' ? '#9da9a7' : '#6da4b1', ink);
          line(c, [-13, -3, 0, 3, 13, -4], ink, 1.5);
        } else {
          for (let n = -1; n <= 1; n++) {
            cornerBox(c, n * 7 - 2, -7, 5, 15, 1, '#bea677', ink, 1);
            shape(c, [n * 7 - 2, -7, n * 7 + 1, -12, n * 7 + 3, -7], '#efcb7d');
          }
        }
      }
    });
  }
  function actor(c, a, time = 0, opts = {}) {
    const t = time || 0,
      angle = a.angle || 0,
      lift = Math.max(0, Number(a.jump) || 0) * 8;
    const base = accent(a.color || a.skin),
      moving = Number(a.walk) || 0;
    const motion = !motionReduced();
    const feet = motion ? Math.sin(t * (a.sprint ? 17 : 13) + hash(a.name) % 7) * Math.min(1, Math.abs(moving)) * 4 : 0;
    if (opts.shadow !== false) shadow(c, a.x + Math.sin(t / 45) * 3 + lift * .28, a.y + Math.cos(t / 45) * 2 + lift * .25, 12 - lift * .2, 8);
    if (opts.player || opts.ally) {
      oval(c, a.x, a.y + 2, 15, 13, null, opts.player ? 'rgba(130,241,222,.75)' : 'rgba(115,183,246,.7)', 1.3);
    }
    withOrigin(c, a.x, a.y - lift, angle, () => {
      if (a.down) c.scale(1.15, .66);else if (a.crouch) c.scale(.86, .87);
      if (a.emote && motion) {
        const mode = a.outfit?.emote ? (a.outfit.emote.legacy?.[1] ?? a.outfit.emote.motion) : 0;
        if (mode === 1) c.rotate(t * 7);else if (mode === 2) c.translate(Math.sin(t * 12) * 3, Math.abs(Math.cos(t * 10)) * -3);else c.rotate(Math.sin(t * 10) * .17);
      }
      oval(c, -3 + feet, -5, 8, 3.8, '#273b47', ink);
      oval(c, -3 - feet, 5, 8, 3.8, '#273b47', ink);
      const backpack = a.bag && a.bag !== 'none' && a.bag !== 'nessuno';
      cornerBox(c, backpack ? -15 : -12, -7, backpack ? 8 : 6, 14, 2, backpack ? accent(a.bag, '#586e63') : '#586961', ink, 1.7);
      shape(c, [-10, -6, -6, -10, 1, -12, 7, -8, 8, 7, 2, 11, -7, 9, -10, 5], '#36525c', ink, 2);
      shape(c, [-7, -8, 0, -11, 5, -8, 2, -5, -5, -4], base);
      line(c, [-8, -8, -4, -10, 0, -11], '#dbfafa', 1.4);
      shape(c, [-8, 7, 0, 5, 6, 8, 1, 11, -5, 10], base);
      if (!a.down) {
        const reload = a.task?.kind === 'reload' && motion ? Math.sin(Math.PI * a.task.t / a.task.total) : 0;
        withOrigin(c, 15 - (a.recoil || 0) * 5 - reload * 4, 4 + reload * 2, reload * .48, () => {
          if (a.weapon === 'pickaxe') {
            c.rotate(.64 - (motion ? (a.recoil || 0) * 6 : 0));
            weapon(c, 'pickaxe', 1, 0, 22, a.outfit?.wraps?.pickaxe?.colors[0] || a.pickColor || '#bbd6cf');
          } else if (a.weapon) weapon(c, a.weapon, 1, 0, 23, a.outfit?.wraps?.[a.weapon]?.colors[0] || '#839c9f');
          if (opts.flash && motion) shape(c, [12, 0, 20, -4, 18, -1, 24, 0, 18, 2, 20, 4], '#fff0a7');
        });
        line(c, [0, -8, 6, -9, 10, -4, 14, 1], ink, 6);
        line(c, [1, -8, 6, -8, 10, -3], '#587680', 3.3);
        line(c, [1, 7, 5, 10, 11, 9, 16, 5], ink, 6);
        line(c, [3, 7, 6, 9, 10, 8], base, 3.5);
        oval(c, 15, 3.8, 2.7, 2.4, '#c7af91', ink, .8);
      }
      visor(c, -2, 0, .91, a.outfit?.skin?.colors[1] || (opts.player ? '#ffd88a' : '#e5e3b4'));
      if (a.down) {
        line(c, [4, -7, 12, -10, 15, -8], base, 3);
        line(c, [3, 6, 12, 9, 17, 8], base, 3);
      }
    });
  }
  function conifer(c, variation) {
    shadow(c, 0, 6, 25, 18);
    shape(c, [-4, 10, 2, 10, 5, 31, -1, 33, -5, 30], '#795c48', ink, 1.4);
    const shades = variation % 2 ? ['#235a57', '#35866e', '#68ad7d', '#a8d89d'] : ['#205453', '#347b71', '#5aa27d', '#b5dfa4'];
    const rings = [[22, 15, 2], [18, 10, -6], [13, 7, -14], [8, 5, -21]];
    for (const [w, h, y] of rings) {
      shape(c, [-w, y + h * .35, -w * .86, y, -w * .45, y - h * .8, -w * .18, y - h * .75, 0, y - h * 1.35, w * .35, y - h * .7, w * .66, y - h * .52, w, y + h * .2, w * .56, y + h * .55, w * .32, y + h * .36, 0, y + h, -w * .32, y + h * .58, -w * .65, y + h * .76], shades[0], '#294d43', 1);
      shape(c, [-w * .94, y + h * .22, -w * .45, y - h * .75, 0, y - h * 1.35, w * .07, y - h * .15, -w * .33, y + h * .1, -w * .37, y + h * .43], shades[2]);
      shape(c, [-w * .05, y - h * 1.13, w * .35, y - h * .65, w * .8, y, w * .2, y + h * .4], shades[1]);
    }
  }
  function broadleaf(c, variation) {
    shadow(c, 0, 5, 26, 21);
    shape(c, [-3, 9, 4, 10, 6, 29, -1, 32, -5, 28], '#89674a', ink, 1.5);
    const lobes = [[-10, 4, 15], [0, 9, 14], [13, 0, 13], [-12, -9, 12], [0, -12, 15], [8, -6, 12], [-5, -3, 12]];
    const greens = variation % 2 ? ['#2d785a', '#46a76b', '#79bd6d', '#bfe68b'] : ['#266c56', '#439765', '#67b77c', '#a2dc92'];
    lobes.forEach(([x, y, r], i) => {
      const points = [];
      for (let j = 0; j < 9; j++) {
        const a = j * Math.PI * 2 / 9 + i * .42;
        const k = 1 + .09 * Math.sin(j * 3.1 + i);
        points.push(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * .86);
      }
      shape(c, points, greens[i < 3 ? 0 : i % 3 + 1], i < 4 ? '#3c684f' : null, 1);
      if (i > 2) line(c, [x - r * .65, y - r * .05, x - r * .41, y - r * .39, x - r * .13, y - r * .42], greens[3], 1.4);
    });
  }
  function palm(c, v) {
    shadow(c, 1, 7, 24, 16);
    shape(c, [-4, 22, -7, 3, -4, -12, 2, -15, 2, 1, 4, 21], '#9f754c', '#554b42');
    for (let y = -1; y < 19; y += 6) line(c, [-4, y, 2, y + 1], '#deb483', 1.5);
    for (let i = 0; i < 8; i++) {
      withOrigin(c, -1, -12, i * Math.PI / 4 + v * .22, () => {
        shape(c, [-4, 2, 1, -4, 15, -7, 24, -4, 32, 3, 23, 1, 16, 5, 9, 4],
          i < 3 ? '#338664' : '#75b96b', '#2b7459', .9);
        line(c, [0, 0, 15, -2, 24, -1], '#c1e185', 1);
      });
    }
    oval(c, -2, -11, 4, 3, '#b3d47e', '#518861');
  }
  function boulder(c, v, moss = false) {
    shadow(c, 0, 6, 23, 14);
    const rock = v % 2 ? '#7b8d85' : '#869397';
    shape(c, [-24, 4, -19, -10, -11, -17, 4, -21, 15, -14, 23, -4, 22, 9, 11, 17, -8, 19, -21, 14], rock, '#485c5d', 1.8);
    shape(c, [-22, 0, -18, -9, -10, -15, 4, -18, 1, -6, -8, -2], '#b1b8a4');
    shape(c, [-7, -2, 1, -5, 12, 0, 17, 8, 7, 11, -9, 10], '#9fa9a0');
    shape(c, [4, -18, 14, -13, 21, -4, 14, 1, 1, -6], '#919f97');
    shape(c, [-20, 12, -8, 9, 7, 11, 17, 7, 21, 3, 21, 9, 10, 16, -7, 18], '#697c7c');
    line(c, [3, -6, 6, -3, 4, 1, 6, 4], '#627773', 1.1);
    line(c, [-19, 1, -16, -5, -13, -6], '#d1cdb1', 1.5);
    if (moss) shape(c, [-18, 2, -15, -6, -9, -9, -4, -6, -2, -2, -8, 3, -13, 1], '#75a762');
  }
  function chest(c, kind, opened) {
    const supply = kind === 'supply',
      wooden = kind === 'crate';
    const main = wooden ? '#b88458' : supply ? '#499fb0' : '#dca23f',
      bright = wooden ? '#e3b57d' : supply ? '#a1f4ef' : '#ffe59a';
    shadow(c, 0, 5, 22, 13);
    cornerBox(c, -21, -13, 42, 30, 4, wooden ? '#816548' : '#36494f', ink, 2);
    cornerBox(c, -19, -12, 38, 19, 3, opened ? '#233a42' : main, ink, 1.5);
    if (opened) {
      shape(c, [-20, -13, -17, -22, 13, -23, 18, -18, 18, -12], main, ink, 1.6);
      line(c, [-14, -19, 10, -20], bright, 2);
      line(c, [-14, 0, 11, 0], '#4d5c54', 1);
    } else {
      line(c, [-16, -9, 15, -9], bright, 2);
      if (wooden) {
        line(c, [-15, 4, 14, -9], '#d4a875', 4);
        line(c, [-10, -10, -10, 4], '#805d42', 1);
      } else {
        for (const x of [-14, 10]) box(c, x, -12, 4, 19, bright);
      }
    }
    for (const x of [-17, 13]) box(c, x, 8, 4, 6, main);
    line(c, [-16, 8, 16, 8], bright, 2);
    if (!opened && !wooden) cornerBox(c, -4, 3, 8, 8, 1, lamp, ink, 1.2);
  }
  function hardware(c, kind, opened) {
    if (kind === 'bunker' || kind === 'tunnel' || kind === 'secret') {
      const cement = kind === 'tunnel' ? '#88938a' : kind === 'secret' ? '#67795f' : '#8c9d93';
      shadow(c, 1, 5, 23, 15);
      shape(c, [-24, 12, -23, -5, -14, -17, 0, -22, 13, -17, 22, -7, 24, 12, 16, 18, -16, 18], cement, ink, 2);
      shape(c, [-17, 12, -16, -4, -8, -12, 1, -15, 11, -9, 16, -2, 17, 12], '#213c41', ink, 2);
      shape(c, [-12, 11, -11, -2, -5, -8, 2, -10, 10, -4, 11, 11], '#172b32');
      for (let i = 0; i < 3; i++) line(c, [-14 + i, 11 + i * 3, 14 - i, 11 + i * 3], '#667673', 1.7);
      if (kind !== 'tunnel') {
        box(c, 13, 1, 4, 7, '#58716f');
        box(c, 14, 2, 2, 2, opened ? '#f4af6d' : '#94efb1');
      }
    } else if (kind === 'vending' || kind === 'pump') {
      shadow(c, 0, 5, 18, 12);
      const vending = kind === 'vending';
      cornerBox(c, -15, -23, 30, 42, 4, vending ? '#4b7e86' : '#b95d50', ink, 2.2);
      cornerBox(c, -11, -18, 21, 18, 2, '#183b43', ink, 1.5);
      if (vending) {
        for (let i = 0; i < 3; i++) {
          box(c, -9 + i * 6, -15, 4, 7, ['#e9b86c', '#8ed8ca', '#dc8f6c'][i]);
          box(c, -9 + i * 6, -6, 4, 3, '#79b3af');
        }
        box(c, -8, 7, 16, 4, ink);
        box(c, 8, 2, 2, 3, lamp);
      } else {
        box(c, -8, -15, 15, 6, '#a2cab0');
        line(c, [14, -12, 20, -8, 20, 10, 17, 13, 14, 12], ink, 3);
        box(c, -8, 7, 16, 4, '#eee0bc');
      }
      line(c, [-11, -20, 7, -20], vending ? '#91b5a7' : '#f1a37c', 2);
    } else if (kind === 'pad' || kind === 'portal' || kind === 'bossaltar') {
      const portal = kind === 'portal',
        boss = kind === 'bossaltar',
        a = boss ? '#f2a369' : portal ? '#9d8feb' : '#78d2b7';
      shadow(c, 0, 3, 24, 17);
      shape(c, [-24, -4, -15, -17, 13, -18, 24, -7, 22, 10, 12, 17, -13, 17, -23, 8], '#42646b', ink, 2);
      oval(c, 0, 0, 17, 12, '#243d50', a, 2.5);
      if (portal) {
        for (const x of [-18, 18]) {
          shape(c, [x - 4, 2, x - 4, -16, x - 1, -27, x + 3, -26, x + 5, -1], '#596a87', ink);
          line(c, [x, -22, x, -12], a, 2);
        }
        oval(c, 0, -8, 12, 17, 'rgba(128,109,218,.35)', a, 2);
      } else if (boss) {
        shape(c, [-10, 4, -9, -7, -3, -13, 7, -12, 11, -5, 8, 3, 3, 4, 1, 8, -3, 7, -4, 5], a);
        box(c, -6, -5, 3, 3, ink);
        box(c, 3, -6, 3, 3, ink);
      } else {
        for (let i = 0; i < 2; i++) line(c, [-8, 3 - i * 6, 0, -2 - i * 6, 8, 3 - i * 6], a, 2.2);
      }
    } else if (kind === 'zip') {
      shadow(c, 0, 5, 15, 8);
      cornerBox(c, -12, 6, 24, 9, 3, '#667579', ink);
      shape(c, [-5, 9, -5, -21, 3, -25, 6, 10], '#648187', ink, 1.8);
      line(c, [-3, -11, 3, -14], '#e9ad5d', 3);
      cornerBox(c, -9, -27, 20, 8, 2, '#dca95e', ink, 1.5);
      oval(c, 0, -23, 4, 4, '#5b6b6c', ink);
    } else if (kind === 'van') {
      vehicleBody(c, 'truck', '#658b91');
      cornerBox(c, -11, -8, 17, 16, 3, '#314e5b', ink);
      line(c, [-6, 0, 3, 0], lamp, 3);
      line(c, [-1.5, -4.5, -1.5, 4.5], lamp, 3);
    } else if (kind === 'npc') {
      shadow(c, 0, 2, 12, 9);
      cornerBox(c, -10, -4, 20, 19, 4, '#977b57', ink, 2);
      line(c, [-9, 0, -5, 4, 7, -1], '#efd185', 3);
      visor(c, 0, -4, .92, '#ffcb71');
    } else chest(c, 'crate', false);
  }
  function grass(c, x, y, size = 1) {
    c.drawImage(cached('grass', 20, 15, ctx => {
      shape(ctx, [-7, 4, -8, -3, -3, 2, -2, -5, 1, 1, 7, -4, 4, 5], '#677f55');
      line(ctx, [-3, 4, -2, 0, 0, 5, 4, 0], '#8ca16c', 1);
    }).canvas, x - 10 * size, y - 7 * size, 20 * size, 15 * size);
  }
  function prop(c, o, time = 0) {
    if (o.kind === 'bush') return grass(c, o.x, o.y, o.r / 10);
    const kind = o.kind || o.type,
      v = ((Math.floor(o.x * .17) + Math.floor(o.y * .31)) % 4 + 4) % 4;
    const open = !!o.open,
      scale = (Number(o.r) || 22) / 23;
    const varied = ['tree', 'pine', 'rock'].includes(kind) ? v : 0;
    const tropical = (kind === 'tree' || kind === 'rock') && o.x < 4950 && o.y < 5350;
    const sprite = cached('prop/' + Number(profile.status.shadows) + '/' + kind + '/' + varied + '/' + open + '/' + tropical, 82, 82, ctx => {
      if (kind === 'pine') conifer(ctx, v);
      else if (kind === 'tree' && tropical && v < 3) palm(ctx, v);
      else if (kind === 'tree') broadleaf(ctx, v);
      else if (kind === 'rock') boulder(ctx, v, tropical);
      else if (['chest', 'supply', 'crate'].includes(kind)) chest(ctx, kind, open);
      else hardware(ctx, kind, open);
    });
    stamp(c, sprite, o.x, o.y, scale);
    if ((kind === 'chest' || kind === 'supply') && !open) {
      const pulse = .5 + .5 * Math.sin(time * 2.7 + v);
      oval(c, o.x, o.y + 5 * scale, (1 + pulse) * scale, (1 + pulse) * scale, '#fff0a7');
    }
    if (kind === 'portal' || kind === 'npc') {
      const bob = Math.sin(time * 3 + v) * 1.5 * scale;
      if (kind === 'portal') oval(c, o.x, o.y - 8 * scale, 8 * scale, Math.max(1, (11 + 3 * Math.sin(time * 3)) * scale), null, '#d8c6ff', 1.2);else {
        const y = o.y - 24 * scale + bob;
        shape(c, [o.x, y - 6 * scale, o.x + 6 * scale, y, o.x, y + 6 * scale, o.x - 6 * scale, y], '#efbd61', ink, 1);
        box(c, o.x - .6 * scale, y - 3 * scale, 1.2 * scale, 3.5 * scale, ink);
        box(c, o.x - .6 * scale, y + 1.6 * scale, 1.2 * scale, 1.2 * scale, ink);
      }
    }
  }
  function vehicleBody(c, kind, color) {
    if (kind === 'bike') {
      for (const x of [-13, 14]) cornerBox(c, x - 6, -3, 12, 6, 2, '#263b42', ink);
      shape(c, [-14, -5, -5, -6, 7, -4, 16, -2, 16, 2, 5, 5, -8, 5, -15, 3], color, ink, 1.8);
      oval(c, -4, 0, 6, 3, '#33464c');
      box(c, 4, -4, 5, 8, steel);
      line(c, [10, -7, 7, -4, 7, 4, 10, 7], ink, 2);
      box(c, 13, -2, 3, 4, '#f5d894');
      return;
    }
    if (kind === 'boat') {
      shape(c, [-26, -12, -12, -15, 2, -14, 18, -9, 29, -1, 21, 7, 7, 13, -12, 15, -26, 11], '#c7cebb', ink, 2);
      shape(c, [-22, -9, -10, -11, 5, -10, 21, -1, 10, 7, -8, 11, -22, 8], color, ink, 1.4);
      cornerBox(c, -15, -7, 12, 14, 2, '#344e5b', ink);
      line(c, [1, -8, 7, -5, 8, 4, 3, 7], '#91cada', 3);
      box(c, -29, -3, 7, 6, ink);
      line(c, [11, -8, 23, -1, 14, 5], '#f4dfb2', 1.5);
      return;
    }
    const truck = kind === 'truck',
      rover = kind === 'rover',
      half = truck ? 33 : rover ? 27 : 23;
    const h = truck ? 14 : rover ? 14 : 11;
    for (const x of [-half * .58, half * .57]) for (const y of [-h, h]) cornerBox(c, x - 5, y - 3, 10, 6, 1.5, '#243139', ink);
    cornerBox(c, -half, -h, half * 2, h * 2, 4, color, ink, 2);
    line(c, [-half + 6, -h + 2, half - 6, -h + 2], 'rgba(255,255,225,.46)', 1.7);
    if (truck) {
      cornerBox(c, -half + 2, -h + 2, 33, h * 2 - 4, 2, '#7c8980', ink, 1.5);
      for (let k = 0; k < 4; k++) line(c, [-half + 6 + k * 7, -h + 5, -half + 6 + k * 7, h - 5], '#a0a698', 1.6);
      shape(c, [12, -10, 20, -9, 21, 8, 13, 10], '#294b5b', ink);
      line(c, [15, -8, 18, -4], '#83bcc3', 1.5);
    } else {
      shape(c, [-12, -h + 2, 5, -h + 2, 11, -h + 4, 12, h - 4, 5, h - 2, -12, h - 2, -16, h - 5, -16, -h + 5], '#294d5a', ink, 1.4);
      cornerBox(c, -9, -h + 2, 13, h * 2 - 4, 2, rover ? '#5c7978' : color, ink, 1.1);
      line(c, [7, -h + 4, 10, -h + 7, 10, h - 6], '#89bbbf', 1.5);
      if (rover) {
        line(c, [-9, -8, 3, 8], '#acc3b6', 1.5);
        line(c, [-9, 8, 3, -8], '#acc3b6', 1.5);
      }
    }
    box(c, half - 3, -h + 3, 3, 4, '#ffe5ab');
    box(c, half - 3, h - 7, 3, 4, '#ffe5ab');
    box(c, -half, -h + 3, 2, 3, '#f68c64');
    box(c, -half, h - 6, 2, 3, '#f68c64');
  }
  function vehicle(c, v, time = 0) {
    const colors = {
      car: '#ec826f',
      truck: '#809c78',
      rover: '#cfb873',
      boat: '#4dbcc2',
      bike: '#eaa66a'
    };
    const kind = v.kind || v.type || 'car',
      co = v.color || colors[kind] || colors.car;
    withOrigin(c, v.x, v.y, v.angle || 0, () => {
      if (profile.status.atmosphere && kind === 'boat' && Math.abs(v.speed || 0) > 5) {
        const wake = time * 10 % 6;
        for (let n = 0; n < 3; n++) {
          const x = -24 - n * 7 - wake;
          line(c, [x + 5, -10 - n * 2, x, -6, x - 3, 0, x, 6, x + 5, 10 + n * 2], '#cbfff4a8', 1.4);
        }
      }
      if (profile.status.lighting && v.driver) {
        shape(c, [16, -9, 54, -19, 54, 19, 16, 9], '#fff7b929');
      }
      shadow(c, 0, 0, kind === 'bike' ? 18 : 28, kind === 'bike' ? 7 : 13);
      stamp(c, cached('vehicle/' + kind + '/' + co, 84, 48, ctx => vehicleBody(ctx, kind, co)), 0, 0);
    });
  }
  function build(c, s) {
    const kind = s.kind,
      mat = s.mat,
      edit = Number(s.edit) || 0;
    const material = {
      wood: ['#a47b52', '#d4ac75', '#694c37'],
      stone: ['#84908e', '#afbab1', '#586969'],
      metal: ['#66838b', '#a0b8b9', '#415c65']
    }[mat] || ['#a47b52', '#d4ac75', '#694c37'];
    withOrigin(c, s.x, s.y, (s.rot || 0) * Math.PI / 2, () => {
      const [base, light, dark] = material;
      function panel(x, y, w, h) {
        box(c, x + 2, y + 3, w, h, dark);
        cornerBox(c, x, y, w, h, 2, base, dark, 2);
        line(c, [x + 2, y + h - 1, x + w - 2, y + h - 1], dark, 2);
        line(c, [x + 3, y + 2, x + w - 3, y + 2], light, 1.5);
        if (mat === 'wood') {
          for (let xx = x + 9; xx < x + w - 2; xx += 10) {
            line(c, [xx, y + 3, xx + 1, y + h - 3], dark, .8);
          }
        } else if (mat === 'stone') {
          for (let yy = y + 7, n = 0; yy < y + h - 2; yy += 8, n++) {
            line(c, [x + 2, yy, x + w - 2, yy], dark, 1);
            for (let xx = x + (n % 2 ? 9 : 16); xx < x + w - 2; xx += 15) line(c, [xx, yy, xx, Math.min(yy + 7, y + h - 2)], dark, 1);
          }
        } else {
          for (const xx of [x + 4, x + w - 4]) for (const yy of [y + 4, y + h - 4]) oval(c, xx, yy, 1, 1, light);
        }
      }
      if (kind === 'wall') {
        if (edit === 1) {
          panel(-31, -4, 15, 8);
          panel(16, -4, 15, 8);
          line(c, [-16, -4, -5, -17], light, 2);
        } else if (edit === 2) {
          panel(-31, -4, 14, 8);
          panel(17, -4, 14, 8);
          box(c, -17, -1, 34, 3, '#a4d5d4');
        } else panel(-31, -4, 62, 8);
        if (s.hp < s.maxHp * .55) line(c, [-21, -5, -17, -2, -24, 0, -19, 4], ink, 1.5);
      } else {
        c.globalAlpha *= kind === 'roof' ? .87 : .9;
        panel(-30, -30, 60, 60);
        if (kind === 'ramp') {
          for (let y = -22; y < 27; y += 9) {
            line(c, [-26, y, 26, y], dark, 3);
            line(c, [-25, y - 1, 25, y - 1], light, 1.4);
          }
          line(c, [-7, 4, 0, -3, 7, 4], light, 3);
        } else if (kind === 'roof') {
          shape(c, [-29, -28, 0, -6, 28, -28], light);
          shape(c, [29, -27, 0, -6, 29, 28], dark);
          line(c, [-29, 28, 0, -6, 28, 28], dark, 1.7);
          if (edit) shape(c, [3, 5, 16, 16, 3, 24, -7, 16], 'rgba(38,50,53,.65)', dark, 1.4);
        } else {
          for (let y = -21; y < 28; y += 10) line(c, [-27, y, 27, y], dark, .95);
          if (edit) cornerBox(c, -10, -10, 20, 20, 1, '#576866', dark, 2);
        }
      }
    });
  }
  function loot(c, l, time = 0) {
    const t = time || 0;
    const rarity = typeof l.rarity === 'number' ? l.rarity : ['comune', 'non comune', 'raro', 'epico', 'leggendario', 'mitico', 'esotico'].indexOf(String(l.rarity || '').toLowerCase());
    const co = l.color || rarityColors[rarity] || rarityColors[0];
    const bob = motionReduced() ? 0 : Math.sin(t * 3 + l.x * .12) * 1.7;
    oval(c, l.x, l.y + 5, 9, 4, 'rgba(27,48,50,.22)');
    oval(c, l.x, l.y + 4, 11, 4.3, null, co, 1.35);
    const id = l.id === 'materials' ? l.mat || 'wood' : l.id || 'ammo';
    const sprite = cached('loot/' + id + '/' + co, 46, 46, ctx => {
      ctx.rotate(-.27);
      weapon(ctx, id, 0, 0, 36, co);
    });
    stamp(c, sprite, l.x, l.y - 2 + bob, .6);
  }
  function bus(c, x, y, angle, time = 0) {
    const t = time || 0;
    withOrigin(c, x, y, angle || 0, () => {
      shadow(c, -9, 19, 54, 23);
      for (const side of [-1, 1]) {
        shape(c, [-13, side * 12, -21, side * 39, -5, side * 40, 13, side * 12], '#4c747c', ink, 2.4);
        line(c, [-14, side * 33, -4, side * 33], '#d69d63', 3);
        cornerBox(c, -17, side * 36 - 5, 33, 10, 4, '#748e87', ink, 2);
        shape(c, [-16, side * 36 - 4, -34 - Math.sin(t * 25) * 5, side * 36, -16, side * 36 + 4], '#7bd0c9');
        shape(c, [-16, side * 36 - 2, -26, side * 36, -16, side * 36 + 2], '#ffdfa0');
      }
      cornerBox(c, -43, -15, 86, 30, 9, '#d6a165', ink, 3);
      cornerBox(c, -36, -12, 61, 24, 5, '#577985', ink, 2);
      for (let i = 0; i < 6; i++) for (const yy of [-10, 6]) cornerBox(c, -31 + i * 9, yy, 6, 4, 1, '#a6d4d0', ink, .7);
      cornerBox(c, -24, -4, 37, 8, 3, '#47636e', ink, 1);
      for (let i = 0; i < 3; i++) box(c, -17 + i * 9, -3, 3, 6, '#849b97');
      shape(c, [28, -11, 36, -8, 40, -4, 40, 5, 35, 9, 28, 11, 30, 4], '#345965', ink, 1.5);
      line(c, [33, -8, 38, -4, 38, 2], '#b4e1d5', 1.8);
      cornerBox(c, -46, -6, 7, 12, 2, '#485e65', ink);
      line(c, [-44, 0, -61 - Math.sin(t * 31) * 4, 0], '#a9ded5', 3);
    });
  }
  function glider(c, a, time = 0) {
    const t = time || 0,
      co = accent(a.glider || a.color || a.skin);
    withOrigin(c, a.x, a.y - 18 + Math.sin(t * 3) * 1.4, (a.angle || 0) + Math.PI / 2, () => {
      const bank = Math.sin(t * 2 + a.x * .004) * .035;
      c.rotate(bank);
      for (const x of [-22, -10, 10, 22]) line(c, [x, -12, x * .21, 14], 'rgba(31,53,60,.85)', 1.1);
      shape(c, [-31, -8, -24, -19, -13, -25, -2, -27, 12, -25, 24, -20, 31, -9, 30, -4, 16, -10, 5, -9, 0, -6, -6, -9, -17, -10, -30, -4], co, ink, 2);
      shape(c, [-28, -9, -23, -17, -15, -22, -9, -24, -15, -12], '#4c777e');
      shape(c, [10, -23, 19, -19, 27, -11, 18, -12], '#405d66');
      line(c, [-18, -20, -8, -24, 0, -25, 11, -23], a.outfit?.glider?.colors[1] || '#f8d69e', 1.5);
      oval(c, 0, 14, 4, 3, '#405765', ink);
    });
  }
  // Front-facing illustrated locker portrait. Size is the character's height.
  function avatar(c, x, y, size, skin, time = 0, bag, pick, gliderId) {
    const t = time || 0,
      co = accent(skin),
      g = accent(gliderId, '#628b8b'),
      b = accent(bag, '#607977'),
      p = accent(pick, '#d1ba8b');
    withOrigin(c, x, y, 0, () => {
      const sc = size / 194;
      c.scale(sc, sc);
      const breath = Math.sin(t * 2.3) * 1.05,
        flutter = Math.sin(t * 3) * 2;
      oval(c, 0, 95, 34, 4, 'rgba(8,21,28,.26)');
      // Reinforced boots and asymmetric knee guards.
      shape(c, [-22, 29, -4, 29, -6, 58, -11, 82, -11, 89, -28, 90, -26, 76, -26, 56], '#2d4551', ink, 2);
      shape(c, [-2, 30, 17, 29, 20, 55, 18, 79, 22, 88, 7, 91, 3, 79, 3, 58], '#334e56', ink, 2);
      shape(c, [-26, 54, -13, 51, -8, 57, -12, 66, -25, 67], '#657c7a', ink, 1.8);
      shape(c, [2, 56, 12, 51, 21, 56, 18, 64, 5, 67], '#7c9289', ink, 1.8);
      shape(c, [-26, 74, -12, 74, -11, 87, -13, 92, -34, 94, -36, 91, -33, 87, -28, 83], '#253b46', ink, 2);
      shape(c, [3, 77, 18, 74, 20, 84, 26, 88, 28, 92, 25, 94, 5, 93, 3, 88], '#263d46', ink, 2);
      line(c, [-32, 90, -19, 88, -13, 88], '#78938b', 1.5);
      line(c, [8, 90, 17, 89, 24, 91], '#748b84', 1.5);
      c.translate(0, breath);
      // Folded glider, rucksack and tool sit behind the torso.
      shape(c, [9, -42, 17, -47, 28, -43, 32, -31, 30, -11, 23, -9], b, ink, 2);
      shape(c, [20, -49, 27, -71, 32, -72, 29, -49, 25, -36], g, ink, 2);
      line(c, [-24, 25, 26, -67], ink, 6);
      line(c, [-24, 25, 26, -67], '#ad805b', 3);
      shape(c, [18, -69, 28, -73, 36, -70, 43, -63, 31, -65, 26, -63, 20, -65], p, ink, 1.5);
      // Wind pulls a long notched scarf away from the character.
      shape(c, [9, -48, 23, -50, 35, -48 + flutter, 48, -53 + flutter, 57, -51 + flutter, 49, -44 + flutter, 53, -43 + flutter, 38, -40 + flutter, 24, -42, 10, -38], co, ink, 1.5);
      line(c, [18, -45, 29, -46, 38, -44 + flutter, 48, -48 + flutter], 'rgba(255,232,181,.65)', 1.35);
      shape(c, [-23, -33, -9, -42, 10, -41, 24, -32, 23, -9, 17, 14, 19, 34, 4, 39, -1, 30, -8, 38, -26, 31, -21, 12, -26, -8], '#365461', ink, 2.5);
      shape(c, [-21, -30, -7, -39, 8, -38, 17, -31, 10, -19, -2, -15, -17, -18], '#637e82', ink, 1.6);
      shape(c, [-18, -29, -7, -36, 7, -34, 2, -27, -10, -24], '#93a59d');
      shape(c, [10, -19, 19, -27, 20, -8, 12, 4, 1, 7, 0, -7], '#45646d', ink, 1.4);
      line(c, [-15, -14, -5, -10, -5, -3, 6, -5], '#759093', 1.7);
      line(c, [16, -32, -14, 9], ink, 6);
      line(c, [16, -32, -14, 9], '#a18766', 3.5);
      cornerBox(c, -23, 8, 43, 9, 2, '#5d635a', ink, 1.7);
      cornerBox(c, -5, 8, 10, 8, 1, '#c4ba96', ink, 1.3);
      for (const xx of [-21, 7, 14]) cornerBox(c, xx, 7, 7, 11, 1, '#838775', ink, 1.2);
      // Arms and sleeves; lit shoulder faces the left.
      shape(c, [-22, -33, -32, -27, -35, -16, -32, -6, -35, 7, -31, 17, -24, 16, -22, 5, -20, -5, -18, -15], '#456772', ink, 2);
      shape(c, [-33, -26, -25, -34, -19, -31, -18, -23, -26, -18, -35, -20], co, ink, 1.7);
      line(c, [-32, -25, -26, -30, -22, -30], 'rgba(255,232,188,.7)', 1.5);
      shape(c, [-34, -4, -25, -2, -25, 8, -31, 13, -36, 9], '#657c7f', ink, 1.3);
      shape(c, [-34, 10, -26, 9, -24, 14, -26, 20, -32, 22, -35, 17], '#314a50', ink, 1.6);
      shape(c, [18, -32, 27, -29, 32, -18, 30, -7, 36, 5, 33, 13, 27, 13, 22, 4, 20, -5, 17, -12], '#405e68', ink, 2);
      shape(c, [18, -31, 24, -34, 30, -29, 33, -21, 24, -18, 17, -23], '#6c8281', ink, 1.6);
      shape(c, [27, -7, 32, -9, 36, 3, 32, 8, 27, 6], co, ink, 1.3);
      shape(c, [30, 7, 36, 3, 38, 8, 37, 15, 32, 19, 27, 15], '#2b4650', ink, 1.6);
      // Folded scarf and an amber visor under a faceted helmet.
      shape(c, [-18, -47, -10, -54, 8, -55, 19, -48, 16, -40, 4, -35, -9, -37, -20, -42], co, ink, 1.9);
      shape(c, [-15, -44, -6, -47, 6, -46, 14, -49, 11, -43, -1, -39], 'rgba(58,54,48,.26)');
      const nod = Math.sin(t * 1.8) * .026;
      withOrigin(c, -1, -66, nod, () => {
        shape(c, [-19, -10, -15, -21, -5, -28, 8, -26, 17, -19, 20, -6, 17, 7, 10, 16, -1, 19, -13, 14, -20, 3], '#395861', ink, 2.5);
        shape(c, [-17, -12, -12, -20, -4, -25, 6, -24, 12, -18, 1, -18, -8, -12], '#869f9f');
        shape(c, [-17, -10, -7, -15, 6, -16, 15, -12, 17, -8, 7, -10, -5, -8, -17, -4], '#68868b');
        shape(c, [-21, -3, -14, -9, -1, -11, 11, -13, 18, -9, 19, -3, 15, 2, 0, 5, -11, 6, -19, 2], '#142a37', ink, 1.65);
        shape(c, [-16, -2, -8, -4, 1, -5, 14, -7, 16, -5, 11, -2, 1, 0, -11, 2], '#f0b565');
        line(c, [-14, -1, -4, -3, 3, -4], '#ffe7a4', 1.35);
        shape(c, [-14, 5, -5, 7, 2, 5, 2, 14, -2, 16, -12, 12], '#49656e');
        shape(c, [5, 6, 16, 1, 14, 8, 7, 14, 4, 14], '#617c80');
        line(c, [-8, 8, -6, 12, -1, 13], '#819a96', 1.2);
      });
    });
  }
  return {
    actor,
    prop,
    grass,
    vehicle,
    build,
    loot,
    bus,
    glider,
    weapon,
    avatar
  };
})();
