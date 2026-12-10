// Surface materials and silhouettes, drawn around the existing collision footprints.
const NEO_ROOFS = {
  town: ['#db7975', '#ffb08d', '#a94b65', '#ffd6aa'],
  port: ['#3b9faa', '#81dde0', '#256478', '#ffa953'],
  works: ['#636e8d', '#a6b0bd', '#3c4964', '#ffcb63'],
  wood: ['#a36b4d', '#e3ac6f', '#694839', '#d2e47e'],
  field: ['#567f8c', '#9ebac2', '#345561', '#68edda'],
  neon: ['#514280', '#a17dc1', '#32294f', '#f991fc'],
  polar: ['#96bacd', '#eafcff', '#648398', '#75f9e5'],
  volcanic: ['#75545b', '#d09278', '#482f41', '#ffa072'],
  zenith: ['#a9b5c7', '#eefbff', '#586883', '#87e6ff']
};
const NEO_TOWN_ROOFS = [
  NEO_ROOFS.town,
  ['#299eab', '#84dfd4', '#326783', '#bafbd5'],
  ['#cf914e', '#f9c977', '#92614d', '#fff0bd']
];

function neoRoofPalette(b) {
  if (b.style !== 'town') return NEO_ROOFS[b.style] || NEO_ROOFS.field;
  return NEO_TOWN_ROOFS[Math.floor(neoNoise(Math.floor(b.x), Math.floor(b.y)) * NEO_TOWN_ROOFS.length)];
}

function drawNeoRoof(island, c, b) {
  const {x, y, w, h} = b;
  const [base, light, dark, accent] = b.palette || neoRoofPalette(b);
  const house = b.style === 'town' || b.style === 'wood';
  const bevel = 5, depth = house ? 12 : 15;
  c.fillStyle = '#243344';
  c.fillRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = dark;
  c.fillRect(x + 1, y + depth, w - 2, h - depth);
  for (let xx = x + 12; xx <= x + w - 18; xx += 25) {
    c.fillStyle = '#243e50';
    c.fillRect(xx, y + h - depth + 2, 14, depth - 4);
    c.fillStyle = b.door === 'S' && Math.abs(xx + 7 - x - w / 2) < 28 ? '#435569' : accent;
    c.fillRect(xx + 2, y + h - depth + 4, 10, 3);
  }
  const bottom = y + h - depth;
  const roof = [[x, y + bevel], [x + bevel, y], [x + w - bevel, y], [x + w, y + bevel],
    [x + w, bottom - bevel], [x + w - bevel, bottom], [x + bevel, bottom], [x, bottom - bevel]];
  island.fill(c, roof, base);
  island.fill(c, [[x + w - 9, y + 3], [x + w, y + bevel], [x + w, bottom - bevel],
    [x + w - bevel, bottom], [x + w - 9, bottom - 4]], dark);
  island.stroke(c, [[x + 5, y + 3], [x + w - 7, y + 3]], 3.5, light);
  if (house) {
    const crest = y + (h - depth) * .44;
    island.fill(c, [[x + 5, y + 4], [x + w - 8, y + 4], [x + w - 19, crest],
      [x + 17, crest]], light);
    island.stroke(c, [[x + 17, crest], [x + w - 18, crest]], 3, dark);
    c.fillStyle = '#382c5140';
    for (let yy = y + 9; yy < bottom - 2; yy += 9) {
      c.fillRect(x + 4, yy, w - 11, 1);
      const offset = Math.floor((yy - y) / 9) % 2 * 8;
      for (let xx = x + 10 + offset; xx < x + w - 10; xx += 16) c.fillRect(xx, yy - 3, 1, 4);
    }
    const chimney = x + w * .72;
    c.fillStyle = dark;
    c.fillRect(chimney, y + h * .22, 12, 16);
    c.fillStyle = accent;
    c.fillRect(chimney - 2, y + h * .22, 15, 5);
  } else {
    c.fillStyle = '#152c4138';
    for (let xx = x + 13; xx < x + w - 9; xx += 12) c.fillRect(xx, y + 7, 2, bottom - y - 13);
    const sx = x + w * .45, sy = y + h * .23, sw = Math.min(w * .35, 57);
    c.fillStyle = '#263d53';
    c.fillRect(sx + 3, sy + 3, sw, 21);
    c.fillStyle = light;
    c.fillRect(sx, sy, sw, 19);
    c.fillStyle = '#215970';
    c.fillRect(sx + 3, sy + 3, sw - 6, 12);
    c.fillStyle = accent;
    for (let xx = sx + 8; xx < sx + sw - 4; xx += 9) c.fillRect(xx, sy + 4, 1, 10);
    c.fillStyle = dark;
    c.fillRect(x + 13, bottom - 25, 22, 16);
    c.fillStyle = light;
    for (let k = 0; k < 3; k++) c.fillRect(x + 16, bottom - 22 + k * 4, 16, 1.5);
    c.fillStyle = accent;
    c.fillRect(x + 8, bottom - 3, w - 18, b.style === 'neon' ? 3 : 1.5);
  }
}

