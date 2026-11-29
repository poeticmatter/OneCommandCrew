// Translates game events into sound and visual feedback.
window.OCC = window.OCC || {};

// Sound "power" picks how heavy each weapon sounds (see audio/sfx.js fire/enemyHit).
const WEAPON_SOUND_POWER = { laser: 0, railgun: 3, missile: 2, interceptors: 1 };
const SHIELDED_SOUND_THRESHOLD = 0.5;
const SYSTEM_POP_X = 180;
const SYSTEM_ROW_INDEX = { laser: 0, missile: 1, interceptor: 2 };

function systemRowY(systemId) {
  return OCC.LAYOUT.systemRowsY + SYSTEM_ROW_INDEX[systemId] * OCC.LAYOUT.systemRowHeight + 20;
}

function popPerfect(game, x, y) {
  game.sfx.perfect();
  OCC.addPop(game.effects, { x, y, text: 'PERFECT ×2', color: OCC.THEME.palette.white, size: 36 });
  OCC.addFlash(game.effects, OCC.THEME.palette.white, 0.12);
}

function onPlayerFire(event, game) {
  const { config, effects, sfx } = game;
  const style = OCC.THEME.weaponShots[event.weaponId];
  const soundPower = WEAPON_SOUND_POWER[event.weaponId];
  const from = OCC.LAYOUT.playerOrigin;
  const to = { x: OCC.LAYOUT.enemyTarget.x + (Math.random() - 0.5) * 300, y: OCC.LAYOUT.enemyTarget.y };
  sfx.fire(soundPower);
  if (event.isSweetSpot) popPerfect(game, 360, 900);
  OCC.addShot(effects, {
    from, to, color: style.color, width: style.width, travelSeconds: config.feel.shotTravelSeconds,
    onArrive: () => {
      sfx.enemyHit(soundPower, false);
      OCC.addShake(effects, config.feel.shakeByWeapon[event.weaponId] * (event.isSweetSpot ? 1.5 : 1));
      OCC.addBurst(effects, { x: to.x, y: to.y, color: style.color, count: 16, speed: 600 });
      OCC.addPop(effects, { x: to.x, y: to.y + 60, text: OCC.formatNumber(event.hullDamage), color: OCC.THEME.palette.white, size: style.popSize });
      game.displayEnemyHullTarget = event.hullAfter;
    },
  });
}

