class Inventory {
  constructor(bot = false) {
    this.slots = [this.make('pistol'), null, null, null, null];
    this.slot = 0;
    this.ammo = { light: 64, medium: 65, shell: 15, heavy: 12, blast: 4 };
    if (bot) {
      this.slots[1] = this.make(pick(['rifle', 'smg', 'shotgun', 'sniper']));
      this.slots[2] = this.make('bandage');
      this.slots[3] = this.make('mini');
    }
  }
  make(id, rarity, n = 1) {
    return { id, rarity: rarity ?? WEAPONS[id]?.rarity ?? CONSUM[id]?.[3] ?? 0, rounds: WEAPONS[id]?.mag || 0, n };
  }
  get held() {
    return this.slot === -1 ? { id: 'pickaxe', rarity: 0 } : this.slots[this.slot];
  }
  take(item, replace = false) {
    if (CONSUM[item.id]) {
      const stack = this.slots.find(s => s?.id === item.id && s.rarity === item.rarity && s.n + item.n <= 8);
      if (stack) {
        stack.n += item.n;
        return { ok: true };
      }
    }
    let i = this.slots.indexOf(null);
    if (i < 0) {
      if (!replace || this.slot < 0) return { ok: false };
      i = this.slot;
    }
    const old = this.slots[i];
    const { x, y, r, used, expires, color, ...properties } = item;
    this.slots[i] = { ...properties, rarity: item.rarity ?? 0, rounds: item.rounds ?? WEAPONS[item.id]?.mag ?? 0, n: item.n ?? 1 };
    return { ok: true, old, item: this.slots[i] };
  }
  move(from, to, amount) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= 5 || to < 0 || to >= 5 || from === to) return false;
    const source = this.slots[from], target = this.slots[to];
    if (!source) return false;
    const count = amount ?? source.n;
    if (!Number.isInteger(count) || count < 1 || count > source.n || count !== source.n && !CONSUM[source.id]) return false;
    if (target && CONSUM[source.id] && source.id === target.id && source.rarity === target.rarity) {
      const moved = Math.min(count, 8 - target.n);
      if (!moved) return false;
      target.n += moved;
      source.n -= moved;
      if (!source.n) this.slots[from] = null;
      return true;
    }
    if (count < source.n) {
      if (target) return false;
      source.n -= count;
      this.slots[to] = { ...source, n: count };
      return true;
    }
    this.slots[from] = target;
    this.slots[to] = source;
    if (this.slot === from) this.slot = to;
    else if (this.slot === to) this.slot = from;
    return true;
  }
}

