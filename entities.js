// sets ABILITIES[].cast, so core has to be in first.

"use strict";

// tune these, not the code below
const FEEL = {
  ACCEL: 18,
  STUN_DRAG: 12,

  DASH_TIME: 0.16,
  DASH_IFRAMES: 0.22,
  DASH_TAIL: 0.08,
  DASH_KICK: 4,

  BUFFER: 0.13,
  CHARGE_GRACE: 0.1,

  WALK_DUST: 0.09,
  DASH_DUST: 0.016,
};

const STATUSES = {
  burn:   { name: 'Burning',  colour: PAL.ember,  glyph: 'flame', dot: true,  tickRate: 0.5 },
  poison: { name: 'Poisoned', colour: PAL.venom,  glyph: 'thorn',  dot: true,  tickRate: 0.6 },
  bleed:  { name: 'Bleeding', colour: PAL.blood,  glyph: 'drop', dot: true,  tickRate: 0.45 },
  chill:  { name: 'Chilled',  colour: PAL.chill,  glyph: 'drop',  slow: true },
  freeze: { name: 'Frozen',   colour: PAL.chill,  glyph: 'drop', stun: true },
  stun:   { name: 'Stunned',  colour: PAL.gold,   glyph: 'spark', stun: true },
  haste:  { name: 'Hasted',   colour: PAL.frost,  glyph: 'boot' },
  rage:   { name: 'Raging',   colour: PAL.blood,  glyph: 'flame' },
  shield: { name: 'Warded',   colour: PAL.frost,  glyph: 'shield' },
  weaken: { name: 'Weakened', colour: PAL.boneDim,glyph: 'mark' },
};

class Entity {
  constructor(x, y, radius) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = radius;
    this.facing = 0;
    this.dead = false;
    this.hp = 1;
    this.hpMax = 1;
    this.flash = 0;
    this.statuses = {};
    this.knockVx = 0;
    this.knockVy = 0;
    this.flying = false;
    this.bob = fxRand.angle();
    this.age = 0;
  }

  moveBy(dx, dy, dungeon) {
    const r = this.radius * 0.72;

    // already inside something means no direction is free, so climb out first
    if (this.blocked(this.x, this.y, r, dungeon)) this.unstick(r, dungeon);
    else { this.safeX = this.x; this.safeY = this.y; }

    let nx = this.x + dx;
    if (!this.blocked(nx, this.y, r, dungeon)) {
      this.x = nx;
    } else {
      const probe = this.y + sign(dy) * r * 0.5;
      if (Math.abs(dy) < 0.01 && !this.blocked(nx, probe, r, dungeon)) this.x = nx;
      else this.vx *= 0.2;
    }

    let ny = this.y + dy;
    if (!this.blocked(this.x, ny, r, dungeon)) {
      this.y = ny;
    } else {
      const probe = this.x + sign(dx) * r * 0.5;
      if (Math.abs(dx) < 0.01 && !this.blocked(probe, ny, r, dungeon)) this.y = ny;
      else this.vy *= 0.2;
    }
  }

  unstick(r, dungeon) {
    for (let ring = 1; ring <= 14; ring++) {
      const step = CFG.TILE * 0.4 * ring;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU;
        const nx = this.x + Math.cos(a) * step;
        const ny = this.y + Math.sin(a) * step;
        if (!this.blocked(nx, ny, r, dungeon)) {
          this.x = nx; this.y = ny;
          this.vx = this.vy = 0;
          return true;
        }
      }
    }
    if (this.safeX !== undefined && !this.blocked(this.safeX, this.safeY, r, dungeon)) {
      this.x = this.safeX; this.y = this.safeY;
      this.vx = this.vy = 0;
      return true;
    }
    return false;
  }

  blocked(x, y, r, dungeon) {
    if (this.flying) {
      const t = dungeon.tileAtWorld(x, y);
      return t === T.VOID || t === T.WALL;
    }
    return dungeon.solidAtWorld(x - r, y - r) ||
           dungeon.solidAtWorld(x + r, y - r) ||
           dungeon.solidAtWorld(x - r, y + r) ||
           dungeon.solidAtWorld(x + r, y + r);
  }

  applyKnockback(angle, force) {
    this.knockVx += Math.cos(angle) * force;
    this.knockVy += Math.sin(angle) * force;
  }

  updateKnockback(dt, dungeon) {
    if (Math.abs(this.knockVx) < 1 && Math.abs(this.knockVy) < 1) {
      this.knockVx = this.knockVy = 0;
      return;
    }
    this.moveBy(this.knockVx * dt, this.knockVy * dt, dungeon);
    const d = Math.pow(0.0016, dt);
    this.knockVx *= d;
    this.knockVy *= d;
  }

  applyStatus(id, duration, potency = 1) {
    const def = STATUSES[id];
    if (!def) return;
    const rule = G.dungeon && G.dungeon.theme.rule;
    if (id === 'burn' && rule && rule.burnMul) duration *= rule.burnMul;
    const cur = this.statuses[id];
    if (cur) {
      cur.time = Math.max(cur.time, duration);
      cur.potency = Math.max(cur.potency, potency);
    } else {
      this.statuses[id] = { id, time: duration, potency, tick: 0 };
    }
  }

  hasStatus(id) { return !!this.statuses[id]; }
  statusPotency(id) { return this.statuses[id] ? this.statuses[id].potency : 0; }

  clearStatus(id) { delete this.statuses[id]; }

  updateStatuses(dt) {
    for (const id in this.statuses) {
      const s = this.statuses[id];
      const def = STATUSES[id];
      s.time -= dt;

      if (def.dot) {
        s.tick -= dt;
        if (s.tick <= 0) {
          s.tick = def.tickRate;
          this.takeDamage(s.potency, { source: id, silent: true, noFlash: true });
          const col = def.colour;
          emit({
            x: this.x + fxRand.gauss(0, this.radius * 0.6),
            y: this.y + fxRand.gauss(0, this.radius * 0.6),
            vx: fxRand.gauss(0, 18), vy: -fxRand.float(25, 60),
            life: 0.5, size: 3, endSize: 0, colour: col, shape: 'dot', glow: 1, drag: 0.94,
          });
        }
      }

      if (s.time <= 0) delete this.statuses[id];
    }
  }

  get stunned() {
    return this.hasStatus('freeze') || this.hasStatus('stun');
  }

  get slowFactor() {
    let f = 1;
    if (this.hasStatus('chill')) f *= 1 / (1 + this.statusPotency('chill') * 0.45);
    if (this.hasStatus('haste')) f *= 1 + this.statusPotency('haste');
    return f;
  }

  updateCommon(dt) {
    this.age += dt;
    this.bob += dt * 2.4;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 5.5);
  }
}

class Player extends Entity {
  constructor(x, y) {
    super(x, y, 13);

    this.base = {
      maxHp: 120,
      power: 10,
      defence: 4,
      speed: 1.0,
      critChance: 0.05,
      critMult: 1.6,
      maxEmber: CFG.EMBER_MAX,
      torchDrain: CFG.TORCH_DRAIN,
      regen: 0.4,
      cooldown: 0,
      lifesteal: 0,
      thorns: 0,
      burn: 0,
      chill: 0,
      poison: 0,
      armourPen: 0,
      attackSpeed: 0,
      reach: 0,
      knockback: 0,
      luck: 0,
      dashCharges: 2,
      dashCd: 1.15,
      floorShield: 0,
    };

    this.stats = {};
    this.equip = { weapon: null, armour: null, trinket1: null, trinket2: null };
    this.pack = [];
    this.abilities = [];
    this.cooldowns = {};

    this.level = 1;
    this.xp = 0;
    this.xpNext = CFG.BASE_XP;

    this.attackTimer = 0;
    this.swingTimer = 0;
    this.swingDir = 1;
    this.aimAngle = 0;
    this.moveX = 0;
    this.moveY = 0;

    this.quirks = new Set();
    this.dashStock = 2;
    this.dashTimer = 0;
    this.dashing = 0;
    this.dashAngle = 0;
    this.iframes = 0;
    this.bufDash = 0;
    this.bufAttack = 0;

    this.shield = 0;
    this.shieldMax = 0;

    this.bladestorm = 0;
    this.bladestormTick = 0;
    this.bloodrite = 0;

    this.hitFrom = 0;
    this.lastDamageAt = -99;
    this.trailTimer = 0;

    this.recalcStats();
    this.hp = this.maxHp();
    this.ember = this.maxEmber();
    this.torchOut = false;
    this.coldTick = 0;
    this.charge = 0;
    this.charging = false;
    this.bankedLevels = 0;
    this.flaring = false;
    this.flare = 0;
  }

  recalcStats() {
    const s = {};
    for (const k in this.base) s[k] = this.base[k];
    for (const k of MOD_KEYS) if (s[k] === undefined) s[k] = 0;

    const bags = [this.equip.weapon, this.equip.armour, this.equip.trinket1, this.equip.trinket2];
    this.quirks = new Set();
    for (const item of bags) {
      if (!item) continue;
      addMods(s, item.mods);
      for (const aff of (item.affixes || [])) {
        addMods(s, aff.mods);
        if (aff.quirk) this.quirks.add(aff.quirk);
      }
      if (item.kind === 'armour') {
        s.defence += item.def || 0;
        s.maxHp += item.hpBonus || 0;
      }
    }

    s.speed = Math.max(0.35, s.speed);
    s.cooldown = clamp(s.cooldown, -0.5, 0.75);
    s.critChance = clamp(s.critChance, 0, 0.95);
    s.maxHp = Math.max(20, s.maxHp);
    s.maxEmber = Math.max(30, s.maxEmber);
    s.torchDrain = Math.max(0.3, s.torchDrain);

    this.stats = s;
  }

  maxHp()   { return Math.round(this.stats.maxHp); }
  maxEmber() { return Math.round(this.stats.maxEmber); }
  emberFrac() { return clamp01(this.ember / this.maxEmber()); }

  torchRadius() { return this.fovTiles() * CFG.TILE; }
  fovTiles() {
    const base = lerp(CFG.FOV_MIN, CFG.FOV_MAX, Math.pow(this.emberFrac(), 0.62));
    return base * lerp(1, CFG.FLARE_RADIUS, this.flare);
  }

  get moveSpeed() {
    let sp = 232 * this.stats.speed * this.slowFactor;
    if (this.bladestorm > 0) sp *= 0.72;
    return sp;
  }

  get weapon() { return this.equip.weapon; }

  get attackCooldown() {
    const w = this.weapon;
    if (!w) return 0.45;
    return w.cd / (1 + this.stats.attackSpeed);
  }

  get reachMult() { return 1 + this.stats.reach; }

  update(dt, dungeon) {
    this.updateCommon(dt);
    if (this.dead) return;

    this.updateStatuses(dt);

    if (this.stats.regen > 0 && this.hp < this.maxHp()) {
      this.hp = Math.min(this.maxHp(), this.hp + this.stats.regen * dt);
    }
    this.burnTorch(dt, dungeon);

    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.updateCharge(dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.iframes = Math.max(0, this.iframes - dt);
    this.hitFrom = Math.max(0, this.hitFrom - dt);

    for (const id in this.cooldowns) {
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    }

    if (this.dashStock < this.stats.dashCharges) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) {
        this.dashStock++;
        this.dashTimer = this.stats.dashCd;
      }
    }

    if (this.bufDash > 0) {
      this.bufDash -= dt;
      if (this.tryDash()) this.bufDash = 0;
    }
    if (this.bufAttack > 0) {
      this.bufAttack -= dt;
      if (this.tryAttack()) this.bufAttack = 0;
    }

    if (this.bladestorm > 0) {
      this.bladestorm -= dt;
      this.bladestormTick -= dt;
      if (this.bladestormTick <= 0) {
        this.bladestormTick = ABILITIES.bladestorm.tickRate;
        this.bladestormStrike();
      }
      if (fxRand.bool(dt * 40)) {
        const a = fxRand.angle();
        fxTrail(this.x + Math.cos(a) * 40, this.y + Math.sin(a) * 40, PAL.frost, 3, 0.28);
      }
    }

    if (this.bloodrite > 0) {
      this.bloodrite -= dt;
      if (fxRand.bool(dt * 12)) fxTrail(this.x, this.y + 8, PAL.blood, 3, 0.4);
    }

