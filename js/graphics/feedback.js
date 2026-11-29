// Translates game events into sound and visual feedback.
window.OCC = window.OCC || {};

// Sound "power" picks how heavy each weapon sounds (see audio/sfx.js fire/enemyHit).
const WEAPON_SOUND_POWER = { laser: 0, railgun: 3, missile: 2, interceptors: 1, disruptor: 1 };
const SHIELDED_SOUND_THRESHOLD = 0.5;
const SYSTEM_POP_X = 180;
const SYSTEM_ROW_INDEX = { laser: 0, missile: 1, interceptor: 2 };

OCC.systemRowY = function systemRowY(systemId) {
  return OCC.LAYOUT.systemRowsY + SYSTEM_ROW_INDEX[systemId] * OCC.LAYOUT.systemRowHeight + 20;
};

function onPlayerFire(event, game) {
  const { config, effects, sfx } = game;
  const style = OCC.THEME.weaponShots[event.weaponId];
  const soundPower = WEAPON_SOUND_POWER[event.weaponId];
  const from = OCC.LAYOUT.playerOrigin;
  const to = { x: OCC.LAYOUT.enemyTarget.x + (Math.random() - 0.5) * 300, y: OCC.LAYOUT.enemyTarget.y };
  sfx.fire(soundPower);
  OCC.addShot(effects, {
    from, to, color: style.color, width: style.width, travelSeconds: config.feel.shotTravelSeconds,
    onArrive: () => {
      sfx.enemyHit(soundPower, false);
      OCC.addShake(effects, config.feel.shakeByWeapon[event.weaponId] * (event.isSystemHit ? 1.5 : 1));
      OCC.addBurst(effects, { x: to.x, y: to.y, color: style.color, count: 16, speed: 600 });
      OCC.addPop(effects, { x: to.x, y: to.y + 60, text: OCC.formatNumber(event.hullDamage), color: OCC.THEME.palette.white, size: style.popSize });
      if (event.isSystemHit) OCC.addPop(effects, { x: to.x, y: to.y + 110, text: 'SYSTEM HIT', color: OCC.THEME.palette.exposed, size: 32 });
      game.displayEnemyHullTarget = event.hullAfter;
    },
  });
}

function onMissileImpact(event, game) {
  const { config, effects, sfx } = game;
  const x = OCC.missileLaneX(event.lane);
  if (event.owner === 'player') {
    sfx.enemyHit(2, false);
    OCC.addShake(effects, config.feel.shakeByWeapon.missile);
    OCC.addBurst(effects, { x, y: 100, color: OCC.THEME.units.playerMissile, count: 30, speed: 800 });
    OCC.addPop(effects, { x, y: 160, text: OCC.formatNumber(event.hullDamage), color: OCC.THEME.palette.white, size: OCC.THEME.weaponShots.missile.popSize });
    game.displayEnemyHullTarget = event.hullAfter;
    return;
  }
  const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
  sfx.playerHit(isShielded);
  OCC.addShake(effects, config.feel.shakeOnSmallHit * 1.5);
  OCC.addBurst(effects, { x, y: 1090, color: OCC.THEME.units.enemy, count: 24, speed: 600 });
  OCC.addPop(effects, { x, y: 1040, text: `-${OCC.formatNumber(event.damage)}`, color: OCC.THEME.palette.danger, size: 44 });
  OCC.addFlash(effects, OCC.THEME.palette.dangerFlash, 0.2);
  game.displayPlayerHullTarget = event.hullAfter;
}

function onEnemyLaserHit(event, game) {
  const { config, effects, sfx } = game;
  const from = { x: 360, y: OCC.systemRowY('laser') };
  const to = OCC.LAYOUT.playerOrigin;
  OCC.addShot(effects, {
    from, to, color: OCC.THEME.enemySystems.laser, width: 30, travelSeconds: 0.12,
    onArrive: () => {
      const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
      sfx.playerHit(isShielded);
      OCC.addShake(effects, config.feel.shakeOnPlayerHit);
      OCC.addBurst(effects, { x: to.x, y: to.y, color: OCC.THEME.enemySystems.laser, count: 40, speed: 700 });
      OCC.addPop(effects, { x: to.x, y: to.y - 70, text: `-${OCC.formatNumber(event.damage)}`, color: OCC.THEME.palette.danger, size: 66 });
      OCC.addPop(effects, { x: to.x + 150, y: to.y - 20, text: `shield ${OCC.formatNumber(event.prevented)}`, color: OCC.THEME.shield.laser, size: 28 });
      OCC.addFlash(effects, OCC.THEME.palette.dangerFlash, 0.4);
      game.displayPlayerHullTarget = event.hullAfter;
    },
  });
}