let inventoryDrag = null;
function cancelInventoryDrag() {
  if (!inventoryDrag) return false;
  inventoryDrag.ghost.remove();
  inventoryDrag.source.classList.remove('dragging');
  document.querySelectorAll('.inventory-slot.over').forEach(el => el.classList.remove('over'));
  inventoryDrag = null;
  return true;
}
function openInventory() {
  if (!game) return;
  cancelInventoryDrag();
  const a = game.player;
  const selected = a.inv.slots[invSlot];
  const weapon = WEAPONS[selected?.id];
  const details = selected ? (weapon ? 'Danno ' + weapon.dmg + ' · Caricatore ' + selected.rounds + ' / ' + weapon.mag + ' · Gittata ' + weapon.range : 'Quantità ' + selected.n + ' / 8 · Uso ' + CONSUM[selected.id][2] + ' s') : 'Seleziona un oggetto per vedere le statistiche.';
  let html = '<div class="inventory-layout"><div class="inventory-main"><div class="inventory-slots">' + a.inv.slots.map((v, i) => '<button type="button" class="inventory-slot ' + (a.inv.slot === i ? 'equipped ' : '') + (invSlot === i ? 'selected' : '') + '" data-inv-slot="' + i + '" style="--rar:' + RC[v?.rarity || 0] + '" aria-label="Slot ' + (i + 1) + ', ' + (v ? itemName(v.id) : 'vuoto') + '"><span>' + (i + 1) + '</span><canvas width="130" height="75"></canvas><b>' + (v ? itemName(v.id) : 'Vuoto') + '</b><small>' + (v ? RAR[v.rarity] + (CONSUM[v.id] ? ' · ×' + v.n : '') : '—') + '</small></button>').join('') + '</div><p class="inventory-help">Trascina per spostare o scambiare. Trascina fuori dal pannello per abbandonare.</p><div class="inventory-details"><b>' + (selected ? itemName(selected.id) : 'Slot vuoto') + '</b><p>' + details + '</p></div><div class="row opts"><button class="act hot" data-inv-command="equip">Equipaggia</button><button class="act" data-inv-command="split" ' + (!selected || !CONSUM[selected.id] || selected.n < 2 ? 'disabled' : '') + '>Dividi stack</button><button class="act" data-inv-command="drop" ' + (!selected ? 'disabled' : '') + '>Abbandona</button><button class="act" data-inv-command="pickaxe">Piccone</button></div><label class="inventory-quantity">Quantità <input id="inventory-quantity" type="number" min="1" value="1" inputmode="numeric"></label></div><aside class="inventory-resources"><h3>Munizioni</h3>' + Object.entries(a.inv.ammo).map(([k, v]) => '<div><span>' + AMMO[k] + ' · ' + v + '</span><button class="act" data-inv-ammo="' + k + '" ' + (v ? '' : 'disabled') + '>Abbandona</button></div>').join('') + '<h3>Materiali</h3>' + Object.entries(a.mats).map(([k, v]) => '<div><span>' + MATNAME[k] + ' · ' + v + '</span><button class="act" data-inv-mat="' + k + '" ' + (v ? '' : 'disabled') + '>Abbandona</button></div>').join('') + '</aside></div>';
  if (game.mode === 'creative') html += '<h3 class="titleline">Editor isola</h3>' + tabs({ build: 'Costruzioni', tree: 'Albero', rock: 'Roccia', chest: 'Forziere', erase: 'Rimuovi' }, game.creativeTool, 'editor');
  dialog('inventory', 'Zaino', html, 'EQUIPAGGIAMENTO', true);
  document.querySelectorAll('.inventory-slot canvas').forEach((el, i) => {
    const v = a.inv.slots[i];
    if (v) Art.weapon(el.getContext('2d'), v.id, 65, 38, 80, RC[v.rarity]);
  });
  const body = $('dbody');
  body.onpointerdown = inventoryPointerDown;
  body.onclick = inventoryClick;
}
function inventoryClick(e) {
  if (dialogView !== 'inventory') return;
  const slot = e.target.closest('[data-inv-slot]');
  if (slot) {
    invSlot = Number(slot.dataset.invSlot);
    openInventory();
    return;
  }
  const command = e.target.closest('[data-inv-command]')?.dataset.invCommand;
  const a = game.player, item = a.inv.slots[invSlot];
  const amount = Math.floor(Number($('inventory-quantity').value));
  if (command === 'equip') { a.select(invSlot); game.building = false; }
  if (command === 'pickaxe') { a.select(-1); game.building = false; }
  if (command === 'split') {
    const target = a.inv.slots.indexOf(null);
    if (target < 0 || !a.inv.move(invSlot, target, amount)) return toast('Scegli una quantità valida e uno slot libero');
  }
  if (command === 'drop' && item) {
    const count = CONSUM[item.id] ? amount : 1;
    if (!Number.isInteger(count) || count < 1 || count > item.n) return toast('Quantità non valida');
    game.drop(a.x + Math.cos(a.angle) * 33, a.y + Math.sin(a.angle) * 33, { ...item, n: count, ammoCollected: true }, a.layer);
    item.n -= count;
    if (!item.n) a.inv.slots[invSlot] = null;
    a.task = null;
  }
  const ammo = e.target.closest('[data-inv-ammo]')?.dataset.invAmmo;
  const mat = e.target.closest('[data-inv-mat]')?.dataset.invMat;
  if (ammo || mat) {
    const store = ammo ? a.inv.ammo : a.mats, key = ammo || mat;
    if (!Number.isInteger(amount) || amount < 1 || amount > store[key]) return toast('Quantità non valida');
    game.drop(a.x + Math.cos(a.angle) * 33, a.y + Math.sin(a.angle) * 33, ammo ? { id: 'ammo', ammo: key, n: amount } : { id: 'materials', mat: key, n: amount }, a.layer);
    store[key] -= amount;
  }
  if (command || ammo || mat) { lastHud = ''; updateHud(game); openInventory(); }
}
function inventoryPointerDown(e) {
  const source = e.target.closest('[data-inv-slot]');
  if (!source || e.button !== 0 || inventoryDrag) return;
  const from = Number(source.dataset.invSlot), item = game.player.inv.slots[from];
  if (!item) return;
  e.preventDefault();
  const ghost = source.cloneNode(true);
  ghost.className = 'inventory-slot inventory-ghost';
  ghost.style.width = source.offsetWidth + 'px';
  ghost.style.height = source.offsetHeight + 'px';
  document.body.appendChild(ghost);
  const canvas = ghost.querySelector('canvas');
  Art.weapon(canvas.getContext('2d'), item.id, 65, 38, 80, RC[item.rarity]);
  inventoryDrag = { pointerId: e.pointerId, from, source, ghost, startX: e.clientX, startY: e.clientY, moved: false };
  source.classList.add('dragging');
  source.setPointerCapture(e.pointerId);
  moveInventoryPointer(e);
}
function moveInventoryPointer(e) {
  const drag = inventoryDrag;
  if (!drag || drag.pointerId !== e.pointerId) return;
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top = e.clientY + 'px';
  if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) drag.moved = true;
  document.querySelectorAll('.inventory-slot.over').forEach(el => el.classList.remove('over'));
  document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-inv-slot]')?.classList.add('over');
}
function endInventoryPointer(e) {
  const drag = inventoryDrag;
  if (!drag || drag.pointerId !== e.pointerId) return;
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-inv-slot]');
  const outside = !document.elementFromPoint(e.clientX, e.clientY)?.closest('#dialog');
  const from = drag.from, moved = drag.moved;
  cancelInventoryDrag();
  if (e.type === 'pointercancel') return;
  if (moved && target) {
    game.player.inv.move(from, Number(target.dataset.invSlot));
    invSlot = Number(target.dataset.invSlot);
  } else if (moved && outside) game.discard(game.player, from);
  else invSlot = from;
  lastHud = '';
  updateHud(game);
  openInventory();
}
document.addEventListener('pointermove', moveInventoryPointer);
document.addEventListener('pointerup', endInventoryPointer);
document.addEventListener('pointercancel', endInventoryPointer);
window.addEventListener('keydown', e => {
  if (e.code === 'Escape' && inventoryDrag) {
    e.preventDefault();
    e.stopImmediatePropagation();
    cancelInventoryDrag();
  }
}, true);