function drawNeoInterior(c, b) {
  const {x, y, w, h} = b;
  const house = b.style === 'town' || b.style === 'wood';
  const [, light, dark, accent] = neoRoofPalette(b);
  c.fillStyle = house ? '#bd9575' : '#697c88';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#27374433';
  const tile = house ? 9 : 22;
  for (let yy = y + tile; yy < y + h; yy += tile) c.fillRect(x, yy, w, 1);
  for (let xx = x + tile; xx < x + w; xx += house ? 34 : tile) c.fillRect(xx, y, 1, h);
  c.fillStyle = dark;
  c.fillRect(x + w * .28, y + h * .35, w * .44, h * .32);
  c.strokeStyle = house ? light : accent;
  c.lineWidth = 1.2;
  c.strokeRect(x + w * .28 + 3, y + h * .35 + 3, w * .44 - 6, h * .32 - 6);
  for (const p of b.parts) {
    c.fillStyle = '#233443';
    c.fillRect(p.x, p.y, p.w, p.h);
    c.fillStyle = light;
    c.fillRect(p.x + 1, p.y + 1, Math.max(1, p.w - 2), Math.min(3, p.h - 1));
  }
}

function drawNeoLandmark(c, o, t, effects) {
  const {accent, icon, r, name} = o;
  const ellipse = (x, y, w, h, color) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const poly = (points, color, outline = '#243847') => {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = outline;
    c.lineWidth = 2;
    c.stroke();
  };
  const platform = (w, h, color = '#5c7887') => {
    poly([-w, -h + 8, w, -h + 8, w, h + 5, w - 9, h + 14, -w + 9, h + 14, -w, h + 5], '#293f54');
    poly([-w, -h + 8, -w + 9, -h, w - 9, -h, w, -h + 8, w, h - 9, w - 9, h, -w + 9, h, -w, h - 9], color);
    line(c, -w + 14, -h + 5, w - 14, -h + 5, '#d6f1e286', 2);
  };
  if (effects.shadows) ellipse(13, 17, r, r * .52, '#102f4056');
  if (icon === 'deck') {
    platform(r, 18, '#b69a78');
    for (let x = -r + 9; x < r - 6; x += 8) rect(x, -15, 2, 30, '#816953');
    for (const x of [-r + 7, r - 10]) for (const y of [-17, 15]) rect(x, y, 4, 6, '#ded5a8');
  } else if (icon === 'grove') {
    ellipse(0, 0, 68, 34, '#548b63');
    for (const [x, y, h] of [[-45, 0, 18], [-26, -21, 28], [0, -30, 40], [27, -20, 32], [46, -3, 21]]) {
      rect(x - 9, y - h + 5, 18, h, '#6d7f63');
      poly([x - 10, y - h, x + 7, y - h - 3, x + 11, y - h + 4, x - 7, y - h + 7], '#b6c288', '#628052');
      rect(x - 6, y - h + 9, 3, 8, '#b6dd7b');
    }
    ellipse(0, 2, 22, 12, '#7aba74');
    ellipse(0, 1, 15, 7, '#c0dc8b');
  } else if (icon === 'cryo') {
    platform(62, 33, '#667e96');
    rect(-48, -22, 96, 36, '#344c64');
    for (let i = -41; i < 40; i += 20) {
      rect(i, -17, 13, 20, '#378a9f');
      rect(i + 2, -15, 9, 5, '#93e9e9');
      rect(i + 3, -6, 2, 8, '#b8fff0');
    }
    rect(-25, 12, 50, 11, '#1b354d');
    for (let x = -22; x < 22; x += 7) rect(x, 17, 4, 3, accent);
  } else if (icon === 'market') {
    platform(60, 33, '#b5a588');
    for (const [x, color] of [[-44, '#ea887f'], [-2, '#4bbbb7'], [38, '#ebbb73']]) {
      rect(x - 13, -17, 26, 34, '#6b5c62');
      poly([x - 17, -14, x - 13, -23, x + 12, -23, x + 18, -14, x + 14, 2, x - 15, 2], color);
      rect(x - 5, -21, 4, 21, '#fff0cab8');
      rect(x + 5, -21, 4, 21, '#fff0cab8');
      rect(x - 8, 8, 16, 5, '#f4d0a6');
    }
  } else if (icon === 'mine') {
    platform(66, 32, '#967058');
    poly([-56, 20, -40, -26, -12, -40, 13, -28, 29, 20], '#b37e62');
    poly([-36, 20, -29, -11, -7, -21, 12, -11, 20, 20], '#3c3a47');
    for (const x of [-24, -4]) line(c, x, 12, x + 5, 33, '#eacc9c', 2);
    for (let y = 16; y < 32; y += 6) line(c, -25, y, 3, y, '#8e7059', 2);
    poly([24, 19, 40, -13, 62, -17, 65, 16], '#80564e');
    line(c, 42, -7, 61, -13, accent, 3);
  } else if (icon === 'crane') {
    platform(64, 34, '#7b8f91');
    for (const [x, y, color] of [[-51, -22, '#e6855f'], [-51, 2, '#53bec8'], [12, 6, '#e8a94e']]) {
      rect(x, y + 4, 34, 17, '#3f5360');
      rect(x, y, 34, 15, color);
      for (let j = 4; j < 32; j += 5) rect(x + j, y + 2, 2, 11, '#1b41524a');
    }
    const beam = '#ffcb5c';
    line(c, -1, 21, -1, -48, '#364a5c', 11);
    line(c, -1, -48, 57, -48, '#364a5c', 11);
    line(c, -2, 18, -2, -48, beam, 6);
    line(c, -2, -48, 57, -48, beam, 6);
    const hook = 12 + Math.sin(t * .8) * 5;
    line(c, 53, -46, 53, -hook, '#2b3a4b', 2);
    line(c, 53, -hook, 61, -hook + 3, beam, 3);
  } else if (icon === 'robot') {
    platform(62, 37, '#627886');
    for (let x = -49; x < 49; x += 8) rect(x, 24, 4, 3, accent);
    ellipse(-20, 11, 23, 15, '#364965');
    ellipse(-20, 8, 18, 12, '#7f9da7');
    line(c, -20, 8, -10, -33, '#283d53', 17);
    line(c, -20, 8, -10, -33, '#ffb36b', 10);
    const tip = 12 + Math.sin(t * 1.8) * 8;
    line(c, -10, -33, 40, -tip, '#283d53', 17);
    line(c, -10, -33, 40, -tip, '#ffc979', 10);
    ellipse(-10, -33, 6, 6, '#57677c');
    rect(35, -tip, 13, 17, '#24384c');
    rect(37, -tip + 15, 9, 3, accent);
  } else if (icon === 'core' && name === 'CRATERE ZERO') {
    platform(55, 36, '#473944');
    ellipse(0, 0, 40, 27, '#642f44');
    ellipse(0, -4, 34, 21, '#ff7b55');
    ellipse(1, -4, 24, 13, '#ffbe64');
    ellipse(-2, -5, 12, 5, '#ffe192');
    for (const x of [-51, 45]) rect(x, -19, 6, 35, '#a98d7e');
  } else if (icon === 'core') {
    platform(54, 31, '#625a88');
    ellipse(0, -4, 41, 22, '#342850');
    ellipse(0, -5, 34, 17, '#855fe0');
    poly([-23, 5, -16, -24, 2, -48, 19, -31, 26, 3, 0, 18], '#975fe7');
    poly([-23, 5, 2, -48, 4, -11, 0, 18], '#c6a9ff', '#7250bb');
    poly([4, -11, 19, -31, 26, 3, 0, 18], '#7544ba', '#7250bb');
    line(c, -14, -13, 2, -38, '#fff1ff', 2);
  } else if (icon === 'rocket') {
    platform(75, 43, '#6b8396');
    for (const x of [-58, 46]) {
      rect(x, -37, 10, 70, '#354b64');
      rect(x + 2, -36, 3, 66, accent);
    }
    ellipse(0, 17, 34, 19, '#40526c');
    poly([-27, 24, -14, -39, 0, -80, 14, -40, 27, 24, 10, 20, 0, 31, -10, 20], '#edf4f8');
    poly([0, -80, 14, -40, 27, 24, 10, 20, 0, 31, 8, -35], '#a1bccd');
    poly([-27, 24, -19, -10, -10, 20], '#ff8d65');
    poly([10, 20, 19, -12, 27, 24], '#d75d76');
    ellipse(0, -28, 6, 10, '#306785');
    ellipse(-2, -31, 2, 4, '#a3f6fe');
  } else if (icon === 'beacon') {
    if (effects.lighting) {
      c.save();
      c.rotate(t * .62);
      const beam = c.createLinearGradient(0, 0, 362, 0);
      beam.addColorStop(0, '#fff1a35c');
      beam.addColorStop(1, '#fff1a300');
      poly([0, 0, 362, -36, 362, 36], beam, '#ffffff00');
      c.restore();
    }
    platform(44, 27, '#a79676');
    poly([-21, 20, -15, -45, 15, -45, 22, 20], '#f0d7b4');
    poly([-19, 7, -18, -6, 19, -6, 20, 7], '#cf5e68');
    poly([-16, -19, -15, -32, 16, -32, 17, -19], '#cf5e68');
    poly([-19, -43, 0, -61, 19, -43], '#593f58');
    rect(-11, -42, 22, 11, '#569ea3');
    rect(-8, -41, 16, 6, '#fff99c');
    rect(-5, 11, 10, 9, '#654b57');
  } else if (icon === 'ship') {
    poly([-r, 0, -r + 43, -52, r - 26, -52, r, -19, r, 48, -r + 48, 48], '#1d526c');
    poly([-r + 8, -7, -r + 49, -49, r - 29, -49, r - 8, -20, r - 8, 37, -r + 50, 37], '#819da5');
    for (let i = -78; i <= 76; i += 52) {
      rect(i + 3, -27, 43, 36, '#374c63');
      rect(i, -32, 43, 36, i % 3 ? '#d38b65' : '#419faa');
      for (let j = 4; j < 39; j += 6) rect(i + j, -27, 2, 26, '#26384955');
    }
    line(c, -r + 45, 33, r - 12, 33, '#e1d6b3', 2);
  } else {
    platform(55, 29, icon === 'neon' ? '#42466a' : '#68869a');
    if (icon === 'neon') {
      rect(-41, -21, 82, 42, '#303151');
      rect(-38, -19, 4, 36, '#6bffff');
      rect(33, -19, 4, 36, '#fc84f0');
      const float = Math.sin(t * 2.8) * 5;
      poly([0, -46 + float, 25, -28 + float, 0, -8 + float, -25, -28 + float], '#9867efb5', '#efa7ff');
      line(c, -20, -22 + float, 20, -22 + float, '#71fff2', 2);
    } else {
      ellipse(0, -3, 34, 19, '#3d617b');
      rect(-5, -30, 10, 28, '#aec4cc');
      c.save();
      c.translate(0, -30);
      c.rotate(t * .42);
      ellipse(0, 0, 31, 13, '#d6edf0');
      ellipse(-2, -1, 22, 8, '#78bed0');
      line(c, -25, 0, 24, 0, accent, 2);
      c.restore();
    }
  }
}