    if (this.dashing > 0) {
      this.dashing -= dt;
      const speed = 720 * (1 + this.stats.speed * 0.2);
      this.moveBy(Math.cos(this.dashAngle) * speed * dt, Math.sin(this.dashAngle) * speed * dt, dungeon);
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = FEEL.DASH_DUST;
        fxTrail(this.x, this.y, PAL.frost, 5, 0.32);
      }
      if (this.dashing <= 0) this.iframes = Math.max(this.iframes, FEEL.DASH_TAIL);
    } else if (!this.stunned) {
      const n = normalise(this.moveX, this.moveY);
      const sp = this.moveSpeed;
      this.vx = damp(this.vx, n.x * sp, FEEL.ACCEL, dt);
      this.vy = damp(this.vy, n.y * sp, FEEL.ACCEL, dt);
      this.moveBy(this.vx * dt, this.vy * dt, dungeon);
      G.did.moved += Math.hypot(this.vx, this.vy) * dt;

      if (n.m > 0.1) {
        this.trailTimer -= dt;
        if (this.trailTimer <= 0) {
          this.trailTimer = FEEL.WALK_DUST;
          emit({
            x: this.x + fxRand.gauss(0, 4), y: this.y + 9,
            vx: -n.x * 22, vy: -n.y * 22,
            life: 0.34, size: 3.6, endSize: 0,
            colour: shadeHexFor(dungeon), shape: 'dot', glow: 0.1, drag: 0.9, additive: false,
          });
        }
      }
    } else {
      this.vx = damp(this.vx, 0, FEEL.STUN_DRAG, dt);
      this.vy = damp(this.vy, 0, FEEL.STUN_DRAG, dt);
    }

    this.updateKnockback(dt, dungeon);

    this.checkTileEffects(dungeon, dt);

    this.facing = this.aimAngle;
  }

  burnTorch(dt, dungeon) {
    const wantFlare = this.flaring && this.ember > 1 && !this.dead;
    this.flare = damp(this.flare, wantFlare ? 1 : 0, CFG.FLARE_RAMP, dt);
    if (this.flare < 0.01) this.flare = 0;

    if (wantFlare) {
      this.ember = Math.max(0, this.ember - CFG.FLARE_DRAIN * dt);
      if (fxRand.bool(dt * 46)) {
        const a = fxRand.angle();
        emit({
          x: this.x + Math.cos(a) * 10, y: this.y + Math.sin(a) * 10 - 4,
          vx: Math.cos(a) * fxRand.float(40, 130),
          vy: Math.sin(a) * fxRand.float(40, 130) - 40,
          life: fxRand.float(0.4, 0.9), size: fxRand.float(2.5, 5), endSize: 0,
          colour: PAL.gold, endColour: PAL.ember, shape: 'dot', drag: 0.93, glow: 1.2,
        });
      }
      if (this.ember <= 1) {
        this.flaring = false;
        Floats.note(this.x, this.y, 'out of embers', PAL.boneDim);
      }
    }

    const near = dungeon.brazierNear(this.x, this.y, CFG.BRAZIER_REACH);
    if (near) {
      this.ember = Math.min(this.maxEmber(), this.ember + CFG.BRAZIER_FEED * dt);
      if (fxRand.bool(dt * 14)) {
        const a = angleTo(near.x, near.y, this.x, this.y);
        emit({
          x: near.x + Math.cos(a) * 12, y: near.y + Math.sin(a) * 12,
          vx: Math.cos(a) * 70, vy: Math.sin(a) * 70,
          life: 0.45, size: 2.8, endSize: 0, colour: PAL.ember,
          shape: 'dot', glow: 1, drag: 0.93,
        });
      }
    } else if (!wantFlare) {
      const rule = G.dungeon.theme.rule;
      let drain = this.stats.torchDrain * G.rules.drain;
      if (rule) {
        if (rule.drain) drain *= rule.drain;
        if (rule.waterDrain && G.dungeon.tileAtWorld(this.x, this.y) === T.WATER) {
          drain *= rule.waterDrain;
        }
      }
      this.ember = Math.max(0, this.ember - drain * dt);
    }

    const out = this.ember <= 0.5;
    if (out && !this.torchOut) {
      this.torchOut = true;
      logLine('Your torch is out.', 'bad');
      Flash.fire('#0a0f16', 0.5, 400);
    } else if (!out && this.torchOut) {
      this.torchOut = false;
      logLine('The torch catches again.');
    }

    if (out) {
      this.coldTick -= dt;
      if (this.coldTick <= 0) {
        this.coldTick = 1.0;
        this.takeDamage(this.maxHp() * 0.02 + 2, { source: 'cold', silent: true, noFlash: true });
        Floats.note(this.x, this.y, 'cold', PAL.chill);
      }
    }
  }

  spendEmber(n) {
    if (this.ember < n) return false;
    this.ember -= n;
    return true;
  }
  gainEmber(n) { this.ember = Math.min(this.maxEmber(), this.ember + n); }

  checkTileEffects(dungeon, dt) {
    const t = dungeon.tileAtWorld(this.x, this.y);
    if (t === T.SPIKE && this.iframes <= 0 && this.dashing <= 0) {
      const dmg = 8 + G.floor * 2.5;
      this.takeDamage(dmg, { source: 'spike' });
      this.iframes = 0.8;
      Camera.addShake(4);
      fxBurst(this.x, this.y, { count: 10, speed: 130, colour: PAL.boneDim, life: 0.4, size: 3 });
    }
    if (t === T.WATER) {
      if (fxRand.bool(dt * 8) && (Math.abs(this.vx) + Math.abs(this.vy)) > 60) {
        emit({
          x: this.x + fxRand.gauss(0, 6), y: this.y + 8,
          vx: fxRand.gauss(0, 40), vy: -fxRand.float(20, 60),
          life: 0.42, size: 2.6, endSize: 0, colour: '#6fa8c9', shape: 'dot', gravity: 200, glow: 0.5,
        });
      }
    }
  }

  setFlare(on) {
    if (on && !this.flaring && this.ember > 1) {
      G.did.flares++;
      Sound.play('fire');
      Camera.addShake(3);
      emit({ x: this.x, y: this.y, life: 0.5, size: 20, endSize: 260,
             colour: PAL.gold, shape: 'ring', fade: 'sharp', glow: 1.4 });
    }
    this.flaring = on;
  }

  startCharge() {
    if (this.dead || this.stunned || !this.weapon) return;
    this.charging = true;
  }

  releaseCharge() {
    if (!this.charging) return;
    const full = this.charge >= CFG.CHARGE_TIME;
    this.charging = false;
    const held = this.charge;
    this.charge = 0;
    if (!full || this.dead || this.stunned) return;
    if (!this.quirks.has('ravenous') && !this.spendEmber(CFG.HEAVY_COST)) {
      Floats.note(this.x, this.y, 'no embers', PAL.boneDim);
      Sound.play('error');
      return;
    }
    G.did.heavies++;
    this.heavyAttack(held);
  }

  updateCharge(dt) {
    if (!this.charging) return;
    this.charge = Math.min(CFG.CHARGE_TIME * 1.4, this.charge + dt);
    const t = clamp01(this.charge / CFG.CHARGE_TIME);
    if (fxRand.bool(dt * 30 * t)) {
      const a = fxRand.angle();
      const r = lerp(52, 18, t);
      emit({
        x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r,
        vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90,
        life: 0.3, size: 3, endSize: 0,
        colour: t >= 1 ? PAL.gold : PAL.ember, shape: 'dot', glow: 1, drag: 0.96,
      });
    }
  }

  heavyAttack(held) {
    const w = this.weapon;
    this.attackTimer = this.attackCooldown * 1.5;
    this.swingTimer = 0.3;
    this.swingDir *= -1;

    const reach = w.reach * this.reachMult * 1.25;
    const half = Math.max(w.arc, 0.9) / 2 * 1.3;
    Sound.play('crit', Sound.panFor(this.x));
    Camera.addShake(8);
    Camera.kick(this.aimAngle + PI, 7);

    let hits = 0;
    const targets = w.style === 'ranged' || w.style === 'beam'
      ? enemiesWithin(this.x, this.y, reach).filter(e =>
          inCone(this.x, this.y, this.aimAngle, half, reach + e.radius, e.x, e.y))
      : G.enemies.filter(e => !e.dead &&
          inCone(this.x, this.y, this.aimAngle, half, reach + e.radius, e.x, e.y));

    for (const e of targets) {
      if (!G.dungeon.hasLineOfSight(this.x, this.y, e.x, e.y)) continue;
      const roll = this.rollDamage(w);
      const a = angleTo(this.x, this.y, e.x, e.y);
      const dealt = e.takeDamage(roll.dmg * 2.1, {
        crit: roll.crit, pen: this.stats.armourPen + 6, angle: a,
        source: 'heavy', heavy: true,
      });
      e.applyKnockback(a, (w.knockback + 180) * (1 + this.stats.knockback));
      this.applyOnHit(e, dealt, roll.crit, a);
      hits++;
    }

    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const a = this.aimAngle - half + half * 2 * t;
      emit({
        x: this.x + Math.cos(a) * reach * fxRand.float(0.5, 1),
        y: this.y + Math.sin(a) * reach * fxRand.float(0.5, 1),
        vx: Math.cos(a) * 130, vy: Math.sin(a) * 130,
        life: 0.26, size: 6, endSize: 0,
        colour: PAL.gold, endColour: PAL.ember, shape: 'spark', drag: 0.84, glow: 1.2,
      });
    }
    if (hits) HitStop.add(0.1);
  }

  tryAttack() {
    if (this.dead || this.stunned || this.attackTimer > 0 || this.dashing > 0) return false;
    const w = this.weapon;
    if (!w) return false;

    if (w.cost && this.ember < w.cost) {
      Floats.note(this.x, this.y, 'no embers', PAL.boneDim);
      Sound.play('error');
      this.attackTimer = 0.3;
      return false;
    }
    if (w.cost) this.ember -= w.cost;

    this.attackTimer = this.attackCooldown;
    this.swingTimer = Math.min(0.28, this.attackCooldown * 0.85);
    this.swingDir *= -1;

    switch (w.style) {
      case 'arc':    this.swingArc(w); break;
      case 'thrust': this.swingThrust(w); break;
      case 'ranged': this.fireProjectile(w); break;
      case 'beam':   this.fireBeam(w); break;
    }
    G.did.swings++;
    return true;
  }

  rollDamage(w) {
    let dmg = G.rng.float(w.dmg[0], w.dmg[1]);
    dmg += this.stats.power * 0.6;
    dmg *= 1 + this.stats.damage;
    if (this.bloodrite > 0) dmg *= 1 + ABILITIES.bloodrite.damageMul;
    if (this.hasStatus('rage')) dmg *= 2;
    if (this.hasStatus('weaken')) dmg *= 0.65;

    if (this.quirks.has('gloom') && lightAt(this.x, this.y) < CFG.DARK_THRESHOLD) dmg *= 1.3;

    const crit = G.rng.bool(this.stats.critChance);
    if (crit) dmg *= this.stats.critMult;
    return { dmg, crit };
  }

  applyOnHit(target, dmg, crit, angle) {
    const s = this.stats;
    if (s.burn > 0)   target.applyStatus('burn', 3.0, s.burn);
    if (s.poison > 0) target.applyStatus('poison', 4.0, s.poison);
    if (s.chill > 0)  target.applyStatus('chill', 2.4, s.chill);

    const w = this.weapon;
    if (w && w.stunChance && G.rng.bool(w.stunChance)) target.applyStatus('stun', 0.8, 1);

    if (s.lifesteal > 0) {
      const heal = dmg * s.lifesteal;
      if (heal >= 0.5 && this.hp < this.maxHp()) {
        this.hp = Math.min(this.maxHp(), this.hp + heal);
        if (fxRand.bool(0.4)) fxTrail(this.x, this.y, PAL.blood, 3, 0.3);
      }
    }

    HitStop.add(crit ? 0.075 : 0.028);
    Camera.addShake(crit ? 7 : 2.6);
    if (crit) Camera.kick(angle + PI, 6);
  }

  swingArc(w) {
    const reach = w.reach * this.reachMult;
    const half = w.arc / 2;
    Sound.play('swing', Sound.panFor(this.x));

    let hits = 0;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (!inCone(this.x, this.y, this.aimAngle, half, reach + e.radius, e.x, e.y)) continue;
      if (!G.dungeon.hasLineOfSight(this.x, this.y, e.x, e.y)) continue;

      const { dmg, crit } = this.rollDamage(w);
      const a = angleTo(this.x, this.y, e.x, e.y);
      const dealt = e.takeDamage(dmg, { crit, pen: this.stats.armourPen, angle: a, source: 'melee' });
      e.applyKnockback(a, w.knockback * (1 + this.stats.knockback));
      if (w.pull) e.applyKnockback(a + PI, w.knockback * 1.4);
      this.applyOnHit(e, dealt, crit, a);
      hits++;
    }

    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const a = this.aimAngle - half + w.arc * t;
      const r = reach * fxRand.float(0.55, 1.0);
      emit({
        x: this.x + Math.cos(a) * r,
        y: this.y + Math.sin(a) * r,
        vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
        life: 0.16 + t * 0.06, size: 4.5, endSize: 0,
        colour: hits ? PAL.bone : PAL.boneDim, shape: 'dot', drag: 0.86, glow: 0.7,
      });
    }
    if (hits) Sound.play('hit', Sound.panFor(this.x));
  }

  swingThrust(w) {
    const reach = w.reach * this.reachMult;
    Sound.play('swing', Sound.panFor(this.x));

    let hit = false;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (!inCone(this.x, this.y, this.aimAngle, w.arc / 2, reach + e.radius, e.x, e.y)) continue;
      if (!G.dungeon.hasLineOfSight(this.x, this.y, e.x, e.y)) continue;

      const { dmg, crit } = this.rollDamage(w);
      const a = angleTo(this.x, this.y, e.x, e.y);
      const dealt = e.takeDamage(dmg, { crit, pen: this.stats.armourPen, angle: a, source: 'melee' });
      e.applyKnockback(a, w.knockback * (1 + this.stats.knockback));
      this.applyOnHit(e, dealt, crit, a);
      hit = true;
      break;
    }

    for (let i = 0; i < 10; i++) {
      const r = (i / 9) * reach;
      emit({
        x: this.x + Math.cos(this.aimAngle) * r + fxRand.gauss(0, 3),
        y: this.y + Math.sin(this.aimAngle) * r + fxRand.gauss(0, 3),
        vx: Math.cos(this.aimAngle) * 120, vy: Math.sin(this.aimAngle) * 120,
        life: 0.14, size: 3.4, endSize: 0, colour: hit ? PAL.gold : PAL.bone,
        shape: 'dot', drag: 0.8, glow: 0.9,
      });
    }
    if (hit) Sound.play('hit', Sound.panFor(this.x));
  }

  fireProjectile(w) {
    const { dmg, crit } = this.rollDamage(w);
    const p = new Projectile({
      x: this.x + Math.cos(this.aimAngle) * (this.radius + 6),
      y: this.y + Math.sin(this.aimAngle) * (this.radius + 6),
      angle: this.aimAngle,
      speed: w.projSpeed,
      dmg, crit,
      kind: w.projectile,
      friendly: true,
      pierce: w.pierce || 0,
      splash: w.splash || 0,
      knockback: w.knockback * (1 + this.stats.knockback),
      pen: this.stats.armourPen,
      range: w.reach,
      owner: this,
    });
    G.projectiles.push(p);
    Sound.play('shoot', Sound.panFor(this.x));
    Camera.kick(this.aimAngle, 2.2);

    fxBurst(p.x, p.y, {
      count: 6, speed: 90, spread: 0.7, angle: this.aimAngle,
      colour: w.projectile === 'fireball' ? PAL.ember : w.projectile === 'shard' ? PAL.chill : PAL.bone,
      life: 0.22, size: 3,
    });
  }

  fireBeam(w) {
    const reach = w.reach;
    const step = 12;
    const steps = Math.floor(reach / step);
    let endX = this.x, endY = this.y;
    const struck = new Set();

    for (let i = 1; i <= steps; i++) {
      const bx = this.x + Math.cos(this.aimAngle) * i * step;
      const by = this.y + Math.sin(this.aimAngle) * i * step;
      if (G.dungeon.solidAtWorld(bx, by)) break;
      endX = bx; endY = by;

      for (const e of G.enemies) {
        if (e.dead || struck.has(e)) continue;
        if (dist(bx, by, e.x, e.y) > e.radius + 8) continue;
        struck.add(e);
        const { dmg, crit } = this.rollDamage(w);
        const a = this.aimAngle;
        const dealt = e.takeDamage(dmg, { crit, pen: this.stats.armourPen, angle: a, source: 'beam' });
        e.applyKnockback(a, w.knockback);
        this.applyOnHit(e, dealt, crit, a);
      }
    }

    G.beams.push({
      x1: this.x, y1: this.y, x2: endX, y2: endY,
      life: 0.26, maxLife: 0.26, colour: PAL.gold, width: 9,
    });
    fxBurst(endX, endY, { count: 16, speed: 200, colour: PAL.gold, life: 0.4, size: 4 });
    Camera.addShake(9);
    Camera.kick(this.aimAngle, 10);
    Sound.play('arcane');
    Flash.fire(PAL.gold, 0.1, 180);
  }

  bladestormStrike() {
    const w = this.weapon;
    if (!w) return;
    const r = ABILITIES.bladestorm.radius;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (dist(this.x, this.y, e.x, e.y) > r + e.radius) continue;
      const { dmg, crit } = this.rollDamage(w);
      const a = angleTo(this.x, this.y, e.x, e.y);
      const dealt = e.takeDamage(dmg * ABILITIES.bladestorm.dmgMul, { crit, pen: this.stats.armourPen, angle: a, source: 'melee' });
      e.applyKnockback(a, 120);
      this.applyOnHit(e, dealt, crit, a);
    }
    Sound.play('swing', 0);
  }

  queueDash() {
    if (!this.tryDash()) this.bufDash = FEEL.BUFFER;
  }

  queueAttack() {
    if (!this.tryAttack()) this.bufAttack = FEEL.BUFFER;
  }

  tryDash() {
    if (this.dead || this.dashing > 0 || this.stunned) return false;
    if (this.dashStock <= 0) {
      if (this.dashTimer > FEEL.CHARGE_GRACE) return false;
      this.dashStock = 1;
      this.dashTimer = this.stats.dashCd;
    }
    const n = normalise(this.moveX, this.moveY);
    this.dashAngle = n.m > 0.1 ? Math.atan2(n.y, n.x) : this.aimAngle;
    this.dashing = FEEL.DASH_TIME;
    this.iframes = FEEL.DASH_IFRAMES;
    this.dashStock--;
    if (this.dashStock === this.stats.dashCharges - 1) this.dashTimer = this.stats.dashCd;

    G.did.dashes++;
    Sound.play('dash');
    Camera.kick(this.dashAngle + PI, FEEL.DASH_KICK);
    fxBurst(this.x, this.y, {
      count: 14, speed: 200, spread: 1.4, angle: this.dashAngle + PI,
      colour: PAL.frost, life: 0.36, size: 4,
    });
    return true;
  }

  abilityReady(id) {
    return !this.cooldowns[id] || this.cooldowns[id] <= 0;
  }

  abilityCooldown(id) {
    const def = ABILITIES[id];
    return def.cd * (1 - this.stats.cooldown);
  }

  useAbility(slot) {
    const id = this.abilities[slot];
    if (!id || this.dead || this.stunned) return false;
    const def = ABILITIES[id];

    if (!this.abilityReady(id)) {
      Sound.play('error');
      return false;
    }
    if (def.cost && this.ember < def.cost) {
      Floats.note(this.x, this.y, 'no embers', PAL.boneDim);
      Sound.play('error');
      return false;
    }

    if (def.cost) this.ember -= def.cost;
    this.cooldowns[id] = this.abilityCooldown(id);
    castAbility(this, id, def);
    flashAbilitySlot(slot);
    return true;
  }

  takeDamage(amount, opts = {}) {
    if (this.dead) return 0;
    if (this.iframes > 0 && opts.source !== 'burn' && opts.source !== 'poison' && opts.source !== 'cold') return 0;
    if (this.dashing > 0 && !opts.unavoidable && opts.source !== 'cold') return 0;

    let dmg = amount;
    if (opts.source !== 'burn' && opts.source !== 'poison' && opts.source !== 'bleed') {
      const def = this.stats.defence;
      dmg = dmg * (100 / (100 + def * 4.2));
    }
    if (this.hasStatus('rage')) dmg *= 2;
    if (opts.source !== 'cold') dmg *= G.rules.incoming;

    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, dmg);
      this.shield -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0.5) {
        Floats.note(this.x, this.y - 6, `-${Math.round(absorbed)} ward`, PAL.frost);
        emit({ x: this.x, y: this.y, life: 0.3, size: 18, endSize: 52, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1 });
        Sound.play('block');
      }
      if (this.shield <= 0) { this.shieldMax = 0; this.clearStatus('shield'); }
    }

    if (dmg <= 0.4) return 0;

    this.hp -= dmg;
    this.lastDamageAt = G.elapsed;

    if (!opts.noFlash) {
      this.flash = 1;
      this.hitFrom = 0.35;
      this.iframes = Math.max(this.iframes, opts.source === 'spike' ? 0 : 0.32);
      Floats.playerDamage(this.x, this.y, dmg);
      Camera.addShake(clamp(dmg * 0.45, 4, 18));
      if (opts.angle !== undefined) Camera.kick(opts.angle, clamp(dmg * 0.5, 3, 14));
      Flash.fire(PAL.blood, clamp(dmg / this.maxHp() * 1.5, 0.1, 0.45), 260);
      Sound.play('hurt');
      fxBlood(this.x, this.y, (opts.angle !== undefined ? opts.angle : fxRand.angle()) + PI);
      Decals.add(this.x, this.y + 8, 12, 'rgba(120,26,22,0.32)', 18);
    }

    if (!opts.silent) G.stats.taken += dmg;

    if (this.hp <= 0) {
      this.hp = 0;
      this.die();
    }
    refreshHud();
    return dmg;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    Sound.play('death');
    Camera.addShake(26);
    Flash.fire(PAL.blood, 0.6, 900);
    fxDeath(this.x, this.y, PAL.blood);
    fxBurst(this.x, this.y, { count: 40, speed: 260, colour: PAL.blood, life: 1.0, size: 5, gravity: 200, collide: true });
    setTimeout(() => showGameOver(false), 900);
  }

  gainXp(amount) {
    this.xp += amount;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.levelUp();
    }
    refreshHud();
  }

  levelUp() {
    this.level++;
    this.xpNext = Math.round(CFG.BASE_XP * Math.pow(CFG.XP_CURVE, this.level - 1));

    this.base.maxHp += 8;
    this.base.power += 1;
    this.base.maxEmber += 3;
    this.recalcStats();
    this.hp = Math.min(this.maxHp(), this.hp + 26);

    fxLevelUp(this.x, this.y);
    Sound.play('levelup');
    Flash.fire(PAL.gold, 0.2, 420);
    Camera.addShake(8);
    this.bankedLevels++;
    logLine(`Level <b>${this.level}</b>. Spend it at a brazier.`);
    toast(`Level ${this.level}`, PAL.gold);
  }

  distanceTo(e) { return dist(this.x, this.y, e.x, e.y); }
}

