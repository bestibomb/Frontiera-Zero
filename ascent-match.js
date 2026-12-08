/* Telemetria dell’avatar. Un singolo colpo di pompa o esplosione conta un solo centro. */
class AscentJournal {
  constructor(game) {
    this.id = 'match-' + Date.now().toString(36) + '-' +
      [...crypto.getRandomValues(new Uint32Array(2))].map(n => n.toString(36)).join('-');
    this.difficulty = game.mode === 'arena' ? 'Esperto' : profile.status.diff;
    this.stats = {};
    this.weapons = {};
    this.locations = new Set();
    this.secrets = new Set();
    this.streak = 0;
    this.bestStreak = 0;
    this.nextLocation = 0;
    this.deathAt = null;
  }
  count(key, n = 1) {
    this.stats[key] = (this.stats[key] || 0) + n;
  }
  weapon(key) {
    return this.weapons[key] ||= {shots: 0, hits: 0, damage: 0, kills: 0, use: 0, near: 0, far: 0, streak: 0, killStreak: 0};
  }
  fire(actor, key) {
    this.count('shots');
    this.weapon(key).shots++;
    return {key, x: actor.x, y: actor.y, hit: false};
  }
  damage(game, target, n, src, shot) {
    if (target.player) this.count('damageTaken', n);
    if (!src?.player || n <= 0) return;
    this.count('damage', n);
    const previous = target.ascentContribution;
    target.ascentContribution = {time: game.time, damage: n + (previous && game.time - previous.time <= 25 ? previous.damage : 0)};
    if (!shot) return;
    const w = this.weapon(shot.key);
    w.damage += n;
    if (!shot.hit) {
      shot.hit = true;
      w.hits++;
      this.count('hits');
    }
  }
  eliminate(game, target, src, shot) {
    const {player} = game;
    if (target.player) {
      this.count('deaths');
      if (game.mode !== 'death' && this.deathAt === null) this.deathAt = game.time;
      this.streak = 0;
      for (const w of Object.values(this.weapons)) w.streak = 0;
      return;
    }
    const contribution = target.ascentContribution;
    if (src?.player) {
      this.bestStreak = Math.max(this.bestStreak, ++this.streak);
      if (target.boss) this.count('bosses');
      if (shot) {
        const w = this.weapon(shot.key), range = dist(target, shot);
        w.kills++;
        if (range <= 160) w.near++;
        if (range >= 500) {
          w.far++;
          this.count('longKills');
        }
        for (const [key, other] of Object.entries(this.weapons)) if (key !== shot.key) other.streak = 0;
        w.killStreak = Math.max(w.killStreak, ++w.streak);
      } else for (const w of Object.values(this.weapons)) w.streak = 0;
    } else if (src && src !== target && src.team === player.team && contribution?.damage >= 20 && game.time - contribution.time <= 25) {
      this.count('assists');
    }
  }
  track(game, actor, dt) {
    if (!actor.down && !actor.vehicle && Object.hasOwn(WEAPONS, actor.weapon)) this.weapon(actor.weapon).use += dt;
    if (actor.down || actor.layer || game.time < this.nextLocation) return;
    this.nextLocation = game.time + .6;
    for (const [name, x, y, radius] of FRONTIER_SITES) {
      if ((actor.x - x) ** 2 + (actor.y - y) ** 2 <= (radius * .64) ** 2) this.locations.add(name);
    }
  }
}

function ascentOutfit(s) {
  const outfit = {identity: {...s.ascent.identity}};
  for (const cat of Object.keys(ASCENT.categories)) outfit[cat] = Ascent.equipped(s, cat);
  outfit.wraps = Object.fromEntries(Object.keys(WEAPONS).map(key => [key, Ascent.equipped(s, 'wrap', key)]));
  outfit.wraps.pickaxe = ASCENT.items[s.ascent.equip['wrap-pickaxe']];
  return outfit;
}

function ascentElimination(game, actor, item) {
  const count = Math.round(18 * profile.status.particles / 100);
  if (!count) return;
  for (let i = 0; i < count; i++) {
    const angle = tau * i / count, speed = 26 + 15 * (i % 5);
    game.fx.add({x: actor.x, y: actor.y, layer: actor.layer || '', vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed, life: .32 + .04 * (i % 4), col: item.colors[i % 2],
      text: null, size: 2 + i % 3});
  }
  game.fx.add({x: actor.x, y: actor.y - 20, layer: actor.layer || '', vx: 0, vy: -24, life: .7,
    col: item.colors[1], text: item.icon, size: 18});
}
