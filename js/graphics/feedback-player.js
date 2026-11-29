// Feedback for the player's own actions: energy, Deploy, Salvage, disruptors and upgrades.
// Adds handlers to OCC.FEEDBACK_HANDLERS (defined in feedback.js, which loads first).
window.OCC = window.OCC || {};

const STATUS_POP_Y_OFFSET = -20;
// A sweet-spot tap this close to the best possible saving counts as PERFECT for feedback.
const PERFECT_TOLERANCE = 0.03;

function popAtStatus(game, x, text, color, size = 30) {
  OCC.addPop(game.effects, { x, y: OCC.LAYOUT.playerStatusY + STATUS_POP_Y_OFFSET, text, color, size });
}

Object.assign(OCC.FEEDBACK_HANDLERS, {
  energyCharged: (event, game) => {
    game.sfx.lap(event.energy);
    game.effects.wheelPunch = 1;
    OCC.addFlash(game.effects, OCC.THEME.energy, 0.08);
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.wheelCenter.y - 160, text: `⚡${OCC.formatEnergy(event.energy)}`, color: OCC.THEME.energy, size: 34 + Math.min(event.energy, 8) * 3 });
  },
  energySpent: (event, game) => {
    if (event.spendFraction >= 1 || event.storedEnergy <= 0) return;
    const isPerfect = event.spendFraction <= game.config.energy.perfectSpendFraction + PERFECT_TOLERANCE;
    if (isPerfect) game.sfx.perfect();
    else game.sfx.ammoBuilt();
    OCC.addFlash(game.effects, OCC.THEME.palette.white, isPerfect ? 0.14 : 0.06);
    const text = `${isPerfect ? 'PERFECT ' : ''}KEPT ⚡${OCC.formatEnergy(event.energyLeft)}`;
    OCC.addPop(game.effects, { x: 360, y: 900, text, color: isPerfect ? OCC.THEME.palette.white : OCC.THEME.energy, size: isPerfect ? 38 : 30 });
  },
  shieldRaised: (event, game) => {
    game.sfx.defenseUp();
    OCC.addFlash(game.effects, OCC.THEME.shield.laser, 0.15);
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.shieldRowY - 40, text: `SHIELD ${Math.round(event.laserReduction * 100)}%`, color: OCC.THEME.shield.laser, size: 40 });
  },
  shieldBroken: (event, game) => {
    game.sfx.defenseDown();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.shieldRowY - 40, text: 'SHIELD BROKEN', color: OCC.THEME.palette.danger, size: 36 });
  },
  laserSweep: (event, game) => {
    OCC.addShot(game.effects, { from: OCC.LAYOUT.playerOrigin, to: { x: event.x, y: event.y }, color: OCC.THEME.weaponShots.laser.color, width: 5, travelSeconds: 0.1, onArrive: () => {
      OCC.addBurst(game.effects, { x: event.x, y: event.y, color: OCC.THEME.weaponShots.laser.color, count: 14, speed: 450 });
    } });
    OCC.addPop(game.effects, { x: event.x, y: event.y - 20, text: event.targetKind === 'missile' ? 'SWEPT' : 'DRONE DOWN', color: OCC.THEME.weaponShots.laser.color, size: 24 });
  },
  droneLost: (event, game) => {
    OCC.addBurst(game.effects, { x: event.x, y: event.y, color: OCC.THEME.units.player, count: 18, speed: 450 });
    OCC.addPop(game.effects, { x: event.x, y: event.y - 24, text: 'DRONE LOST', color: OCC.THEME.palette.danger, size: 26 });
  },
  holdStart: (event, game) => game.sfx.holdStart(),
  autoRelease: (event, game) => {
    game.sfx.back();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.wheelCenter.y + 60, text: event.reason.toUpperCase(), color: OCC.THEME.palette.textDim, size: 32 });
  },
  holdEnd: (event, game) => {
    if (event.id === 'repair' && event.repaired > 0) {
      OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerHullBar.y - 20, text: `+${OCC.formatNumber(event.repaired)} HULL`, color: OCC.THEME.palette.playerHull, size: 40 });
    }
  },
  deployLaunched: (event, game) => {
    game.sfx.fire(Math.min(3, event.count));
    OCC.addShake(game.effects, game.config.feel.shakeByWeapon[event.itemId] * Math.sqrt(event.count));
    const color = OCC.slotStyle(OCC.DEPLOY_WHEEL, { id: event.itemId }).color;
    OCC.addPop(game.effects, { x: 360, y: OCC.WORLD.playerDroneY - 40, text: `+${event.count} ${OCC.slotStyle(OCC.DEPLOY_WHEEL, { id: event.itemId }).label}`, color, size: 34 });
  },
  fireFailed: (event, game) => {
    game.sfx.dud();
    OCC.addPop(game.effects, { x: 360, y: 900, text: event.reason.toUpperCase(), color: OCC.THEME.palette.neutral, size: 40 });
  },
  ammoBuilt: (event, game) => {
    game.sfx.ammoBuilt();
    popAtStatus(game, 400, '+1 AMMO', OCC.THEME.units.playerMissile, 32);
  },
  materialsCollected: (event, game) => {
    game.sfx.collectBlip();
    popAtStatus(game, 200, `+${event.value}`, OCC.THEME.pickup, 28);
  },
  materialsLost: () => {},
  disruptorLatched: (event, game) => {
    game.sfx.disruption(0.4);
    const y = OCC.systemRowY(event.systemId);
    OCC.addFlash(game.effects, OCC.THEME.palette.jammed, 0.15);
    OCC.addBurst(game.effects, { x: 360, y, color: OCC.THEME.palette.jammed, count: 20, speed: 500 });
    OCC.addPop(game.effects, { x: 360, y: y + 30, text: 'JAMMED', color: OCC.THEME.palette.jammed, size: 34 });
  },
  disruptorExpired: () => {},
  disruptorFizzled: (event, game) => game.sfx.dud(),
  disruptorDestroyed: (event, game) => {
    OCC.addBurst(game.effects, { x: event.x, y: event.y, color: OCC.THEME.units.disruptor, count: 14, speed: 400 });
    OCC.addPop(game.effects, { x: event.x, y: event.y - 20, text: 'DISRUPTOR LOST', color: OCC.THEME.units.disruptor, size: 24 });
  },
  upgradeReady: (event, game) => {
    game.sfx.upgradeReady();
    OCC.addPop(game.effects, { x: 360, y: 440, text: `UPGRADE IN ${event.menuId.toUpperCase()}`, color: OCC.slotStyle(event.menuId, { id: 'upgrade' }).color, size: 32 });
  },
  upgradeTaken: (event, game) => {
    game.sfx.upgradeTaken();
    OCC.addFlash(game.effects, OCC.slotStyle(event.menuId, { id: 'upgrade' }).color, 0.25);
    OCC.addPop(game.effects, { x: 360, y: 640, text: event.text, color: OCC.THEME.palette.white, size: 46 });
  },
});
