// Translates game events into sound and visual feedback.
window.OCC = window.OCC || {};

const WEAPON_STYLE = {
  laser: { color: '#ff4d6d', width: 8, soundPower: 0, popSize: 44 },
  railgun: { color: '#ff8a3d', width: 20, soundPower: 3, popSize: 60 },
  missile: { color: '#ffb000', width: 0, soundPower: 2, popSize: 70 },
  interceptors: { color: '#ffe066', width: 0, soundPower: 1, popSize: 30 },
};
const SHIELDED_SOUND_THRESHOLD = 0.5;
const SYSTEM_POP_X = 180;
const SYSTEM_ROW_INDEX = { laser: 0, missile: 1, interceptor: 2 };

function systemRowY(systemId) {
  return OCC.LAYOUT.systemRowsY + SYSTEM_ROW_INDEX[systemId] * OCC.LAYOUT.systemRowHeight + 20;
}

function popPerfect(game, x, y) {
  game.sfx.perfect();
  OCC.addPop(game.effects, { x, y, text: 'PERFECT ×2', color: '#ffffff', size: 36 });
  OCC.addFlash(game.effects, '#ffffff', 0.12);
}

function onPlayerFire(event, game) {
  const { config, effects, sfx } = game;
  const style = WEAPON_STYLE[event.weaponId];
  const from = OCC.LAYOUT.playerOrigin;
  const to = { x: OCC.LAYOUT.enemyTarget.x + (Math.random() - 0.5) * 300, y: OCC.LAYOUT.enemyTarget.y };
  sfx.fire(style.soundPower);
  if (event.isSweetSpot) popPerfect(game, 360, 900);
  OCC.addShot(effects, {
    from, to, color: style.color, width: style.width, travelSeconds: config.feel.shotTravelSeconds,
    onArrive: () => {
      sfx.enemyHit(style.soundPower, false);
      OCC.addShake(effects, config.feel.shakeByWeapon[event.weaponId] * (event.isSweetSpot ? 1.5 : 1));
      OCC.addBurst(effects, { x: to.x, y: to.y, color: style.color, count: 16, speed: 600 });
      OCC.addPop(effects, { x: to.x, y: to.y + 60, text: OCC.formatNumber(event.hullDamage), color: '#ffffff', size: style.popSize });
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
    OCC.addBurst(effects, { x, y: 100, color: '#ffb000', count: 30, speed: 800 });
    OCC.addPop(effects, { x, y: 160, text: OCC.formatNumber(event.hullDamage), color: '#ffffff', size: WEAPON_STYLE.missile.popSize });
    game.displayEnemyHullTarget = event.hullAfter;
    return;
  }
  const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
  sfx.playerHit(isShielded);
  OCC.addShake(effects, config.feel.shakeOnSmallHit * 1.5);
  OCC.addBurst(effects, { x, y: 1090, color: '#ff5a5a', count: 24, speed: 600 });
  OCC.addPop(effects, { x, y: 1040, text: `-${OCC.formatNumber(event.damage)}`, color: '#ff3b3b', size: 44 });
  OCC.addFlash(effects, '#ff0028', 0.2);
  game.displayPlayerHullTarget = event.hullAfter;
}

function onEnemyLaserHit(event, game) {
  const { config, effects, sfx } = game;
  const from = { x: 360, y: systemRowY('laser') };
  const to = OCC.LAYOUT.playerOrigin;
  OCC.addShot(effects, {
    from, to, color: '#ff4d6d', width: 30, travelSeconds: 0.12,
    onArrive: () => {
      const isShielded = event.prevented / event.rawDamage >= SHIELDED_SOUND_THRESHOLD;
      sfx.playerHit(isShielded);
      OCC.addShake(effects, config.feel.shakeOnPlayerHit);
      OCC.addBurst(effects, { x: to.x, y: to.y, color: '#ff4d6d', count: 40, speed: 700 });
      OCC.addPop(effects, { x: to.x, y: to.y - 70, text: `-${OCC.formatNumber(event.damage)}`, color: '#ff3b3b', size: 66 });
      OCC.addPop(effects, { x: to.x + 150, y: to.y - 20, text: `shield ${OCC.formatNumber(event.prevented)}`, color: '#7cf2c8', size: 28 });
      OCC.addFlash(effects, '#ff0028', 0.4);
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
  const color = event.owner === 'player' ? '#ffe066' : '#ff5a5a';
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
      game.sfx.fire(WEAPON_STYLE.missile.soundPower);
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
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerDroneY - 30, text, color: '#ffe066', size: 32 });
  },
  fireFailed: (event, game) => {
    game.sfx.dud();
    OCC.addPop(game.effects, { x: 360, y: 900, text: 'NO AMMO', color: '#8890b0', size: 40 });
  },
  systemDamaged: (event, game) => {
    OCC.addPop(game.effects, { x: SYSTEM_POP_X, y: systemRowY(event.systemId), text: `SYS ${OCC.formatNumber(event.damage)}`, color: '#ffd23f', size: 30 });
  },
  systemDestroyed: (event, game) => {
    game.sfx.enemyHit(3, false);
    OCC.addShake(game.effects, 0.5);
    OCC.addFlash(game.effects, '#ffd23f', 0.25);
    OCC.addPop(game.effects, { x: 360, y: systemRowY(event.systemId), text: `${game.config.enemy.systems[event.systemId].name} OFFLINE`, color: '#ffd23f', size: 34 });
  },
  systemRebooted: (event, game) => {
    game.sfx.enemySwap();
    OCC.addPop(game.effects, { x: 360, y: systemRowY(event.systemId), text: 'REBOOTED', color: '#aab2d4', size: 26 });
  },
  exposedSwap: (event, game) => game.sfx.enemySwap(),
  powerPick: (event, game) => {
    game.sfx.defenseUp();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.powerRowY - 40, text: `+${event.levelsAdded} ${event.systemId.toUpperCase()}`, color: '#ffd23f', size: 40 + event.levelsAdded * 4 });
  },
  countdownTick: (event, game) => {
    const isUrgent = event.secondsLeft <= game.config.feel.lowCountdownSeconds;
    game.sfx.countdownBeep(isUrgent);
    if (isUrgent) game.effects.wheelPunch = 1;
  },
  utilityStart: (event, game) => game.sfx.holdStart(),
  utilityEnd: (event, game) => {
    if (event.utilityId === 'repair' && event.repaired > 0) {
      OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerHullBar.y - 20, text: `+${OCC.formatNumber(event.repaired)} HULL`, color: '#2fd18a', size: 40 });
    }
  },
  ammoBuilt: (event, game) => {
    game.sfx.ammoBuilt();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerStatusY - 20, text: '+1 MISSILE', color: '#ffb000', size: 32 });
  },
  materialsCollected: (event, game) => {
    game.sfx.collectBlip();
    OCC.addPop(game.effects, { x: 200, y: OCC.LAYOUT.playerStatusY - 20, text: `+${event.value}`, color: '#3fd0ff', size: 28 });
  },
  materialsLost: () => {},
  disruptionFired: (event, game) => {
    const maxSeconds = game.config.utility.disruption.maxDisableSeconds;
    game.sfx.disruption(event.duration / maxSeconds);
    if (!event.systemId) {
      OCC.addPop(game.effects, { x: 360, y: 900, text: 'NO TARGET', color: '#8890b0', size: 36 });
      return;
    }
    const to = { x: 360, y: systemRowY(event.systemId) };
    OCC.addShot(game.effects, { from: OCC.LAYOUT.playerOrigin, to, color: '#c9a2ff', width: 14, travelSeconds: 0.15, onArrive: () => {
      OCC.addShake(game.effects, 0.2 + 0.4 * (event.duration / maxSeconds));
      OCC.addFlash(game.effects, '#c9a2ff', 0.25);
      OCC.addBurst(game.effects, { x: to.x, y: to.y, color: '#c9a2ff', count: 30, speed: 700 });
      OCC.addPop(game.effects, { x: to.x, y: to.y + 30, text: `JAMMED ${event.duration.toFixed(1)}s`, color: '#c9a2ff', size: 38 });
    } });
  },
  disruptionEnded: (event, game) => game.sfx.enemySwap(),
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
    } else if (event === 'lap' && game.wheels[game.nav.wheelId].hasLapMark) {
      game.sfx.lap(game.nav.lapsPassed);
      game.effects.wheelPunch = 1;
    }
  });
};
