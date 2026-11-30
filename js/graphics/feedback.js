// Translates combat and navigation events into sound and juicy Tactical Vector visual feedback.
(() => {
  window.OCC = window.OCC || {};

  const WEAPON_SOUND_POWER = { laser: 0, railgun: 3, missile: 2, interceptors: 1, disruptor: 1 };
  const SHIELDED_SOUND_THRESHOLD = 0.5;

  function onPlayerFire(event, game) {
    const { config, effects, sfx } = game;
    const style = OCC.THEME.weaponShots[event.weaponId];
    const soundPower = WEAPON_SOUND_POWER[event.weaponId];
    const from = OCC.weaponOrigin(event.weaponId);
    const to = OCC.enemyImpactPoint();

    sfx.fire(soundPower);
    effects.playerRecoil = Math.min(1, effects.playerRecoil + (event.weaponId === 'railgun' ? 0.65 : 0.35));
    OCC.addBurst(effects, { x: from.x, y: from.y, color: style.color, count: 10, speed: 380, isSpark: true, angle: -Math.PI / 2, spread: 0.9 });
    OCC.addBeam(effects, {
      from, to, color: style.color,
      width: event.weaponId === 'railgun' ? 22 : 14,
      life: event.weaponId === 'railgun' ? 0.34 : 0.24,
      style: event.weaponId,
    });

    OCC.addShot(effects, {
      from, to, color: style.color, width: style.width, travelSeconds: config.feel.shotTravelSeconds,
      onArrive: () => {
        sfx.enemyHit(soundPower, false);
        effects.enemyHitFlash = 1;
        effects.enemyRecoil = Math.min(1, effects.enemyRecoil + (event.weaponId === 'railgun' ? 0.85 : 0.45));
        OCC.addShake(effects, config.feel.shakeByWeapon[event.weaponId] * (event.isSystemHit ? 1.5 : 1));
        OCC.addBurst(effects, { x: to.x, y: to.y, color: style.color, count: 22, speed: 650, isSpark: true });
        OCC.addRing(effects, {
          x: to.x, y: to.y,
          maxRadius: event.weaponId === 'railgun' ? 110 : 75,
          color: style.color, width: 6, life: 0.38,
        });
        OCC.popNumber(effects, {
          x: to.x, y: to.y + 42, text: OCC.formatNumber(event.hullDamage), meaning: 'dealt',
          importance: event.hullDamage >= OCC.THEME.numbers.bigHitDamage ? 'major' : 'normal', icon: event.weaponId,
        });
        if (event.isSystemHit) {
          OCC.popNumber(effects, { x: to.x, y: to.y + 92, text: 'SYSTEM HIT', meaning: 'dealt', importance: 'normal', icon: 'exposed' });
        }
        game.displayEnemyHullTarget = event.hullAfter;
      },
    });
  }

  function onMissileImpact(event, game) {
    const { config, effects, sfx } = game;
    const impact = event.owner === 'player'
      ? { x: OCC.missileLaneX(event.lane), y: 205 }
      : { x: OCC.missileLaneX(event.lane), y: 515 };

    if (event.owner === 'player') {
      sfx.enemyHit(2, false);
      effects.enemyHitFlash = 0.85;
      effects.enemyRecoil = Math.min(1, effects.enemyRecoil + 0.6);
      OCC.addShake(effects, config.feel.shakeByWeapon.missile);
      OCC.addBurst(effects, { x: impact.x, y: impact.y, color: OCC.THEME.units.playerMissile, count: 32, speed: 820, isSpark: true });
      OCC.addRing(effects, { x: impact.x, y: impact.y, maxRadius: 96, color: OCC.THEME.units.playerMissile, width: 7, life: 0.42 });
      OCC.popNumber(effects, {
        x: impact.x, y: impact.y + 52, text: OCC.formatNumber(event.hullDamage), meaning: 'dealt',
        importance: event.hullDamage >= OCC.THEME.numbers.bigHitDamage ? 'major' : 'normal', icon: 'missile',
      });
      game.displayEnemyHullTarget = event.hullAfter;
      return;
    }

    const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
    sfx.playerHit(isShielded);
    effects.playerHitFlash = 0.7;
    effects.playerRecoil = Math.min(1, effects.playerRecoil + 0.5);
    if (event.prevented > 0) effects.shieldPulse = 0.85;
    OCC.addShake(effects, config.feel.shakeOnSmallHit * 1.5);
    OCC.addBurst(effects, { x: impact.x, y: impact.y, color: OCC.THEME.units.enemy, count: 26, speed: 620, isSpark: true });
    OCC.addRing(effects, { x: impact.x, y: impact.y, maxRadius: 72, color: OCC.THEME.palette.danger, width: 5, life: 0.35 });
    OCC.popNumber(effects, { x: impact.x, y: impact.y - 36, text: `-${OCC.formatNumber(event.damage)}`, meaning: 'taken', importance: 'normal', icon: 'warning' });
    OCC.addFlash(effects, OCC.THEME.palette.dangerFlash, 0.2);
    game.displayPlayerHullTarget = event.hullAfter;
  }

  function onEnemyLaserHit(event, game) {
    const { config, effects, sfx } = game;
    const from = OCC.systemPoint('laser');
    const to = OCC.playerImpactPoint();

    OCC.addBeam(effects, { from, to, color: OCC.THEME.enemySystems.laser, width: 32, life: 0.36, style: 'enemyLaser' });
    OCC.addShot(effects, {
      from, to, color: OCC.THEME.enemySystems.laser, width: 28, travelSeconds: 0.12,
      onArrive: () => {
        const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
        sfx.playerHit(isShielded);
        effects.playerHitFlash = 1;
        effects.playerRecoil = 1;
        if (event.prevented > 0) effects.shieldPulse = 1;
        OCC.addShake(effects, config.feel.shakeOnPlayerHit);
        OCC.addBurst(effects, { x: to.x, y: to.y, color: OCC.THEME.enemySystems.laser, count: 44, speed: 740, isSpark: true });
        OCC.addRing(effects, { x: to.x, y: to.y, maxRadius: 130, color: OCC.THEME.enemySystems.laser, width: 8, life: 0.45 });
        OCC.popNumber(effects, {
          x: to.x, y: to.y - 54, text: event.damage > 0 ? `-${OCC.formatNumber(event.damage)}` : 'BLOCKED',
          meaning: event.damage > 0 ? 'taken' : 'gain', importance: 'major', icon: event.damage > 0 ? 'laser' : 'shield',
        });
        if (event.prevented > 0 && event.damage > 0) {
          OCC.popNumber(effects, { x: to.x + 135, y: to.y - 12, text: `BLOCKED ${OCC.formatNumber(event.prevented)}`, meaning: 'gain', importance: 'minor', icon: 'shield' });
        }
        OCC.addFlash(effects, OCC.THEME.palette.dangerFlash, 0.38);
        game.displayPlayerHullTarget = event.hullAfter;
      },
    });
  }

  function targetPosition(event, previousCombat) {
    if (event.targetKind === 'drone') {
      return OCC.projectWorldPoint(OCC.dronePosition(previousCombat, event.targetId));
    }
    if (event.targetKind === 'disruptor') {
      const targetDisruptor = previousCombat.disruptors.find((d) => d.id === event.targetId);
      if (targetDisruptor && targetDisruptor.systemId) {
        return OCC.systemPoint(targetDisruptor.systemId);
      }
      return OCC.projectWorldPoint({ x: event.x, y: event.y });
    }
    if (event.targetKind === 'missile') {
      const missile = previousCombat.missiles.find((candidate) => candidate.id === event.targetId);
      return missile ? OCC.projectWorldPoint(OCC.missilePosition(missile)) : null;
    }
    return event.owner === 'player' ? OCC.enemyImpactPoint() : OCC.playerImpactPoint();
  }

  function onDroneShot(event, game, previousCombat) {
    const rawFrom = OCC.dronePosition(previousCombat, event.droneId);
    const from = OCC.projectWorldPoint(rawFrom);
    const to = targetPosition(event, previousCombat);
    if (!from || !to) return;
    const color = OCC.THEME.units[event.owner];
    game.sfx.droneShot();
    OCC.addShot(game.effects, { from, to, color, width: 4, travelSeconds: 0.08, onArrive: () => {} });
    if (event.isShooterDestroyed) {
      OCC.addBurst(game.effects, { x: from.x, y: from.y, color, count: 18, speed: 450, isSpark: true });
      OCC.addRing(game.effects, { x: from.x, y: from.y, maxRadius: 48, color: OCC.THEME.palette.danger, width: 4, life: 0.3 });
      OCC.popNumber(game.effects, { x: from.x, y: from.y - 20, text: 'DRONE LOST', meaning: 'taken', importance: 'minor', icon: 'drone' });
    }
    if (event.targetKind !== 'hull') {
      OCC.addBurst(game.effects, { x: to.x, y: to.y, color, count: 14, speed: 400, isSpark: true });
      OCC.addRing(game.effects, { x: to.x, y: to.y, maxRadius: 42, color, width: 3, life: 0.28 });
      const text = { missile: 'SHOT DOWN', drone: 'DRONE DOWN', disruptor: 'ECM DOWN' }[event.targetKind];
      // Drone duels are routine noise: small and faint, colored by whose drone scored.
      OCC.popNumber(game.effects, { x: to.x, y: to.y - 18, text, meaning: event.owner === 'player' ? 'dealt' : 'taken', importance: 'faint' });
      return;
    }
    if (event.owner === 'player') {
      game.effects.enemyHitFlash = Math.max(game.effects.enemyHitFlash, 0.25);
      game.displayEnemyHullTarget = event.hullAfter;
    } else {
      game.effects.playerHitFlash = Math.max(game.effects.playerHitFlash, 0.25);
      game.displayPlayerHullTarget = event.hullAfter;
    }
  }

  OCC.FEEDBACK_HANDLERS = {
    playerFire: onPlayerFire,
    missileImpact: onMissileImpact,
    enemyLaserHit: onEnemyLaserHit,
    droneShot: onDroneShot,
    missileLaunched: (event, game) => {
      game.sfx.telegraph();
      const pt = OCC.systemPoint('missile');
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 55, color: OCC.THEME.enemySystems.missile, width: 4, life: 0.35 });
    },
    dronesDeployed: (event, game) => {
      game.sfx.enemySwap();
      const pt = OCC.systemPoint('interceptor');
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 55, color: OCC.THEME.enemySystems.interceptor, width: 4, life: 0.35 });
    },
    systemDamaged: (event, game) => {
      const pt = OCC.systemPoint(event.systemId);
      game.effects.systemHitFlash[event.systemId] = 1;
      OCC.addBurst(game.effects, { x: pt.x, y: pt.y, color: OCC.THEME.palette.exposed, count: 14, speed: 420, isSpark: true });
      OCC.popNumber(game.effects, { x: pt.x, y: pt.y + 18, text: `SYS ${OCC.formatNumber(event.damage)}`, meaning: 'dealt', importance: 'minor', icon: 'exposed' });
    },
    systemDestroyed: (event, game) => {
      const pt = OCC.systemPoint(event.systemId);
      game.sfx.enemyHit(3, false);
      game.effects.systemHitFlash[event.systemId] = 1;
      OCC.addShake(game.effects, 0.55);
      OCC.addFlash(game.effects, OCC.THEME.palette.exposed, 0.25);
      OCC.addBurst(game.effects, { x: pt.x, y: pt.y, color: OCC.THEME.palette.exposed, count: 32, speed: 620, isSpark: true });
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 95, color: OCC.THEME.palette.exposed, width: 6, life: 0.48 });
      OCC.popNumber(game.effects, { x: pt.x, y: pt.y, text: `${game.config.enemy.systems[event.systemId].name} OFFLINE`, meaning: 'dealt', importance: 'major', icon: 'offline' });
    },
    systemRebooted: (event, game) => {
      const pt = OCC.systemPoint(event.systemId);
      game.sfx.enemySwap();
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 56, color: OCC.THEME.enemySystems[event.systemId], width: 3, life: 0.36 });
      OCC.popNumber(game.effects, { x: pt.x, y: pt.y, text: 'REBOOTED', meaning: 'info', importance: 'minor' });
    },
    enemyOnline: (event, game) => {
      game.sfx.telegraph();
      OCC.ENEMY_SYSTEMS.forEach((systemId) => {
        const pt = OCC.systemPoint(systemId);
        OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 70, color: OCC.THEME.enemySystems[systemId], width: 4, life: 0.5 });
      });
      OCC.popNumber(game.effects, { x: 360, y: 300, text: 'ENEMY SYSTEMS ONLINE', meaning: 'taken', importance: 'normal', icon: 'warning' });
    },
    exposedSwap: (event, game) => {
      game.sfx.enemySwap();
      const pt = OCC.systemPoint(event.systemId);
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 68, color: OCC.THEME.palette.exposed, width: 4, life: 0.35 });
    },
    countdownTick: (event, game) => {
      const isUrgent = event.secondsLeft <= game.config.feel.lowCountdownSeconds;
      game.sfx.countdownBeep(isUrgent);
      if (isUrgent) game.effects.wheelPunch = 1;
    },
    won: (event, game) => game.sfx.win(),
    lost: (event, game) => game.sfx.lose(),
  };

  OCC.playCombatFeedback = function playCombatFeedback(events, game, previousCombat) {
    events.forEach((event) => {
      const handler = OCC.FEEDBACK_HANDLERS[event.type];
      if (!handler) throw new Error(`No feedback handler for combat event "${event.type}"`);
      handler(event, game, previousCombat);
    });
  };

  OCC.playNavFeedback = function playNavFeedback(events, game) {
    const laser = game.combat.enemy.systems.laser;
    const isTense = OCC.isSystemOnline(laser) && laser.chargeTimer <= game.config.feel.lowCountdownSeconds;
    const layout = OCC.wheelLayout(game.wheels[game.nav.wheelId], game.combat, game.config);
    events.forEach((event) => {
      if (event !== 'step') return;
      game.sfx.tick(OCC.segmentAt(layout, game.nav.position).index, isTense);
      game.effects.slotPunch = 0.55;
      game.effects.detentFlash = 1;
      game.effects.detentAngle = -Math.PI / 2 + game.nav.position * Math.PI * 2;
    });
  };
})();