function onMissileImpact(event, game) {
  const { config, effects, sfx } = game;
  const x = OCC.missileLaneX(event.lane);
  if (event.owner === 'player') {
    sfx.enemyHit(2, false);
    OCC.addShake(effects, config.feel.shakeByWeapon.missile * (event.isSweetSpot ? 1.5 : 1));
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
  const from = { x: 360, y: systemRowY('laser') };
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
  if (event.targetKind !== 'hull') {
    OCC.addBurst(game.effects, { x: to.x, y: to.y, color, count: 14, speed: 400 });
    const text = event.targetKind === 'missile' ? 'SHOT DOWN' : 'DRONE DOWN';
    OCC.addPop(game.effects, { x: to.x, y: to.y - 20, text, color, size: 24 });
    return;
  }
  if (event.owner === 'player') game.displayEnemyHullTarget = event.hullAfter;
  else game.displayPlayerHullTarget = event.hullAfter;
}

const COMBAT_EVENT_HANDLERS = {
  playerFire: onPlayerFire,
  missileImpact: onMissileImpact,
  enemyLaserHit: onEnemyLaserHit,
  droneShot: onDroneShot,
  missileLaunched: (event, game) => {
    if (event.owner === 'player') {
      game.sfx.fire(WEAPON_SOUND_POWER.missile);
      if (event.isSweetSpot) popPerfect(game, 360, 900);
    } else {
      game.sfx.telegraph();
    }
  },
  dronesDeployed: (event, game) => {
    if (event.owner === 'enemy') {
      game.sfx.enemySwap();
      return;
    }
    game.sfx.defenseUp();
    if (event.isSweetSpot) popPerfect(game, 360, 900);
    const text = event.count > 0 ? `+${event.count} DRONE${event.count > 1 ? 'S' : ''}` : 'DRONES FULL';
    OCC.addPop(game.effects, { x: 360, y: OCC.WORLD.playerDroneY - 30, text, color: OCC.THEME.units.player, size: 32 });
  },
  fireFailed: (event, game) => {
    game.sfx.dud();
    OCC.addPop(game.effects, { x: 360, y: 900, text: 'NO AMMO', color: OCC.THEME.palette.neutral, size: 40 });
  },
  systemDamaged: (event, game) => {
    OCC.addPop(game.effects, { x: SYSTEM_POP_X, y: systemRowY(event.systemId), text: `SYS ${OCC.formatNumber(event.damage)}`, color: OCC.THEME.palette.exposed, size: 30 });
  },
  systemDestroyed: (event, game) => {
    game.sfx.enemyHit(3, false);
    OCC.addShake(game.effects, 0.5);
    OCC.addFlash(game.effects, OCC.THEME.palette.exposed, 0.25);
    OCC.addPop(game.effects, { x: 360, y: systemRowY(event.systemId), text: `${game.config.enemy.systems[event.systemId].name} OFFLINE`, color: OCC.THEME.palette.exposed, size: 34 });
  },
  systemRebooted: (event, game) => {
    game.sfx.enemySwap();
    OCC.addPop(game.effects, { x: 360, y: systemRowY(event.systemId), text: 'REBOOTED', color: OCC.THEME.palette.textDim, size: 26 });
  },
  exposedSwap: (event, game) => game.sfx.enemySwap(),
  shieldCharged: (event, game) => {
    game.sfx.lap(Math.round(event.charge));
    game.effects.wheelPunch = 1;
    OCC.addFlash(game.effects, OCC.THEME.shield.laser, 0.1);
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.shieldRowY - 40, text: `SHIELD ${Math.round(event.laserReduction * 100)}%`, color: OCC.THEME.shield.laser, size: 40 });
  },
  countdownTick: (event, game) => {
    const isUrgent = event.secondsLeft <= game.config.feel.lowCountdownSeconds;
    game.sfx.countdownBeep(isUrgent);
    if (isUrgent) game.effects.wheelPunch = 1;
  },
  utilityStart: (event, game) => game.sfx.holdStart(),
  utilityEnd: (event, game) => {
    if (event.utilityId === 'repair' && event.repaired > 0) {
      OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerHullBar.y - 20, text: `+${OCC.formatNumber(event.repaired)} HULL`, color: OCC.THEME.palette.playerHull, size: 40 });
    }
  },
  ammoBuilt: (event, game) => {
    game.sfx.ammoBuilt();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerStatusY - 20, text: '+1 MISSILE', color: OCC.THEME.units.playerMissile, size: 32 });
  },
  materialsCollected: (event, game) => {
    game.sfx.collectBlip();
    OCC.addPop(game.effects, { x: 200, y: OCC.LAYOUT.playerStatusY - 20, text: `+${event.value}`, color: OCC.THEME.pickup, size: 28 });
  },
  materialsLost: () => {},
  disruptionFired: (event, game) => {
    const maxSeconds = game.config.utility.disruption.maxDisableSeconds;
    game.sfx.disruption(event.duration / maxSeconds);
    if (!event.systemId) {
      OCC.addPop(game.effects, { x: 360, y: 900, text: 'NO TARGET', color: OCC.THEME.palette.neutral, size: 36 });
      return;
    }
    const to = { x: 360, y: systemRowY(event.systemId) };
    OCC.addShot(game.effects, { from: OCC.LAYOUT.playerOrigin, to, color: OCC.THEME.palette.jammed, width: 14, travelSeconds: 0.15, onArrive: () => {
      OCC.addShake(game.effects, 0.2 + 0.4 * (event.duration / maxSeconds));
      OCC.addFlash(game.effects, OCC.THEME.palette.jammed, 0.25);
      OCC.addBurst(game.effects, { x: to.x, y: to.y, color: OCC.THEME.palette.jammed, count: 30, speed: 700 });
      OCC.addPop(game.effects, { x: to.x, y: to.y + 30, text: `JAMMED ${event.duration.toFixed(1)}s`, color: OCC.THEME.palette.jammed, size: 38 });
    } });
  },
  disruptionEnded: (event, game) => game.sfx.enemySwap(),
  upgradeReady: (event, game) => {
    game.sfx.upgradeReady();
    OCC.addPop(game.effects, { x: 360, y: 440, text: 'UPGRADE READY', color: OCC.THEME.wheels.upgrades.color, size: 36 });
  },
  upgradeSweep: (event, game) => {
    OCC.addPop(game.effects, { x: 360, y: 440, text: `-${event.secondsCut.toFixed(0)}s`, color: OCC.THEME.wheels.upgrades.color, size: 30 });
  },
  upgradeLocked: (event, game) => {
    game.sfx.dud();
    OCC.addPop(game.effects, { x: 360, y: 900, text: `LOCKED ${Math.ceil(event.secondsLeft)}s`, color: OCC.THEME.palette.neutral, size: 34 });
  },
  upgradeTaken: (event, game) => {
    game.sfx.upgradeTaken();
    OCC.addFlash(game.effects, OCC.THEME.wheels.upgrades.color, 0.25);
    OCC.addPop(game.effects, { x: 360, y: 640, text: event.text, color: OCC.THEME.palette.white, size: 46 });
  },
  won: (event, game) => game.sfx.win(),
  lost: (event, game) => game.sfx.lose(),
};

OCC.playCombatFeedback = function playCombatFeedback(events, game, previousCombat) {
  events.forEach((event) => {
    const handler = COMBAT_EVENT_HANDLERS[event.type];
    if (!handler) throw new Error(`No feedback handler for combat event "${event.type}"`);
    handler(event, game, previousCombat);
  });
};

OCC.playNavFeedback = function playNavFeedback(events, game) {
  const laser = game.combat.enemy.systems.laser;
  const isTense = OCC.isSystemOnline(laser) && laser.chargeTimer <= game.config.feel.lowCountdownSeconds;
  events.forEach((event) => {
    if (event === 'step') {
      game.sfx.tick(OCC.currentSlotIndex(game.nav, game.wheels), isTense);
      game.effects.slotPunch = 0.5;
    } else if (event === 'lap' && game.nav.wheelId === OCC.UPGRADES_WHEEL) {
      game.sfx.lap(game.nav.lapsPassed);
      game.effects.wheelPunch = 1;
    }
  });
};
