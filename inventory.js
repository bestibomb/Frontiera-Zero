class Inventory {
  constructor(bot = false) {
    this.slots = [this.make('pistol'), null, null, null, null];
    this.slot = 0;
    this.ammo = {
      light: 64,
      medium: 65,
      shell: 15,
      heavy: 12,
      blast: 4
    };
    if (bot) {
      this.slots[1] = this.make(pick(['rifle', 'smg', 'shotgun', 'sniper']));
      this.slots[2] = this.make('bandage');
      this.slots[3] = this.make('mini');
    }
  }
  make(id, rarity, n = 1) {
    return {
      id,
      rarity: rarity ?? WEAPONS[id]?.rarity ?? CONSUM[id]?.[3] ?? 0,
      rounds: WEAPONS[id]?.mag || 0,
      n
    };
  }
  get held() {
    return this.slot === -1 ? {
      id: 'pickaxe',
      rarity: 0
    } : this.slots[this.slot];
  }
  take(item, replace = false) {
    if (CONSUM[item.id]) {
      const stack = this.slots.find(s => s?.id === item.id);
      if (stack && stack.n + item.n <= 8) {
        stack.n += item.n;
        return {
          ok: true
        };
      }
    }
    let i = this.slots.indexOf(null);
    if (i < 0) {
      if (!replace || this.slot < 0) return {
        ok: false
      };
      i = this.slot;
    }
    const old = this.slots[i];
    this.slots[i] = {
      id: item.id,
      rarity: item.rarity,
      rounds: item.rounds ?? WEAPONS[item.id]?.mag ?? 0,
      n: item.n || 1
    };
    return {
      ok: true,
      old
    };
  }
}

function openInventory() {
  if (!game) return;
  const a = game.player;
  let html = '<div class="grid3">' + a.inv.slots.map((v, i) => '<button class="tile ' + (invSlot === i ? 'on' : '') + '" data-inventory="' + i + '"><small>Slot ' + (i + 1) + '</small><b style="color:' + RC[v?.rarity || 0] + '">' + (v ? itemName(v.id) : 'Vuoto') + '</b><small>' + (v ? RAR[v.rarity] + (CONSUM[v.id] ? ' · ×' + v.n : '') : '—') + '</small></button>').join('') + '</div><div class="row opts">' + button('equip', 'Equipaggia', 'act hot') + button('drop', 'Abbandona oggetto') + button('swap', 'Scambia con slot attivo') + button('pickaxe', 'Equipaggia piccone') + '</div><h3 class="titleline">Munizioni</h3><div class="row">' + Object.entries(a.inv.ammo).map(([k, v]) => '<span class="pill">' + AMMO[k] + ' ' + v + '</span>').join('') + '</div>';
  if (game.mode === 'creative') html += '<h3 class="titleline">Editor isola</h3>' + tabs({
    build: 'Costruzioni',
    tree: 'Albero',
    rock: 'Roccia',
    chest: 'Forziere',
    erase: 'Rimuovi'
  }, game.creativeTool, 'editor') + '<p class="soft">Scegli uno strumento, poi indica un punto vicino e premi Fuoco. Le modifiche vengono salvate sull’isola creativa.</p>';
  dialog('inventory', 'Zaino', html, 'EQUIPAGGIAMENTO');
}