function lightAt(x, y) {
  const d = G.dungeon;
  if (!d) return 1;
  let best = 0;

  const p = G.player;
  if (p && !p.dead) {
    const r = p.torchRadius();
    const dd = dist(x, y, p.x, p.y);
    if (dd < r && d.hasLineOfSight(p.x, p.y, x, y)) {
      best = 1 - dd / r;
    }
  }

  for (const b of d.braziers) {
    if (!b.lit) continue;
    const dd = dist(x, y, b.x, b.y);
    if (dd >= b.r || dd >= b.r * 1.0) continue;
    const v = 1 - dd / b.r;
    if (v > best && d.hasLineOfSight(b.x, b.y, x, y)) best = v;
  }

  for (const h of G.hazards) {
    if (h.kind !== 'fire') continue;
    const dd = dist(x, y, h.x, h.y);
    if (dd < h.r * 1.6) best = Math.max(best, (1 - dd / (h.r * 1.6)) * 0.7);
  }

  return clamp01(best);
}

function shadeHexFor(dungeon) {
  return dungeon && dungeon.theme ? dungeon.theme.accent : PAL.boneDim;
}

class Enemy extends Entity {
  constructor(x, y, defId, isBoss = false) {
    const def = isBoss ? BOSSES[defId] : ENEMIES[defId];
    const sizeJitter = isBoss ? 1 : 0.88 + fxRand.float() * 0.26;
    super(x, y, def.radius * sizeJitter);
    this.sizeJitter = sizeJitter;

    this.defId = defId;
    this.def = def;
    this.isBoss = isBoss;
    this.brain = isBoss ? 'boss' : def.brain;
    this.flying = !!def.flying;

    const scale = enemyScale(G.floor);
    this.hpMax = Math.round(def.hp * (isBoss ? 1 : scale.hp));
    this.hp = this.hpMax;
    this.damage = def.dmg * (isBoss ? 1 : scale.dmg);
    this.armour = (def.armour || 0) + (isBoss ? 0 : Math.floor(G.floor * 0.4));
    this.speed = def.speed;
    this.xpValue = Math.round(def.xp * (isBoss ? 1 : scale.xp));

    this.state = 'idle';
    this.stateTime = 0;
    this.attackTimer = G.rng.float(0, def.attackCd || 1);
    this.windupTimer = 0;
    this.telegraph = 0;
    this.target = null;
    this.aggro = false;
    this.aggroTime = 0;
    this.wanderAngle = G.rng.angle();
    this.wanderTimer = 0;
    this.orbitDir = G.rng.sign();
    this.burstLeft = 0;
    this.burstTimer = 0;
    this.summonTimer = G.rng.float(2, 5);
    this.shieldTimer = G.rng.float(3, 7);
    this.blinkTimer = G.rng.float(1, 3);
    this.chargeTimer = G.rng.float(1, 3);
    this.charging = 0;
    this.chargeAngle = 0;
    this.minions = [];
    this.homeX = x;
    this.homeY = y;
    this.sepX = 0;
    this.sepY = 0;
    this.deathTimer = 0;
    this.spawnAnim = 0.35;
    this.guardMax = (def.guard || 0) * (isBoss ? 1 : 1 + G.floor * 0.08);
    this.guard = this.guardMax;
    this.guardTimer = 0;
    this.stagger = 0;
    this.bold = false;
    this.lightCheck = 0;
    this.litLevel = 0;
    if (def.relentless) { this.aggro = true; this.state = 'chase'; }
    this.groundFireTimer = 0;

    if (isBoss) {
      this.phase = 0;
      this.moveTimer = 2.0;
      this.currentMove = null;
      this.moveState = 0;
      this.invuln = 1.2;
      this.introTimer = 1.6;
    }
  }

  get alive() { return !this.dead; }

  get hpFrac() { return clamp01(this.hp / this.hpMax); }
  get guardFrac() { return this.guardMax ? clamp01(this.guard / this.guardMax) : 0; }
  get boldDamage() { return this.bold ? 1.4 : 1; }