function targetPosition(event, previousCombat) {
  if (event.targetKind === 'drone') return OCC.dronePosition(previousCombat, event.targetId);
  if (event.targetKind === 'disruptor') return { x: event.x, y: event.y };
  if (event.targetKind === 'missile') {
    const missile = previousCombat.missiles.find((candidate) => candidate.id === event.targetId);
    return missile ? OCC.missilePosition(missile) : null;
  }
  return event.owner === 'player' ? OCC.LAYOUT.enemyTarget : OCC.LAYOUT.playerOrigin;
}

function onDroneShot(event, game, previousCombat) {
  const from = OCC.dronePosition(previousCombat, event.droneId);
  const to = targetPosition(event, previousCombat);
  if (!from || !to) return;
  const color = OCC.THEME.units[event.owner];
  game.sfx.droneShot();
  OCC.addShot(game.effects, { from, to, color, width: 4, travelSeconds: 0.08, onArrive: () => {} });
  if (event.isShooterDestroyed) {
    OCC.addBurst(game.effects, { x: from.x, y: from.y, color, count: 18, speed: 450 });
    OCC.addPop(game.effects, { x: from.x, y: from.y - 24, text: 'DRONE LOST', color: OCC.THEME.palette.danger, size: 26 });
  }
  if (event.targetKind !== 'hull') {
    OCC.addBurst(game.effects, { x: to.x, y: to.y, color, count: 14, speed: 400 });
    const text = { missile: 'SHOT DOWN', drone: 'DRONE DOWN', disruptor: 'DISRUPTOR DOWN' }[event.targetKind];
    OCC.addPop(game.effects, { x: to.x, y: to.y - 20, text, color, size: 24 });
    return;
  }
  if (event.owner === 'player') game.displayEnemyHullTarget = event.hullAfter;
  else game.displayPlayerHullTarget = event.hullAfter;
}

// Handlers keyed by event type. feedback-player.js adds the player-action handlers to this table.
OCC.FEEDBACK_HANDLERS = {
  playerFire: onPlayerFire,
  missileImpact: onMissileImpact,
  enemyLaserHit: onEnemyLaserHit,
  droneShot: onDroneShot,
  missileLaunched: (event, game) => game.sfx.telegraph(), // only the enemy launches missiles this way
  dronesDeployed: (event, game) => game.sfx.enemySwap(), // enemy interceptor bay
  systemDamaged: (event, game) => {
    OCC.addPop(game.effects, { x: SYSTEM_POP_X, y: OCC.systemRowY(event.systemId), text: `SYS ${OCC.formatNumber(event.damage)}`, color: OCC.THEME.palette.exposed, size: 30 });
  },
  systemDestroyed: (event, game) => {
    game.sfx.enemyHit(3, false);
    OCC.addShake(game.effects, 0.5);
    OCC.addFlash(game.effects, OCC.THEME.palette.exposed, 0.25);
    OCC.addPop(game.effects, { x: 360, y: OCC.systemRowY(event.systemId), text: `${game.config.enemy.systems[event.systemId].name} OFFLINE`, color: OCC.THEME.palette.exposed, size: 34 });
  },
  systemRebooted: (event, game) => {
    game.sfx.enemySwap();
    OCC.addPop(game.effects, { x: 360, y: OCC.systemRowY(event.systemId), text: 'REBOOTED', color: OCC.THEME.palette.textDim, size: 26 });
  },
  exposedSwap: (event, game) => game.sfx.enemySwap(),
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
    game.effects.slotPunch = 0.5;
  });
};