  update(dt, dungeon, player) {
    this.updateCommon(dt);
    if (this.dead) return;

    if (this.spawnAnim > 0) {
      this.spawnAnim -= dt;
      return;
    }

    this.updateStatuses(dt);
    this.stateTime += dt;

    this.lightCheck -= dt;
    if (this.lightCheck <= 0) {
      this.lightCheck = 0.18 + G.rng.float(0, 0.12);
      this.litLevel = lightAt(this.x, this.y);
      const wasBold = this.bold;
      this.bold = this.litLevel < CFG.DARK_THRESHOLD;
      if (this.bold && !wasBold && this.aggro) {
        fxBurst(this.x, this.y, { count: 6, speed: 60, colour: '#2a3440', life: 0.5, size: 4, glow: 0.2 });
      }
    }

    if (this.stagger > 0) {
      this.stagger -= dt;
      this.vx = damp(this.vx, 0, 10, dt);
      this.vy = damp(this.vy, 0, 10, dt);
      this.updateKnockback(dt, dungeon);
      if (fxRand.bool(dt * 12)) {
        Floats.note(this.x, this.y + fxRand.gauss(0, 6), '\u00d7', PAL.gold);
      }
      return;
    }

    if (this.guardMax > 0 && this.guard < this.guardMax) {
      this.guardTimer -= dt;
      if (this.guardTimer <= 0) {
        this.guard = Math.min(this.guardMax, this.guard + this.guardMax * 0.35 * dt);
      }
    }
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.telegraph = Math.max(0, this.telegraph - dt);

    const d = dist(this.x, this.y, player.x, player.y);
    if (!this.aggro) {
      if (d < this.def.sight && dungeon.hasLineOfSight(this.x, this.y, player.x, player.y)) {
        this.aggro = true;
        this.state = 'chase';
        this.stateTime = 0;
        if (this.isBoss) this.onBossWake();
      }
    } else {
      this.aggroTime += dt;
      if (d > this.def.sight * 1.8 && !this.def.relentless) {
        this.aggro = false;
        this.state = 'idle';
      }
    }

    if (this.stunned) {
      this.vx = damp(this.vx, 0, 14, dt);
      this.vy = damp(this.vy, 0, 14, dt);
      this.updateKnockback(dt, dungeon);
      return;
    }

    const brain = BRAINS[this.brain] || BRAINS.chaser;
    brain(this, dt, dungeon, player, d);

    this.applySeparation(dt);

    this.updateKnockback(dt, dungeon);

    if (this.def.groundFire && this.aggro) {
      this.groundFireTimer -= dt;
      if (this.groundFireTimer <= 0 && (Math.abs(this.vx) + Math.abs(this.vy)) > 20) {
        this.groundFireTimer = 0.9;
        G.hazards.push(new Hazard(this.x, this.y, { r: 30, life: 3.4, dps: this.damage * 0.5, kind: 'fire' }));
      }
    }

    if (this.def.glow > 0.3 && fxRand.bool(dt * this.def.glow * 8)) {
      emit({
        x: this.x + fxRand.gauss(0, this.radius),
        y: this.y + fxRand.gauss(0, this.radius),
        vx: fxRand.gauss(0, 10), vy: -fxRand.float(8, 26),
        life: fxRand.float(0.4, 0.9), size: fxRand.float(1.5, 3), endSize: 0,
        colour: this.def.accent, shape: 'dot', drag: 0.95, glow: 1,
      });
    }
  }

  applySeparation(dt) {
    this.sepX = 0; this.sepY = 0;
    let n = 0;
    for (const o of G.enemies) {
      if (o === this || o.dead) continue;
      const dx = this.x - o.x;
      const dy = this.y - o.y;
      const minD = this.radius + o.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 > minD * minD || d2 < 0.01) continue;
      const d = Math.sqrt(d2);
      const push = (minD - d) / minD;
      this.sepX += (dx / d) * push;
      this.sepY += (dy / d) * push;
      n++;
      if (n > 8) break;
    }
    if (n) {
      const force = this.isBoss ? 40 : 160;
      this.moveBy(this.sepX * force * dt, this.sepY * force * dt, G.dungeon);
    }
  }

  steerTo(dt, dungeon, tx, ty, speedMul = 1) {
    const sp = this.speed * speedMul * this.slowFactor;
    let dirX, dirY;

    const flow = G.flow;
    const usingFlow = !this.flying && flow && this.target === G.player &&
                      dist(this.x, this.y, tx, ty) > CFG.TILE * 1.4;

    if (usingFlow) {
      const dir = flow.directionAt(this.x, this.y);
      if (dir) { dirX = dir.x; dirY = dir.y; }
      else { const n = normalise(tx - this.x, ty - this.y); dirX = n.x; dirY = n.y; }
    } else {
      const n = normalise(tx - this.x, ty - this.y);
      dirX = n.x; dirY = n.y;
    }

    this.vx = damp(this.vx, dirX * sp, 9, dt);
    this.vy = damp(this.vy, dirY * sp, 9, dt);
    this.moveBy(this.vx * dt, this.vy * dt, dungeon);
    if (Math.abs(dirX) + Math.abs(dirY) > 0.05) this.facing = Math.atan2(dirY, dirX);
  }

  steerAway(dt, dungeon, tx, ty, speedMul = 1) {
    const n = normalise(this.x - tx, this.y - ty);
    const sp = this.speed * speedMul * this.slowFactor;
    this.vx = damp(this.vx, n.x * sp, 9, dt);
    this.vy = damp(this.vy, n.y * sp, 9, dt);
    this.moveBy(this.vx * dt, this.vy * dt, dungeon);
    this.facing = angleTo(this.x, this.y, tx, ty);
  }

  strafe(dt, dungeon, tx, ty, radius, speedMul = 1) {
    const toTarget = angleTo(this.x, this.y, tx, ty);
    const d = dist(this.x, this.y, tx, ty);
    const radial = (d - radius) * 0.02;
    const tangent = toTarget + this.orbitDir * (PI / 2);

    const mx = Math.cos(tangent) + Math.cos(toTarget) * radial;
    const my = Math.sin(tangent) + Math.sin(toTarget) * radial;
    const n = normalise(mx, my);
    const sp = this.speed * speedMul * this.slowFactor;

    this.vx = damp(this.vx, n.x * sp, 8, dt);
    this.vy = damp(this.vy, n.y * sp, 8, dt);

    const beforeX = this.x, beforeY = this.y;
    this.moveBy(this.vx * dt, this.vy * dt, dungeon);
    if (dist(beforeX, beforeY, this.x, this.y) < Math.abs(sp * dt) * 0.25) {
      this.orbitDir *= -1;
    }
    this.facing = toTarget;
  }

  wander(dt, dungeon) {
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = G.rng.float(1.2, 3.4);
      this.wanderAngle = G.rng.angle();
    }
    const sp = this.speed * 0.32 * this.slowFactor;
    const toHome = dist(this.x, this.y, this.homeX, this.homeY);
    let a = this.wanderAngle;
    if (toHome > 130) a = angleTo(this.x, this.y, this.homeX, this.homeY);

    this.vx = damp(this.vx, Math.cos(a) * sp, 4, dt);
    this.vy = damp(this.vy, Math.sin(a) * sp, 4, dt);
    this.moveBy(this.vx * dt, this.vy * dt, dungeon);
    this.facing = a;
  }

  meleeStrike(player) {
    const a = angleTo(this.x, this.y, player.x, player.y);
    const reach = this.def.attackRange + player.radius;
    if (dist(this.x, this.y, player.x, player.y) <= reach) {
      player.takeDamage(this.damage * this.boldDamage, { angle: a, source: 'melee' });
      player.applyKnockback(a, this.def.knockback || 120);

      if (player.stats.thorns > 0) {
        this.takeDamage(player.stats.thorns, { source: 'thorns', angle: a + PI });
      }
    }
    fxBurst(
      this.x + Math.cos(a) * this.radius,
      this.y + Math.sin(a) * this.radius,
      { count: 8, speed: 180, spread: 1.2, angle: a, colour: this.def.accent, life: 0.3, size: 3.4 }
    );
    Sound.at('swing', this.x);
  }

  shootAt(player, kind, spreadOverride = 0) {
    const a = angleTo(this.x, this.y, player.x, player.y) + G.rng.gauss(0, spreadOverride || 0.06);
    const speedByKind = { bone: 330, arcane: 300, flame: 260, shard: 420, bolt: 520 };
    const p = new Projectile({
      x: this.x + Math.cos(a) * (this.radius + 4),
      y: this.y + Math.sin(a) * (this.radius + 4),
      angle: a,
      speed: speedByKind[kind] || 300,
      dmg: this.damage * this.boldDamage,
      kind,
      friendly: false,
      knockback: this.def.knockback || 60,
      range: this.def.attackRange * 1.5,
      owner: this,
    });
    G.projectiles.push(p);
    Sound.at('shoot', this.x);
    fxBurst(p.x, p.y, { count: 5, speed: 70, spread: 0.6, angle: a, colour: this.def.accent, life: 0.22, size: 2.6 });
  }

  explode(radius, damage) {
    fxExplosion(this.x, this.y, radius, this.def.accent);
    Sound.at('boom', this.x);
    Camera.addShake(16);
    Decals.add(this.x, this.y, radius * 0.7, 'rgba(30,20,14,0.45)', 26);

    const player = G.player;
    if (player && !player.dead) {
      const d = dist(this.x, this.y, player.x, player.y);
      if (d < radius + player.radius) {
        const falloff = 1 - clamp01(d / (radius + player.radius));
        const a = angleTo(this.x, this.y, player.x, player.y);
        player.takeDamage(damage * (0.42 + falloff * 0.58), { angle: a, source: 'blast' });
        player.applyKnockback(a, 340 * falloff);
      }
    }
    for (const e of G.enemies) {
      if (e === this || e.dead) continue;
      const d = dist(this.x, this.y, e.x, e.y);
      if (d < radius + e.radius) {
        const falloff = 1 - clamp01(d / (radius + e.radius));
        e.takeDamage(damage * 0.4 * falloff, { source: 'blast' });
        e.applyKnockback(angleTo(this.x, this.y, e.x, e.y), 260 * falloff);
      }
    }
  }

  takeDamage(amount, opts = {}) {
    if (this.dead) return 0;
    if (this.isBoss && this.invuln > 0) {
      Floats.note(this.x, this.y, 'Warded', PAL.frost);
      return 0;
    }

    const pen = opts.pen || 0;
    const effArmour = Math.max(0, this.armour - pen);
    let dmg = amount * (100 / (100 + effArmour * 5));
    if (this.hasStatus('chill')) dmg *= 1.08;
    if (this.bold) dmg *= 0.68;
    if (this.stagger > 0) dmg *= 1.7;

    if (this.guard > 0 && !opts.ignoreGuard) {
      const chew = opts.heavy ? dmg * 1.6 : dmg * 0.4;
      this.guard = Math.max(0, this.guard - chew);
      this.guardTimer = 2.6;
      if (!opts.heavy) dmg *= 0.42;
      if (this.guard <= 0) {
        this.stagger = 2.0;
        this.applyStatus('stun', 2.0, 1);
        Floats.note(this.x, this.y - this.radius - 6, 'guard broken', PAL.gold);
        Sound.at('crit', this.x);
        Camera.addShake(9);
        HitStop.add(0.09);
        emit({ x: this.x, y: this.y, life: 0.4, size: 8, endSize: this.radius * 5,
               colour: PAL.gold, shape: 'ring', fade: 'sharp', glow: 1.3 });
      } else if (!opts.heavy) {
        Sound.at('block', this.x);
      }
    }

    this.hp -= dmg;
    this.flash = 1;
    G.stats.damage += dmg;

    if (!opts.silent) {
      Floats.damage(this.x, this.y - this.radius, dmg, opts.crit);
      const a = opts.angle !== undefined ? opts.angle : fxRand.angle();
      if (opts.crit) {
        fxCrit(this.x, this.y, a);
        Sound.at('crit', this.x);
      } else {
        fxHit(this.x, this.y, a, this.def.accent);
      }
      fxBlood(this.x, this.y, a, this.def.colour);
    }

    if (this.hp <= 0) this.die(opts);
    return dmg;
  }

  die(opts = {}) {
    if (this.dead) return;
    this.dead = true;
    this.state = 'dead';

    if (this.brain === 'kamikaze') {
      this.explode(this.def.blastRadius || 90, this.damage);
    }

    fxDeath(this.x, this.y, this.def.accent);
    Decals.add(this.x, this.y + 6, this.radius * 1.2, 'rgba(60,20,18,0.3)', 24);
    Sound.at(this.isBoss ? 'boom' : 'enemydie', this.x);

    if (this.isBoss) {
      Camera.addShake(30);
      Flash.fire(this.def.accent, 0.5, 900);
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          fxExplosion(this.x + fxRand.gauss(0, 40), this.y + fxRand.gauss(0, 40), 60, this.def.accent);
          Sound.play('boom');
        }, i * 180);
      }
      dropBossLoot(this.x, this.y, this);
      logLine(`<i>${this.def.name}</i> falls.`);
      G.bossDefeated = true;
      onBossDefeated(this);
    } else {
      dropLoot(this.x, this.y, this);
    }

    G.player.gainXp(this.xpValue);
    G.stats.kills++;
    if (!this.isBoss) {
      G.slain[this.defId] = (G.slain[this.defId] || 0) + 1;
      if (G.slain[this.defId] === 1) toast(`${this.def.name} recorded`, PAL.boneDim);
    }

    const q = G.player && G.player.quirks;
    if (q && q.size) {
      if (q.has('wick')) {
        G.player.ember = Math.min(G.player.maxEmber(), G.player.ember + 4);
      }
      if (q.has('pyre')) {
        G.hazards.push(new Hazard(this.x, this.y, { r: 30, life: 4, dps: 7, kind: 'fire' }));
      }
    }

    G.streak = (G.streakTimer > 0 ? G.streak : 0) + 1;
    G.streakTimer = 3.4;
    if (G.streak >= 2 && G.player && !G.player.dead) {
      const back = Math.min(3 + G.streak * 1.6, 14);
      G.player.ember = Math.min(G.player.maxEmber(), G.player.ember + back);
      Floats.note(G.player.x, G.player.y - 14, `+${Math.round(back)} ember`, PAL.ember);
      if (G.streak === 3 || G.streak === 6 || G.streak === 10) {
        Camera.addShake(1.6);
        Sound.play('levelup');
        toast(`${G.streak} in a row`, PAL.gold);
      }
    }

    if (G.player.bloodrite > 0) {
      const heal = ABILITIES.bloodrite.healPerKill;
      G.player.hp = Math.min(G.player.maxHp(), G.player.hp + heal);
      Floats.heal(G.player.x, G.player.y, heal);
    }
  }

  onBossWake() {
    Sound.play('bosswake');
    Camera.addShake(18);
    Flash.fire(this.def.accent, 0.3, 700);
    logLine(`<i>${this.def.name}</i>, ${this.def.title}`);
    G.bossActive = this;
    sealBossRoom();
  }

  currentPhase() {
    if (!this.isBoss) return null;
    const frac = this.hpFrac;
    let ph = this.def.phases[0];
    for (const p of this.def.phases) {
      if (frac <= p.at) ph = p;
    }
    return ph;
  }
}

function enemyScale(floorNum) {
  const f = floorNum - 1;
  return {
    hp:  1 + f * 0.30 + f * f * 0.014,
    dmg: 1 + f * 0.20,
    xp:  1 + f * 0.16,
  };
}

const BRAINS = {
  swarm(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.meleeStrike(player);
        e.state = 'chase';
        e.attackTimer = e.def.attackCd * G.rng.float(0.8, 1.2);
      }
      return;
    }

    if (d < e.def.attackRange + player.radius && e.attackTimer <= 0) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    const wobble = Math.sin(G.elapsed * 6 + e.bob) * 34;
    const a = angleTo(e.x, e.y, player.x, player.y) + PI / 2;
    e.steerTo(dt, dungeon, player.x + Math.cos(a) * wobble, player.y + Math.sin(a) * wobble, 1);
  },

  chaser(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.meleeStrike(player);
        e.state = 'chase';
        e.attackTimer = e.def.attackCd;
      } else {
        const a = angleTo(e.x, e.y, player.x, player.y);
        e.moveBy(Math.cos(a) * 30 * dt, Math.sin(a) * 30 * dt, dungeon);
      }
      return;
    }

    if (d < e.def.attackRange + player.radius && e.attackTimer <= 0) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    e.steerTo(dt, dungeon, player.x, player.y, 1);
  },

  kiter(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    const pref = e.def.preferredRange || 200;
    const los = dungeon.hasLineOfSight(e.x, e.y, player.x, player.y);

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.shootAt(player, e.def.projectile || 'bone');
        e.state = 'reposition';
        e.stateTime = 0;
        e.attackTimer = e.def.attackCd * G.rng.float(0.85, 1.15);
        e.orbitDir = G.rng.sign();
      }
      e.facing = angleTo(e.x, e.y, player.x, player.y);
      return;
    }

    if (los && e.attackTimer <= 0 && d < e.def.attackRange && Math.abs(d - pref) < pref * 0.7) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    if (!los || d > pref * 1.35) {
      e.steerTo(dt, dungeon, player.x, player.y, 1);
    } else if (d < pref * 0.62) {
      e.steerAway(dt, dungeon, player.x, player.y, 1.1);
    } else {
      e.strafe(dt, dungeon, player.x, player.y, pref, 0.72);
    }
  },

  kamikaze(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      e.telegraph = Math.max(e.telegraph, 0.05);
      const shake = (1 - e.windupTimer / e.def.windup) * 4;
      e.moveBy(fxRand.gauss(0, shake), fxRand.gauss(0, shake), dungeon);
      if (e.windupTimer <= 0) {
        e.explode(e.def.blastRadius, e.damage);
        e.hp = 0;
        e.brain = 'none';
        e.die({ silent: true });
      }
      return;
    }

    if (d < e.def.attackRange + player.radius + 12) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      Sound.at('fire', e.x);
      return;
    }

    e.steerTo(dt, dungeon, player.x, player.y, 1.15);
  },

  charger(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    if (e.charging > 0) {
      e.charging -= dt;
      const sp = e.def.chargeSpeed;
      const before = { x: e.x, y: e.y };
      e.moveBy(Math.cos(e.chargeAngle) * sp * dt, Math.sin(e.chargeAngle) * sp * dt, dungeon);

      fxTrail(e.x, e.y, e.def.accent, 5, 0.3);

      if (dist(before.x, before.y, e.x, e.y) < sp * dt * 0.4) {
        e.charging = 0;
        e.applyStatus('stun', 1.3, 1);
        Camera.addShake(10);
        Sound.at('boom', e.x);
        fxBurst(e.x, e.y, { count: 18, speed: 200, colour: e.def.accent, life: 0.5, size: 4 });
      }

      if (d < e.radius + player.radius + 6) {
        const a = angleTo(e.x, e.y, player.x, player.y);
        player.takeDamage(e.damage * 1.5, { angle: a, source: 'charge' });
        player.applyKnockback(a, 520);
        e.charging = 0;
        Camera.addShake(14);
      }
      return;
    }

    if (e.state === 'special') {
      e.windupTimer -= dt;
      e.telegraph = Math.max(e.telegraph, 0.05);
      e.chargeAngle = angleApproach(e.chargeAngle, angleTo(e.x, e.y, player.x, player.y), 2.2 * dt);
      if (e.windupTimer <= 0) {
        e.charging = 0.85;
        e.state = 'chase';
        e.chargeTimer = e.def.chargeCd;
        Sound.at('roar', e.x);
      }
      return;
    }

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.meleeStrike(player);
        e.state = 'chase';
        e.attackTimer = e.def.attackCd;
      }
      return;
    }

    e.chargeTimer -= dt;
    if (e.chargeTimer <= 0 && d > 120 && d < e.def.chargeRange &&
        dungeon.hasLineOfSight(e.x, e.y, player.x, player.y)) {
      e.state = 'special';
      e.windupTimer = e.def.chargeWindup;
      e.chargeAngle = angleTo(e.x, e.y, player.x, player.y);
      return;
    }

    if (d < e.def.attackRange + player.radius && e.attackTimer <= 0) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    e.steerTo(dt, dungeon, player.x, player.y, 1);
  },

  orbiter(e, dt, dungeon, player, d) {
    if (!e.aggro) {
      e.wander(dt, dungeon);
      return;
    }
    e.target = player;

    if (e.burstLeft > 0) {
      e.burstTimer -= dt;
      if (e.burstTimer <= 0) {
        e.shootAt(player, e.def.projectile || 'arcane', 0.12);
        e.burstLeft--;
        e.burstTimer = e.def.burstGap || 0.14;
        if (e.burstLeft <= 0) e.attackTimer = e.def.attackCd;
      }
      e.strafe(dt, dungeon, player.x, player.y, e.def.orbitRadius, 0.5);
      return;
    }

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      e.facing = angleTo(e.x, e.y, player.x, player.y);
      if (e.windupTimer <= 0) {
        e.burstLeft = e.def.burst || 1;
        e.burstTimer = 0;
        e.state = 'chase';
      }
      return;
    }

    if (e.attackTimer <= 0 && d < e.def.attackRange &&
        dungeon.hasLineOfSight(e.x, e.y, player.x, player.y)) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    e.strafe(dt, dungeon, player.x, player.y, e.def.orbitRadius, 0.85);
  },

  caster(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    const pref = e.def.preferredRange || 240;

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      e.facing = angleTo(e.x, e.y, player.x, player.y);

      if (fxRand.bool(dt * 40)) {
        const a = fxRand.angle();
        const r = 40 + fxRand.float(0, 30);
        emit({
          x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r,
          vx: -Math.cos(a) * 110, vy: -Math.sin(a) * 110,
          life: 0.36, size: 3, endSize: 0, colour: e.def.accent, shape: 'dot', glow: 1, drag: 0.98,
        });
      }

      if (e.windupTimer <= 0) {
        const base = angleTo(e.x, e.y, player.x, player.y);
        for (let i = -1; i <= 1; i++) {
          const p = new Projectile({
            x: e.x + Math.cos(base) * (e.radius + 4),
            y: e.y + Math.sin(base) * (e.radius + 4),
            angle: base + i * 0.22,
            speed: 250,
            dmg: e.damage,
            kind: 'flame',
            friendly: false,
            knockback: 70,
            range: e.def.attackRange,
            leavesFire: true,
            owner: e,
          });
          G.projectiles.push(p);
        }
        Sound.at('fire', e.x);
        e.state = 'reposition';
        e.stateTime = 0;
        e.attackTimer = e.def.attackCd;
      }
      return;
    }

    if (e.attackTimer <= 0 && d < e.def.attackRange &&
        dungeon.hasLineOfSight(e.x, e.y, player.x, player.y)) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    if (d < pref * 0.6)      e.steerAway(dt, dungeon, player.x, player.y, 1.0);
    else if (d > pref * 1.3) e.steerTo(dt, dungeon, player.x, player.y, 0.9);
    else                     e.strafe(dt, dungeon, player.x, player.y, pref, 0.55);
  },

  ambusher(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    e.blinkTimer -= dt;

    if (e.state === 'special') {
      e.windupTimer -= dt;
      e.telegraph = Math.max(e.telegraph, 0.05);
      if (e.windupTimer <= 0) {
        const behind = player.aimAngle + PI + G.rng.gauss(0, 0.5);
        const tx = player.x + Math.cos(behind) * 52;
        const ty = player.y + Math.sin(behind) * 52;
        if (!dungeon.solidAtWorld(tx, ty)) {
          fxBlink(e.x, e.y, tx, ty, e.def.accent);
          e.x = tx; e.y = ty;
        }
        Sound.at('arcane', e.x);
        e.state = 'chase';
        e.blinkTimer = e.def.blinkCd;
        e.attackTimer = 0.12;
      }
      return;
    }

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.meleeStrike(player);
        e.state = 'reposition';
        e.stateTime = 0;
        e.attackTimer = e.def.attackCd;
      }
      return;
    }

    if (e.state === 'reposition' && e.stateTime < 0.7) {
      e.steerAway(dt, dungeon, player.x, player.y, 1.1);
      return;
    }

    if (e.blinkTimer <= 0 && d > 110 && d < e.def.blinkRange) {
      e.state = 'special';
      e.windupTimer = 0.34;
      return;
    }

    if (d < e.def.attackRange + player.radius && e.attackTimer <= 0) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    e.steerTo(dt, dungeon, player.x, player.y, 1);
  },

  summoner(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    e.summonTimer -= dt;
    e.shieldTimer -= dt;
    const pref = e.def.preferredRange || 260;

    e.minions = e.minions.filter(m => !m.dead);

    if (e.state === 'special') {
      e.windupTimer -= dt;
      e.telegraph = Math.max(e.telegraph, 0.05);
      if (fxRand.bool(dt * 30)) {
        const a = fxRand.angle();
        emit({
          x: e.x + Math.cos(a) * 46, y: e.y + Math.sin(a) * 46,
          vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 90,
          life: 0.4, size: 3.4, endSize: 0, colour: e.def.accent, shape: 'dot', glow: 1, drag: 0.97,
        });
      }
      if (e.windupTimer <= 0) {
        e.state = 'chase';
        if (e.pendingMove === 'summon') doSummon(e);
        else if (e.pendingMove === 'shield') doWardenShield(e);
        e.pendingMove = null;
      }
      return;
    }

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      e.facing = angleTo(e.x, e.y, player.x, player.y);
      if (e.windupTimer <= 0) {
        e.shootAt(player, 'arcane', 0.08);
        e.state = 'chase';
        e.attackTimer = e.def.attackCd;
      }
      return;
    }

    if (e.summonTimer <= 0 && e.minions.length < e.def.maxSummons) {
      e.state = 'special';
      e.pendingMove = 'summon';
      e.windupTimer = 0.8;
      e.summonTimer = e.def.summonCd;
      return;
    }

    if (e.shieldTimer <= 0) {
      e.state = 'special';
      e.pendingMove = 'shield';
      e.windupTimer = 0.6;
      e.shieldTimer = e.def.shieldCd;
      return;
    }

    if (e.attackTimer <= 0 && d < e.def.attackRange &&
        dungeon.hasLineOfSight(e.x, e.y, player.x, player.y)) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }

    if (d < pref * 0.75) e.steerAway(dt, dungeon, player.x, player.y, 0.9);
    else if (d > pref * 1.4) e.steerTo(dt, dungeon, player.x, player.y, 0.85);
    else e.strafe(dt, dungeon, player.x, player.y, pref, 0.4);
  },

  gloom(e, dt, dungeon, player, d) {
    if (e.litLevel > 0.34) {
      const burn = (e.litLevel - 0.34) * 54 * dt;
      e.hp -= burn;
      e.flash = Math.max(e.flash, 0.4);
      if (fxRand.bool(dt * 22)) {
        emit({
          x: e.x + fxRand.gauss(0, e.radius), y: e.y + fxRand.gauss(0, e.radius),
          vx: fxRand.gauss(0, 20), vy: -fxRand.float(20, 60),
          life: 0.5, size: 3, endSize: 0, colour: PAL.ember,
          endColour: '#2a3440', shape: 'dot', glow: 1, drag: 0.94,
        });
      }
      if (e.hp <= 0) { e.die(); return; }
    }

    if (!e.aggro) { e.wander(dt, dungeon); return; }
    e.target = player;

    if (e.state === 'attack') {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.meleeStrike(player);
        e.state = 'chase';
        e.attackTimer = e.def.attackCd;
      }
      return;
    }

    if (e.litLevel > 0.3) {
      e.steerAway(dt, dungeon, player.x, player.y, 1.2);
      return;
    }

    if (d < e.def.attackRange + player.radius && e.attackTimer <= 0) {
      e.state = 'attack';
      e.windupTimer = e.def.windup;
      e.telegraph = e.def.windup;
      return;
    }
    e.steerTo(dt, dungeon, player.x, player.y, 1.25);
  },

  snuffer(e, dt, dungeon, player, d) {
    if (!e.aggro) { e.wander(dt, dungeon); return; }

    if (!e.mark || !e.mark.lit) {
      e.mark = null;
      let best = null, bestD = 900;
      for (const b of dungeon.braziers) {
        if (!b.lit) continue;
        const bd = dist(e.x, e.y, b.x, b.y);
        if (bd < bestD) { bestD = bd; best = b; }
      }
      e.mark = best;
    }

    if (e.mark) {
      const md = dist(e.x, e.y, e.mark.x, e.mark.y);
      if (md < 26) {
        e.douseTimer = (e.douseTimer || 0.9) - dt;
        e.telegraph = 0.2;
        if (fxRand.bool(dt * 30)) {
          fxTrail(e.mark.x + fxRand.gauss(0, 8), e.mark.y + fxRand.gauss(0, 8), '#3a4450', 4, 0.4);
        }
        if (e.douseTimer <= 0) {
          e.mark.lit = false;
          dungeon.set(e.mark.tx, e.mark.ty, T.RUBBLE);
          e.douseTimer = 0.9;
          e.mark = null;
          Sound.at('block', e.x);
          logLine('A Snuffer just killed a brazier.', 'bad');
          fxBurst(e.x, e.y, { count: 18, speed: 120, colour: '#2a3440', life: 0.7, size: 5, glow: 0.2 });
        }
        return;
      }
      e.target = null;
      e.steerTo(dt, dungeon, e.mark.x, e.mark.y, 1.3);
      return;
    }

    e.target = player;

    if (d < 40 && e.attackTimer <= 0) {
      e.attackTimer = e.def.attackCd;
      const stolen = Math.min(player.ember, e.def.drain);
      player.ember -= stolen;
      player.takeDamage(e.damage, { angle: angleTo(e.x, e.y, player.x, player.y), source: 'melee' });
      Floats.note(player.x, player.y, `-${Math.round(stolen)} embers`, PAL.ember);
      Sound.at('hurt', e.x);
      return;
    }
    e.steerTo(dt, dungeon, player.x, player.y, 1.3);
  },

  none() {},

  boss(e, dt, dungeon, player, d) {
    if (e.invuln > 0) e.invuln -= dt;
    if (e.introTimer > 0) {
      e.introTimer -= dt;
      e.facing = angleTo(e.x, e.y, player.x, player.y);
      return;
    }

    const phase = e.currentPhase();
    const speedMul = phase.speedMul;

    if (e.currentMove) {
      runBossMove(e, dt, dungeon, player, d, phase);
      return;
    }

    e.moveTimer -= dt;
    if (e.moveTimer <= 0) {
      e.currentMove = G.rng.pick(phase.moves);
      e.moveState = 0;
      e.windupTimer = 0;
      e.stateTime = 0;
      return;
    }

    const pref = e.flying ? 200 : 90;
    if (d > pref * 1.6)      e.steerTo(dt, dungeon, player.x, player.y, speedMul);
    else if (d < pref * 0.6) e.steerAway(dt, dungeon, player.x, player.y, speedMul * 0.8);
    else                     e.strafe(dt, dungeon, player.x, player.y, pref, speedMul * 0.6);
  },
};

function doSummon(e) {
  const count = e.def.summonCount || 2;
  Sound.at('arcane', e.x);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + G.rng.float(0, 1);
    const r = 50 + G.rng.float(0, 26);
    const sx = e.x + Math.cos(a) * r;
    const sy = e.y + Math.sin(a) * r;
    if (G.dungeon.solidAtWorld(sx, sy)) continue;

    const kind = G.rng.pick(e.def.summons);
    const minion = new Enemy(sx, sy, kind);
    minion.aggro = true;
    minion.state = 'chase';
    minion.spawnAnim = 0.3;
    G.enemies.push(minion);
    e.minions.push(minion);

    emit({ x: sx, y: sy, life: 0.5, size: 6, endSize: 70, colour: e.def.accent, shape: 'ring', fade: 'sharp', glow: 1.2 });
    fxBurst(sx, sy, { count: 14, speed: 140, colour: e.def.accent, life: 0.5, size: 3.4 });
  }
}

function doWardenShield(e) {
  Sound.at('shrine', e.x);
  let shielded = 0;
  for (const other of G.enemies) {
    if (other.dead || other === e) continue;
    if (dist(e.x, e.y, other.x, other.y) > 220) continue;
    other.hp = Math.min(other.hpMax, other.hp + (e.def.shieldAmount || 30));
    other.applyStatus('shield', 6, 1);
    emit({ x: other.x, y: other.y, life: 0.5, size: 8, endSize: other.radius * 4, colour: e.def.accent, shape: 'ring', fade: 'sharp', glow: 1 });
    shielded++;
    if (shielded >= 5) break;
  }
  emit({ x: e.x, y: e.y, life: 0.7, size: 12, endSize: 240, colour: e.def.accent, shape: 'ring', fade: 'sharp', glow: 1 });
}

function runBossMove(e, dt, dungeon, player, d, phase) {
  const m = e.currentMove;
  e.stateTime += dt;

  const finish = (cooldown = 1.4) => {
    e.currentMove = null;
    e.moveTimer = cooldown * G.rng.float(0.8, 1.2);
    e.moveState = 0;
    e.telegraph = 0;
  };

  switch (m) {
    case 'toll': {
      if (e.moveState === 0) {
        e.telegraph = 0.9;
        e.windupTimer = 0.9;
        e.moveState = 1;
        Sound.at('shrine', e.x);
      }
      if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.facing += dt * 3;
        if (e.windupTimer <= 0) {
          e.moveState = 2;
          e.stateTime = 0;
          e.ringCount = 0;
          Sound.at('roar', e.x);
          Camera.addShake(14);
        }
      }
      if (e.moveState === 2) {
        if (e.stateTime > 0.28) {
          e.stateTime = 0;
          e.ringCount++;
          spawnShockRing(e.x, e.y, e.def.accent, e.damage * 0.9, 60 + e.ringCount * 30, 300);
          if (e.ringCount >= 3) finish(2.0);
        }
      }
      break;
    }

    case 'summon': {
      if (e.moveState === 0) {
        e.telegraph = 0.7;
        e.windupTimer = 0.7;
        e.moveState = 1;
      } else {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          const kinds = G.floor >= 8 ? ['husk', 'slinger', 'stalker'] : ['rat', 'husk', 'slinger'];
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + G.rng.float(0, 1);
            const r = 90 + G.rng.float(0, 40);
            const sx = e.x + Math.cos(a) * r;
            const sy = e.y + Math.sin(a) * r;
            if (dungeon.solidAtWorld(sx, sy)) continue;
            const minion = new Enemy(sx, sy, G.rng.pick(kinds));
            minion.aggro = true;
            minion.state = 'chase';
            G.enemies.push(minion);
            fxBurst(sx, sy, { count: 12, speed: 140, colour: e.def.accent, life: 0.5, size: 3.4 });
          }
          Sound.at('arcane', e.x);
          finish(3.2);
        }
      }
      break;
    }

    case 'sweep': {
      if (e.moveState === 0) {
        e.telegraph = 0.6;
        e.windupTimer = 0.6;
        e.sweepAngle = angleTo(e.x, e.y, player.x, player.y) - 1.4;
        e.sweepDir = G.rng.sign();
        e.moveState = 1;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.facing = e.sweepAngle;
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; Sound.at('swing', e.x); }
      } else {
        const speed = 3.4;
        e.sweepAngle += e.sweepDir * speed * dt;
        e.facing = e.sweepAngle;
        const reach = 210;
        for (let i = 0; i < 5; i++) {
          const r = 40 + (i / 4) * reach;
          fxTrail(e.x + Math.cos(e.sweepAngle) * r, e.y + Math.sin(e.sweepAngle) * r, e.def.accent, 5, 0.3);
        }
        if (inCone(e.x, e.y, e.sweepAngle, 0.28, reach + player.radius, player.x, player.y)) {
          player.takeDamage(e.damage, { angle: e.sweepAngle, source: 'sweep' });
          player.applyKnockback(e.sweepAngle, 300);
        }
        if (e.stateTime > 0.9) finish(1.6);
      }
      break;
    }

    case 'panic': {
      if (e.moveState === 0) {
        e.telegraph = 0.4;
        e.windupTimer = 0.4;
        e.moveState = 1;
      } else {
        e.windupTimer -= dt;
        e.facing += dt * 8;
        if (e.windupTimer <= 0) {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            const p = new Projectile({
              x: e.x + Math.cos(a) * e.radius, y: e.y + Math.sin(a) * e.radius,
              angle: a, speed: 260, dmg: e.damage * 0.6, kind: 'arcane',
              friendly: false, knockback: 90, range: 500, owner: e,
            });
            G.projectiles.push(p);
          }
          Sound.at('boom', e.x);
          Camera.addShake(12);
          finish(1.2);
        }
      }
      break;
    }

    case 'slam': {
      if (e.moveState === 0) {
        e.telegraph = 0.75;
        e.windupTimer = 0.75;
        e.moveState = 1;
        e.slamX = player.x;
        e.slamY = player.y;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.steerTo(dt, dungeon, e.slamX, e.slamY, phase.speedMul * 1.4);
        if (e.windupTimer <= 0) {
          fxExplosion(e.x, e.y, 130, e.def.accent);
          Camera.addShake(22);
          Sound.at('boom', e.x);
          Decals.add(e.x, e.y, 90, 'rgba(40,18,10,0.45)', 30);
          if (dist(e.x, e.y, player.x, player.y) < 140 + player.radius) {
            const a = angleTo(e.x, e.y, player.x, player.y);
            player.takeDamage(e.damage * 1.3, { angle: a, source: 'slam' });
            player.applyKnockback(a, 460);
          }
          for (let i = 0; i < 3; i++) {
            const a = G.rng.angle();
            G.hazards.push(new Hazard(e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70,
              { r: 46, life: 6, dps: e.damage * 0.4, kind: 'fire' }));
          }
          finish(1.8);
        }
      }
      break;
    }

    case 'spray': {
      if (e.moveState === 0) {
        e.telegraph = 0.55;
        e.windupTimer = 0.55;
        e.sprayAngle = angleTo(e.x, e.y, player.x, player.y);
        e.moveState = 1;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.sprayAngle = angleApproach(e.sprayAngle, angleTo(e.x, e.y, player.x, player.y), 3 * dt);
        e.facing = e.sprayAngle;
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; e.sprayShots = 0; }
      } else {
        if (e.stateTime > 0.09) {
          e.stateTime = 0;
          e.sprayShots++;
          const a = e.sprayAngle + Math.sin(e.sprayShots * 0.7) * 0.5;
          G.projectiles.push(new Projectile({
            x: e.x + Math.cos(a) * e.radius, y: e.y + Math.sin(a) * e.radius,
            angle: a, speed: 300, dmg: e.damage * 0.55, kind: 'flame',
            friendly: false, knockback: 60, range: 600, leavesFire: true, owner: e,
          }));
          Sound.at('fire', e.x);
          if (e.sprayShots >= 14) finish(1.8);
        }
      }
      break;
    }

    case 'charge': {
      if (e.moveState === 0) {
        e.telegraph = 0.7;
        e.windupTimer = 0.7;
        e.chargeAngle = angleTo(e.x, e.y, player.x, player.y);
        e.moveState = 1;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.chargeAngle = angleApproach(e.chargeAngle, angleTo(e.x, e.y, player.x, player.y), 2 * dt);
        e.facing = e.chargeAngle;
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; Sound.at('roar', e.x); }
      } else {
        const sp = 420;
        const before = { x: e.x, y: e.y };
        e.moveBy(Math.cos(e.chargeAngle) * sp * dt, Math.sin(e.chargeAngle) * sp * dt, dungeon);
        fxTrail(e.x, e.y, e.def.accent, 7, 0.35);
        G.hazards.push(new Hazard(e.x, e.y, { r: 30, life: 3.5, dps: e.damage * 0.3, kind: 'fire' }));

        if (d < e.radius + player.radius + 10) {
          const a = angleTo(e.x, e.y, player.x, player.y);
          player.takeDamage(e.damage * 1.4, { angle: a, source: 'charge' });
          player.applyKnockback(a, 560);
          finish(2.0);
        }
        if (dist(before.x, before.y, e.x, e.y) < sp * dt * 0.4 || e.stateTime > 1.5) {
          Camera.addShake(18);
          fxExplosion(e.x, e.y, 90, e.def.accent);
          finish(2.2);
        }
      }
      break;
    }

    case 'eruption': {
      if (e.moveState === 0) {
        e.telegraph = 1.0;
        e.windupTimer = 1.0;
        e.moveState = 1;
        e.eruptSpots = [];
        for (let i = 0; i < 8; i++) {
          const a = G.rng.angle();
          const r = G.rng.float(60, 260);
          e.eruptSpots.push({ x: player.x + Math.cos(a) * r, y: player.y + Math.sin(a) * r, fired: false });
        }
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        for (const s of e.eruptSpots) {
          if (fxRand.bool(dt * 14)) {
            emit({ x: s.x, y: s.y, life: 0.3, size: 40, endSize: 46, colour: e.def.accent, shape: 'ring', fade: 'inout', glow: 0.8 });
          }
        }
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; }
      } else {
        if (e.stateTime > 0.11) {
          e.stateTime = 0;
          const next = e.eruptSpots.find(s => !s.fired);
          if (!next) { finish(2.4); break; }
          next.fired = true;
          fxExplosion(next.x, next.y, 60, e.def.accent);
          G.hazards.push(new Hazard(next.x, next.y, { r: 52, life: 5, dps: e.damage * 0.45, kind: 'fire' }));
          Sound.at('fire', next.x);
          if (dist(next.x, next.y, player.x, player.y) < 70 + player.radius) {
            const a = angleTo(next.x, next.y, player.x, player.y);
            player.takeDamage(e.damage * 0.8, { angle: a, source: 'blast' });
            player.applyKnockback(a, 260);
          }
        }
      }
      break;
    }

    case 'fan': {
      if (e.moveState === 0) {
        e.telegraph = 0.6;
        e.windupTimer = 0.6;
        e.moveState = 1;
      } else {
        e.windupTimer -= dt;
        e.facing = angleTo(e.x, e.y, player.x, player.y);
        if (e.windupTimer <= 0) {
          const base = e.facing;
          for (let i = -4; i <= 4; i++) {
            G.projectiles.push(new Projectile({
              x: e.x + Math.cos(base) * e.radius, y: e.y + Math.sin(base) * e.radius,
              angle: base + i * 0.14, speed: 300, dmg: e.damage * 0.55, kind: 'arcane',
              friendly: false, knockback: 70, range: 700, owner: e,
            }));
          }
          Sound.at('arcane', e.x);
          finish(1.5);
        }
      }
      break;
    }

    case 'ring': {
      if (e.moveState === 0) {
        e.telegraph = 0.7;
        e.windupTimer = 0.7;
        e.moveState = 1;
        e.ringsFired = 0;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        e.facing += dt * 4;
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; }
      } else {
        if (e.stateTime > 0.42) {
          e.stateTime = 0;
          e.ringsFired++;
          const offset = e.ringsFired * 0.24;
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU + offset;
            G.projectiles.push(new Projectile({
              x: e.x + Math.cos(a) * e.radius, y: e.y + Math.sin(a) * e.radius,
              angle: a, speed: 210, dmg: e.damage * 0.5, kind: 'arcane',
              friendly: false, knockback: 60, range: 700, owner: e,
            }));
          }
          Sound.at('arcane', e.x);
          if (e.ringsFired >= 3) finish(2.0);
        }
      }
      break;
    }

    case 'blink': {
      if (e.moveState === 0) {
        e.telegraph = 0.4;
        e.windupTimer = 0.4;
        e.moveState = 1;
      } else {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          const a = G.rng.angle();
          const r = G.rng.float(140, 260);
          const tx = player.x + Math.cos(a) * r;
          const ty = player.y + Math.sin(a) * r;
          if (!dungeon.solidAtWorld(tx, ty)) {
            fxBlink(e.x, e.y, tx, ty, e.def.accent);
            e.x = tx; e.y = ty;
            Sound.at('arcane', e.x);
          }
          finish(0.9);
        }
      }
      break;
    }

    case 'wispcall': {
      if (e.moveState === 0) {
        e.telegraph = 0.8;
        e.windupTimer = 0.8;
        e.moveState = 1;
      } else {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) {
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * TAU + G.rng.float(0, 1);
            const sx = e.x + Math.cos(a) * 80;
            const sy = e.y + Math.sin(a) * 80;
            if (dungeon.solidAtWorld(sx, sy)) continue;
            const w = new Enemy(sx, sy, 'wisp');
            w.aggro = true;
            w.state = 'chase';
            G.enemies.push(w);
            fxBurst(sx, sy, { count: 14, speed: 150, colour: PAL.frost, life: 0.5, size: 3.4 });
          }
          Sound.at('arcane', e.x);
          finish(3.0);
        }
      }
      break;
    }

    case 'nova': {
      if (e.moveState === 0) {
        e.telegraph = 1.2;
        e.windupTimer = 1.2;
        e.moveState = 1;
        Sound.at('bosswake', e.x);
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        const t = 1 - e.windupTimer / 1.2;
        if (fxRand.bool(dt * 60)) {
          const a = fxRand.angle();
          const r = lerp(300, 30, t);
          emit({
            x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r,
            vx: -Math.cos(a) * 260, vy: -Math.sin(a) * 260,
            life: 0.4, size: 4, endSize: 0, colour: e.def.accent, shape: 'dot', glow: 1.2, drag: 0.98,
          });
        }
        if (e.windupTimer <= 0) {
          spawnShockRing(e.x, e.y, e.def.accent, e.damage * 1.6, 40, 420, 340);
          fxExplosion(e.x, e.y, 200, e.def.accent);
          Camera.addShake(28);
          Flash.fire(e.def.accent, 0.4, 500);
          Sound.at('boom', e.x);
          finish(3.2);
        }
      }
      break;
    }

    case 'pulse': {
      if (e.moveState === 0) {
        e.telegraph = 0.6;
        e.windupTimer = 0.6;
        e.moveState = 1;
        e.pulseCount = 0;
      } else if (e.moveState === 1) {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0) { e.moveState = 2; e.stateTime = 0; }
      } else {
        if (e.stateTime > 0.5) {
          e.stateTime = 0;
          e.pulseCount++;
          spawnShockRing(e.x, e.y, e.def.accent, e.damage * 0.85, 50, 340, 260);
          Sound.at('fire', e.x);
          if (e.pulseCount >= 3) finish(2.2);
        }
        e.steerTo(dt, dungeon, player.x, player.y, phase.speedMul * 0.5);
      }
      break;
    }

    default:
      finish(1.2);
  }
}

function spawnShockRing(x, y, colour, damage, startR, endR, speed = 300) {
  G.shockwaves.push({
    x, y, r: startR, endR, speed, damage, colour,
    hit: false, life: (endR - startR) / speed,
  });
  emit({ x, y, life: 0.4, size: startR, endSize: endR * 0.7, colour, shape: 'ring', fade: 'sharp', glow: 1.2 });
}

const PROJ_STYLE = {
  arrow:    { colour: '#cfc3a4', trail: '#8b8578', size: 4,  len: 18, glow: 0.3, shape: 'shaft' },
  bolt:     { colour: '#d9d2c2', trail: '#8b8578', size: 4.5,len: 22, glow: 0.4, shape: 'shaft' },
  bone:     { colour: '#cfc3a4', trail: '#6d6656', size: 5,  len: 12, glow: 0.2, shape: 'chunk' },
  fireball: { colour: '#ff8a3d', trail: '#a5501f', size: 8,  len: 0,  glow: 1.2, shape: 'orb' },
  flame:    { colour: '#ff9a4a', trail: '#7d2c14', size: 7,  len: 0,  glow: 1.1, shape: 'orb' },
  shard:    { colour: '#8fd0ff', trail: '#3f7ea8', size: 5,  len: 14, glow: 0.9, shape: 'shard' },
  arcane:   { colour: '#7ee0d4', trail: '#2d8578', size: 6,  len: 0,  glow: 1.1, shape: 'orb' },
  spirit:   { colour: '#f2c14e', trail: '#a5751f', size: 6,  len: 0,  glow: 1.2, shape: 'orb' },
};

class Projectile {
  constructor(o) {
    this.x = o.x;
    this.y = o.y;
    this.startX = o.x;
    this.startY = o.y;
    this.angle = o.angle;
    this.speed = o.speed || 320;
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.dmg = o.dmg || 10;
    this.crit = !!o.crit;
    this.kind = o.kind || 'arcane';
    this.style = PROJ_STYLE[this.kind] || PROJ_STYLE.arcane;
    this.friendly = !!o.friendly;
    this.pierce = o.pierce || 0;
    this.splash = o.splash || 0;
    this.knockback = o.knockback || 100;
    this.pen = o.pen || 0;
    this.range = o.range || 500;
    this.owner = o.owner || null;
    this.leavesFire = !!o.leavesFire;
    this.homing = o.homing || 0;
    this.gravity = o.gravity || 0;
    this.radius = o.radius || this.style.size * 0.8;
    this.life = o.life || (this.range / this.speed) + 0.1;
    this.dead = false;
    this.hitList = new Set();
    this.trailTimer = 0;
    this.spin = fxRand.float(-14, 14);
    this.rot = this.angle;
  }

  update(dt, dungeon) {
    this.life -= dt;
    if (this.life <= 0) { this.expire(); return; }

    if (this.homing > 0) {
      const target = this.friendly ? nearestEnemy(this.x, this.y, 320) : G.player;
      if (target && !target.dead) {
        const want = angleTo(this.x, this.y, target.x, target.y);
        this.angle = angleApproach(this.angle, want, this.homing * dt);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
      }
    }

    if (this.gravity) this.vy += this.gravity * dt;

    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;

    if (dungeon.solidAtWorld(nx, ny)) {
      this.x = nx; this.y = ny;
      this.impact(null);
      return;
    }

    this.px = this.x;
    this.py = this.y;
    this.x = nx;
    this.y = ny;
    this.rot += this.spin * dt;

    if (dist(this.startX, this.startY, this.x, this.y) > this.range) { this.expire(); return; }

    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.022;
      emit({
        x: this.x + fxRand.gauss(0, 1.6), y: this.y + fxRand.gauss(0, 1.6),
        vx: fxRand.gauss(0, 12), vy: fxRand.gauss(0, 12),
        life: 0.26, size: this.style.size * 0.62, endSize: 0,
        colour: this.style.colour, endColour: this.style.trail,
        shape: 'dot', drag: 0.9, glow: this.style.glow,
      });
    }

    if (this.leavesFire && fxRand.bool(dt * 5)) {
      G.hazards.push(new Hazard(this.x, this.y, { r: 24, life: 2.6, dps: this.dmg * 0.3, kind: 'fire' }));
    }

    this.checkHits();
  }

  // closest approach over the frame, a point test tunnels past small enemies
  sweptDist(tx, ty) {
    const ax = this.px !== undefined ? this.px : this.x;
    const ay = this.py !== undefined ? this.py : this.y;
    const dx = this.x - ax, dy = this.y - ay;
    const len2 = dx * dx + dy * dy;
    if (len2 < 0.0001) return dist(this.x, this.y, tx, ty);
    let t = ((tx - ax) * dx + (ty - ay) * dy) / len2;
    t = clamp01(t);
    return Math.hypot(ax + dx * t - tx, ay + dy * t - ty);
  }

  checkHits() {
    if (this.friendly) {
      for (const e of G.enemies) {
        if (e.dead || this.hitList.has(e)) continue;
        if (this.sweptDist(e.x, e.y) > e.radius + this.radius) continue;
        this.hitList.add(e);

        const dealt = e.takeDamage(this.dmg, {
          crit: this.crit, pen: this.pen, angle: this.angle, source: 'projectile',
        });
        e.applyKnockback(this.angle, this.knockback);
        if (this.owner && this.owner.applyOnHit) this.owner.applyOnHit(e, dealt, this.crit, this.angle);

        if (this.splash > 0) { this.impact(e); return; }
        if (this.pierce <= 0) { this.impact(e); return; }
        this.pierce--;
      }
    } else {
      const p = G.player;
      if (p && !p.dead && !this.hitList.has(p)) {
        if (this.sweptDist(p.x, p.y) <= p.radius + this.radius) {
          this.hitList.add(p);
          p.takeDamage(this.dmg, { angle: this.angle, source: 'projectile' });
          p.applyKnockback(this.angle, this.knockback);
          this.impact(p);
          return;
        }
      }
    }
  }

  impact(target) {
    this.dead = true;
    const s = this.style;

    if (this.splash > 0) {
      fxExplosion(this.x, this.y, this.splash, s.colour);
      Sound.at('boom', this.x);
      Camera.addShake(8);

      const victims = this.friendly ? G.enemies : [G.player];
      for (const v of victims) {
        if (!v || v.dead) continue;
        if (v === target) continue;
        const d = dist(this.x, this.y, v.x, v.y);
        if (d > this.splash + v.radius) continue;
        const falloff = 1 - clamp01(d / (this.splash + v.radius));
        const a = angleTo(this.x, this.y, v.x, v.y);
        v.takeDamage(this.dmg * 0.6 * falloff, { angle: a, source: 'blast' });
        v.applyKnockback(a, this.knockback * falloff);
      }
      if (this.leavesFire || this.kind === 'fireball') {
        G.hazards.push(new Hazard(this.x, this.y, {
          r: this.splash * 0.7, life: 3.4, dps: this.dmg * 0.28, kind: 'fire',
          hostile: !this.friendly,
        }));
      }
    } else {
      fxBurst(this.x, this.y, {
        count: 9, speed: 150, spread: 2.2, angle: this.angle + PI,
        colour: s.colour, endColour: s.trail, life: 0.3, size: 3.2,
      });
      emit({ x: this.x, y: this.y, life: 0.2, size: 4, endSize: 26, colour: s.colour, shape: 'ring', fade: 'sharp', glow: 1 });
      if (!target) Sound.at('block', this.x);
    }
  }

  expire() {
    this.dead = true;
    fxBurst(this.x, this.y, {
      count: 5, speed: 60, colour: this.style.trail, life: 0.3, size: 2.6,
    });
  }
}

function nearestEnemy(x, y, maxDist = Infinity, exclude = null) {
  let best = null, bestD = maxDist;
  for (const e of G.enemies) {
    if (e.dead || e === exclude) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

function enemiesWithin(x, y, radius) {
  const out = [];
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (dist(x, y, e.x, e.y) <= radius + e.radius) out.push(e);
  }
  return out;
}

class ThrownCharge {
  constructor(x, y, angle, kind, power) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.power = power;
    this.startX = x;
    this.startY = y;
    const range = 220;
    this.tx = x + Math.cos(angle) * range;
    this.ty = y + Math.sin(angle) * range;
    this.t = 0;
    this.flightTime = 0.55;
    this.dead = false;
    this.rot = 0;
    this.colour = kind === 'firebomb' ? PAL.ember : kind === 'frostbomb' ? PAL.chill : PAL.boneDim;
  }

  update(dt) {
    this.t += dt / this.flightTime;
    this.rot += dt * 12;

    if (this.t >= 1) { this.detonate(); return; }

    this.x = lerp(this.startX, this.tx, this.t);
    this.y = lerp(this.startY, this.ty, this.t) - Math.sin(this.t * PI) * 46;

    if (fxRand.bool(dt * 30)) fxTrail(this.x, this.y, this.colour, 2.6, 0.28);
  }

  detonate() {
    this.dead = true;
    const landX = this.tx, landY = this.ty;

    switch (this.kind) {
      case 'bomb': {
        const r = 118;
        fxExplosion(landX, landY, r, PAL.ember);
        Sound.at('boom', landX);
        Camera.addShake(18);
        Decals.add(landX, landY, r * 0.6, 'rgba(28,20,14,0.42)', 22);
        for (const e of enemiesWithin(landX, landY, r)) {
          const d = dist(landX, landY, e.x, e.y);
          const falloff = 1 - clamp01(d / (r + e.radius));
          const a = angleTo(landX, landY, e.x, e.y);
          e.takeDamage(this.power * (0.5 + falloff * 0.5), { angle: a, source: 'blast' });
          e.applyKnockback(a, 420 * falloff);
        }
        break;
      }
      case 'firebomb': {
        const r = 96;
        fxExplosion(landX, landY, r, PAL.ember);
        Sound.at('fire', landX);
        Camera.addShake(12);
        G.hazards.push(new Hazard(landX, landY, {
          r: 88, life: 7, dps: this.power * 0.35, kind: 'fire', hostile: false,
        }));
        for (const e of enemiesWithin(landX, landY, r)) {
          const a = angleTo(landX, landY, e.x, e.y);
          e.takeDamage(this.power * 0.6, { angle: a, source: 'blast' });
          e.applyStatus('burn', 5, this.power * 0.2);
        }
        break;
      }
      case 'frostbomb': {
        const r = 130;
        emit({ x: landX, y: landY, life: 0.5, size: 12, endSize: r * 2.2, colour: PAL.chill, shape: 'ring', fade: 'sharp', glow: 1.4 });
        fxBurst(landX, landY, { count: 30, speed: 260, colour: PAL.chill, life: 0.6, size: 4, shape: 'shard' });
        Sound.at('ice', landX);
        Camera.addShake(9);
        G.hazards.push(new Hazard(landX, landY, { r: 90, life: 5, dps: this.power * 0.12, kind: 'ice', hostile: false }));
        for (const e of enemiesWithin(landX, landY, r)) {
          e.takeDamage(this.power * 0.4, { source: 'blast' });
          e.applyStatus('freeze', 2.6, 1);
        }
        break;
      }
    }
  }
}

function throwCharge(x, y, angle, kind, power) {
  G.thrown.push(new ThrownCharge(x, y, angle, kind, power));
  Sound.play('swing');
}

function updateShockwaves(dt) {
  for (let i = G.shockwaves.length - 1; i >= 0; i--) {
    const s = G.shockwaves[i];
    const prevR = s.r;
    s.r += s.speed * dt;

    const p = G.player;
    if (p && !p.dead && !s.hit) {
      const d = dist(s.x, s.y, p.x, p.y);
      if (d >= prevR - p.radius && d <= s.r + p.radius) {
        const a = angleTo(s.x, s.y, p.x, p.y);
        p.takeDamage(s.damage, { angle: a, source: 'shock' });
        p.applyKnockback(a, 320);
        s.hit = true;
      }
    }

    const steps = Math.max(12, Math.floor(s.r / 8));
    for (let k = 0; k < steps; k += 3) {
      if (!fxRand.bool(0.5)) continue;
      const a = (k / steps) * TAU;
      emit({
        x: s.x + Math.cos(a) * s.r, y: s.y + Math.sin(a) * s.r,
        vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
        life: 0.22, size: 4, endSize: 0, colour: s.colour, shape: 'dot', glow: 1,
      });
    }

    if (s.r >= s.endR) G.shockwaves.splice(i, 1);
  }
}

ABILITIES.emberburst.cast = (p, def) => {

  fxExplosion(p.x, p.y, def.radius, PAL.ember);
  Sound.play('boom');
  Camera.addShake(16);
  Flash.fire(PAL.ember, 0.2, 300);
  Decals.add(p.x, p.y, def.radius * 0.6, 'rgba(60,26,12,0.35)', 20);

  for (const e of enemiesWithin(p.x, p.y, def.radius)) {
    const a = angleTo(p.x, p.y, e.x, e.y);
    const d = dist(p.x, p.y, e.x, e.y);
    const falloff = 1 - clamp01(d / (def.radius + e.radius)) * 0.45;
    const dmg = (def.dmg + p.stats.power * 1.4) * (1 + p.stats.damage) * falloff;
    const crit = G.rng.bool(p.stats.critChance);
    e.takeDamage(crit ? dmg * p.stats.critMult : dmg, { crit, pen: p.stats.armourPen, angle: a, source: 'ability' });
    e.applyKnockback(a, def.knockback * falloff);
    e.applyStatus('burn', 4, def.burn);
  }
};

ABILITIES.frostnova.cast = (p, def) => {

  emit({ x: p.x, y: p.y, life: 0.55, size: 14, endSize: def.radius * 2.2, colour: PAL.chill, shape: 'ring', fade: 'sharp', glow: 1.5 });
  fxBurst(p.x, p.y, { count: 40, speed: 320, colour: PAL.chill, life: 0.6, size: 4.5, shape: 'shard' });
  Sound.play('ice');
  Camera.addShake(10);
  Flash.fire(PAL.chill, 0.14, 280);

  for (const e of enemiesWithin(p.x, p.y, def.radius)) {
    const a = angleTo(p.x, p.y, e.x, e.y);
    const dmg = (def.dmg + p.stats.power) * (1 + p.stats.damage);
    e.takeDamage(dmg, { pen: p.stats.armourPen, angle: a, source: 'ability' });
    e.applyKnockback(a, def.knockback);
    e.applyStatus('freeze', def.freeze, 1);
  }
};

ABILITIES.bladestorm.cast = (p, def) => {

  p.bladestorm = def.duration;
  p.bladestormTick = 0;
  Sound.play('swing');
  Floats.note(p.x, p.y, 'Bladestorm', PAL.frost);
  emit({ x: p.x, y: p.y, life: 0.4, size: 10, endSize: def.radius * 2, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1 });
};

ABILITIES.shieldwall.cast = (p, def) => {

  p.shield += def.shield;
  p.shieldMax = Math.max(p.shieldMax, p.shield);
  p.applyStatus('shield', def.duration, 1);
  Sound.play('shrine');
  Floats.note(p.x, p.y, 'Warded', PAL.frost);
  emit({ x: p.x, y: p.y, life: 0.6, size: 12, endSize: 130, colour: PAL.frost, shape: 'ring', fade: 'sharp', glow: 1.3 });
};

ABILITIES.chainbolt.cast = (p, def) => {

  let current = { x: p.x, y: p.y };
  const struck = new Set();
  let jumps = def.jumps + 1;
  let dmg = (def.dmg + p.stats.power * 1.2) * (1 + p.stats.damage);

  while (jumps-- > 0) {
    let target = null, bestD = def.jumpRange;
    for (const e of G.enemies) {
      if (e.dead || struck.has(e)) continue;
      const d = dist(current.x, current.y, e.x, e.y);
      if (d < bestD) { bestD = d; target = e; }
    }
    if (!target) break;
    struck.add(target);

    G.beams.push({
      x1: current.x, y1: current.y, x2: target.x, y2: target.y,
      life: 0.22, maxLife: 0.22, colour: PAL.frost, width: 4, jagged: true,
    });

    const a = angleTo(current.x, current.y, target.x, target.y);
    const crit = G.rng.bool(p.stats.critChance);
    const dealt = target.takeDamage(crit ? dmg * p.stats.critMult : dmg, {
      crit, pen: p.stats.armourPen, angle: a, source: 'ability',
    });
    target.applyKnockback(a, 90);
    p.applyOnHit(target, dealt, crit, a);

    current = { x: target.x, y: target.y };
    dmg *= 0.82;
  }

  if (!struck.size) {
    Floats.note(p.x, p.y, 'Nothing in reach', PAL.boneDim);
  }
  Sound.play('arcane');
  Camera.addShake(6);
};

ABILITIES.bloodrite.cast = (p, def) => {

  const cost = Math.round(p.maxHp() * def.hpCost);
  p.hp = Math.max(1, p.hp - cost);
  p.bloodrite = def.duration;
  Floats.playerDamage(p.x, p.y, cost);
  Floats.note(p.x, p.y - 26, 'Blood Rite', PAL.blood);
  Flash.fire(PAL.blood, 0.24, 400);
  Sound.play('roar');
  fxBurst(p.x, p.y, { count: 26, speed: 200, colour: PAL.blood, life: 0.7, size: 4 });
};

ABILITIES.ashstep.cast = (p, def) => {

  const a = p.aimAngle;
  let tx = p.x, ty = p.y;
  const steps = Math.floor(def.range / 10);
  const br = p.radius * 0.72;
  for (let i = 1; i <= steps; i++) {
    const cx = p.x + Math.cos(a) * i * 10;
    const cy = p.y + Math.sin(a) * i * 10;
    // the body has to fit here, not just the centre point
    if (p.blocked(cx, cy, br, G.dungeon)) break;
    tx = cx; ty = cy;
  }

  fxBlink(p.x, p.y, tx, ty, PAL.ember);
  const pathSteps = Math.floor(dist(p.x, p.y, tx, ty) / 30);
  for (let i = 0; i <= pathSteps; i++) {
    const t = pathSteps ? i / pathSteps : 0;
    G.hazards.push(new Hazard(lerp(p.x, tx, t), lerp(p.y, ty, t), {
      r: 34, life: 3.2, dps: def.trailDmg * 0.4, kind: 'fire', hostile: false,
    }));
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dx = tx - p.x, dy = ty - p.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? clamp01(((e.x - p.x) * dx + (e.y - p.y) * dy) / len2) : 0;
    const px = p.x + dx * t, py = p.y + dy * t;
    if (dist(px, py, e.x, e.y) < 42 + e.radius) {
      e.takeDamage(def.trailDmg * (1 + p.stats.damage), { pen: p.stats.armourPen, angle: a, source: 'ability' });
      e.applyStatus('burn', 3, 5);
      e.applyKnockback(a, 160);
    }
  }

  p.x = tx; p.y = ty;
  p.iframes = Math.max(p.iframes, 0.18);
  Sound.play('dash');
  Camera.addShake(6);
};

ABILITIES.wardcall.cast = (p, def) => {

  for (let i = 0; i < def.count; i++) {
    const a = (i / def.count) * TAU;
    G.allies.push(new Ally(
      p.x + Math.cos(a) * 40,
      p.y + Math.sin(a) * 40,
      def.duration
    ));
  }
  Sound.play('shrine');
  Floats.note(p.x, p.y, 'Wardcall', PAL.gold);
};

function castAbility(p, id, def) {
  const fn = ABILITIES[id] && ABILITIES[id].cast;
  if (fn) fn(p, def);
}

class Ally extends Entity {
  constructor(x, y, life) {
    super(x, y, 9);
    this.life = life;
    this.flying = true;
    this.shootTimer = fxRand.float(0.3, 1.0);
    this.orbitAngle = fxRand.angle();
    this.dead = false;
    this.damage = 16 + G.floor * 3;
  }

  update(dt, dungeon, player) {
    this.updateCommon(dt);
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      fxBurst(this.x, this.y, { count: 14, speed: 120, colour: PAL.gold, life: 0.5, size: 3 });
      return;
    }

    this.orbitAngle += dt * 1.5;
    const tx = player.x + Math.cos(this.orbitAngle) * 58;
    const ty = player.y + Math.sin(this.orbitAngle) * 58;
    this.x = damp(this.x, tx, 5, dt);
    this.y = damp(this.y, ty, 5, dt);

    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      const target = nearestEnemy(this.x, this.y, 320);
      if (target) {
        this.shootTimer = 0.9;
        const a = angleTo(this.x, this.y, target.x, target.y);
        G.projectiles.push(new Projectile({
          x: this.x, y: this.y, angle: a, speed: 380,
          dmg: this.damage, kind: 'spirit', friendly: true,
          knockback: 60, range: 400, homing: 3.4, owner: null,
        }));
        Sound.at('arcane', this.x);
      } else {
        this.shootTimer = 0.3;
      }
    }

    if (fxRand.bool(dt * 20)) fxTrail(this.x, this.y, PAL.gold, 2.4, 0.35);
  }
}

function updateBeams(dt) {
  for (let i = G.beams.length - 1; i >= 0; i--) {
    G.beams[i].life -= dt;
    if (G.beams[i].life <= 0) G.beams.splice(i, 1);
  }
}

function grantRandomAbility(p) {
  const missing = ABILITY_POOL.filter(id => !p.abilities.includes(id));
  if (!missing.length) {
    Floats.note(p.x, p.y, 'Nothing left to learn', PAL.boneDim);
    return null;
  }
  const id = G.rng.pick(missing);
  if (p.abilities.length < 4) {
    p.abilities.push(id);
  } else {
    p.abilities[3] = id;
  }
  buildAbilityRack();
  logLine(`Learned <b>${ABILITIES[id].name}</b>.`);
  Sound.play('levelup');
  return id;
}
