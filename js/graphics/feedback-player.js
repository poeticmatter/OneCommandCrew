// Feedback for the player's own actions: energy, Deploy, Salvage, disruptors, and upgrades.
// Adds handlers to OCC.FEEDBACK_HANDLERS (defined in feedback.js, which loads first).
(() => {
  window.OCC = window.OCC || {};

  const STATUS_POP_Y_OFFSET = -22;
  const PERFECT_TOLERANCE = 0.03;

  function popAtStatus(game, x, text, color, size = 28, icon = null) {
    OCC.addPop(game.effects, { x, y: OCC.LAYOUT.playerStatusY + STATUS_POP_Y_OFFSET, text, color, size, icon });
  }

  Object.assign(OCC.FEEDBACK_HANDLERS, {
    energyCharged: (event, game) => {
      const center = OCC.LAYOUT.wheelCenter;
      game.sfx.lap(event.energy);
      game.effects.wheelPunch = 1;
      OCC.addFlash(game.effects, OCC.THEME.energy, 0.08);
      OCC.addRing(game.effects, {
        x: center.x, y: center.y,
        maxRadius: OCC.LAYOUT.wheelOuterRadius + 46,
        color: OCC.THEME.energy, width: 6, life: 0.42,
      });
      OCC.addBurst(game.effects, {
        x: center.x, y: center.y - OCC.LAYOUT.wheelInnerRadius,
        color: OCC.THEME.energy, count: 10, speed: 260, isSpark: true,
      });
      OCC.addPop(game.effects, {
        x: center.x, y: center.y - OCC.LAYOUT.wheelOuterRadius * 0.65,
        text: OCC.formatEnergy(event.energy),
        color: OCC.THEME.energy,
        size: 34 + Math.min(event.energy, 8) * 3,
        icon: 'energy',
      });
    },

    energySpent: (event, game) => {
      if (event.spendFraction >= 1 || event.storedEnergy <= 0) return;
      const isPerfect = event.spendFraction <= game.config.energy.perfectSpendFraction + PERFECT_TOLERANCE;
      const center = OCC.LAYOUT.wheelCenter;
      if (isPerfect) game.sfx.perfect();
      else game.sfx.ammoBuilt();
      game.effects.sweetSpotFlash = isPerfect ? 1 : 0.6;
      OCC.addFlash(game.effects, OCC.THEME.palette.white, isPerfect ? 0.14 : 0.06);
      OCC.addRing(game.effects, {
        x: center.x, y: center.y,
        maxRadius: OCC.LAYOUT.wheelOuterRadius + 64,
        color: isPerfect ? OCC.THEME.palette.white : OCC.THEME.energy,
        width: isPerfect ? 8 : 5, life: 0.45,
      });
      const text = `${isPerfect ? 'PERFECT ' : ''}KEPT ${OCC.formatEnergy(event.energyLeft)}`;
      OCC.addPop(game.effects, {
        x: center.x, y: center.y + OCC.LAYOUT.wheelOuterRadius * 0.55,
        text,
        color: isPerfect ? OCC.THEME.palette.white : OCC.THEME.energy,
        size: isPerfect ? 34 : 28,
        icon: 'sweetSpot',
      });
    },

    shieldRaised: (event, game) => {
      game.sfx.defenseUp();
      game.effects.shieldPulse = 1;
      OCC.addFlash(game.effects, OCC.THEME.shield.laser, 0.14);
      const center = OCC.playerImpactPoint();
      OCC.addRing(game.effects, { x: center.x, y: center.y, maxRadius: 120, color: OCC.THEME.shield.laser, width: 6, life: 0.45 });
      OCC.addPop(game.effects, {
        x: 360, y: OCC.LAYOUT.shieldRowY - 36,
        text: `SHIELD ${Math.round(event.laserReduction * 100)}%`,
        color: OCC.THEME.shield.laser, size: 36, icon: 'shield',
      });
    },

    shieldBroken: (event, game) => {
      game.sfx.defenseDown();
      const center = OCC.playerImpactPoint();
      OCC.addBurst(game.effects, { x: center.x, y: center.y, color: OCC.THEME.shield.laser, count: 24, speed: 500, isSpark: true });
      OCC.addPop(game.effects, {
        x: 360, y: OCC.LAYOUT.shieldRowY - 36,
        text: 'SHIELD BROKEN',
        color: OCC.THEME.palette.danger, size: 34, icon: 'shield',
      });
    },

    laserSweep: (event, game) => {
      const from = OCC.weaponOrigin('laser');
      const to = OCC.projectWorldPoint({ x: event.x, y: event.y });
      OCC.addBeam(game.effects, { from, to, color: OCC.THEME.weaponShots.laser.color, width: 7, life: 0.2, style: 'sweep' });
      OCC.addShot(game.effects, {
        from, to, color: OCC.THEME.weaponShots.laser.color, width: 5, travelSeconds: 0.1,
        onArrive: () => {
          OCC.addBurst(game.effects, { x: to.x, y: to.y, color: OCC.THEME.weaponShots.laser.color, count: 16, speed: 460, isSpark: true });
          OCC.addRing(game.effects, { x: to.x, y: to.y, maxRadius: 46, color: OCC.THEME.weaponShots.laser.color, width: 4, life: 0.3 });
        },
      });
      OCC.addPop(game.effects, {
        x: to.x, y: to.y - 20,
        text: event.targetKind === 'missile' ? 'SWEPT' : 'DRONE DOWN',
        color: OCC.THEME.weaponShots.laser.color, size: 22,
      });
    },

    droneLost: (event, game) => {
      const pt = OCC.projectWorldPoint({ x: event.x, y: event.y });
      OCC.addBurst(game.effects, { x: pt.x, y: pt.y, color: OCC.THEME.units.player, count: 18, speed: 450, isSpark: true });
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 44, color: OCC.THEME.palette.danger, width: 4, life: 0.3 });
      OCC.addPop(game.effects, { x: pt.x, y: pt.y - 22, text: 'DRONE LOST', color: OCC.THEME.palette.danger, size: 24, icon: 'drone' });
    },

    holdStart: (event, game) => game.sfx.holdStart(),

    autoRelease: (event, game) => {
      game.sfx.back();
      OCC.addPop(game.effects, {
        x: OCC.LAYOUT.wheelCenter.x, y: OCC.LAYOUT.wheelCenter.y + 56,
        text: event.reason.toUpperCase(),
        color: OCC.THEME.palette.textDim, size: 28,
      });
    },

    holdEnd: (event, game) => {
      if (event.id === 'repair' && event.repaired > 0) {
        game.effects.repairGlow = 1;
        OCC.addPop(game.effects, {
          x: 360, y: OCC.LAYOUT.playerHullBar.y - 22,
          text: `+${OCC.formatNumber(event.repaired)} HULL`,
          color: OCC.THEME.palette.playerHull, size: 36, icon: 'repair',
        });
      }
    },

    deployLaunched: (event, game) => {
      const origin = OCC.weaponOrigin(event.itemId);
      const droneSpot = OCC.projectWorldPoint({ x: 360, y: OCC.WORLD.playerDroneY });
      game.sfx.fire(Math.min(3, event.count));
      OCC.addShake(game.effects, game.config.feel.shakeByWeapon[event.itemId] * Math.sqrt(event.count));
      const color = OCC.slotStyle(OCC.DEPLOY_WHEEL, { id: event.itemId }).color;
      OCC.addBurst(game.effects, { x: origin.x, y: origin.y, color, count: 14, speed: 340, isSpark: true, angle: -Math.PI / 2, spread: 1.2 });
      OCC.addRing(game.effects, { x: origin.x, y: origin.y, maxRadius: 56, color, width: 4, life: 0.32 });
      OCC.addPop(game.effects, {
        x: 360, y: droneSpot.y - 28,
        text: `+${event.count} ${OCC.slotStyle(OCC.DEPLOY_WHEEL, { id: event.itemId }).label}`,
        color, size: 30, icon: event.itemId,
      });
    },

    fireFailed: (event, game) => {
      game.sfx.dud();
      OCC.addPop(game.effects, {
        x: OCC.LAYOUT.wheelCenter.x, y: OCC.LAYOUT.wheelCenter.y + 90,
        text: event.reason.toUpperCase(),
        color: OCC.THEME.palette.neutral, size: 34, icon: 'warning',
      });
    },

    ammoBuilt: (event, game) => {
      game.sfx.ammoBuilt();
      popAtStatus(game, 400, '+1 AMMO', OCC.THEME.units.playerMissile, 28, 'ammo');
    },

    materialsCollected: (event, game) => {
      game.sfx.collectBlip();
      game.effects.tractorPulse = 1;
      popAtStatus(game, 200, `+${event.value}`, OCC.THEME.pickup, 26, 'materials');
    },

    materialsLost: () => {},

    disruptorLatched: (event, game) => {
      game.sfx.disruption(0.4);
      const pt = OCC.systemPoint(event.systemId);
      OCC.addFlash(game.effects, OCC.THEME.palette.jammed, 0.14);
      OCC.addBurst(game.effects, { x: pt.x, y: pt.y, color: OCC.THEME.palette.jammed, count: 22, speed: 500, isSpark: true });
      OCC.addRing(game.effects, { x: pt.x, y: pt.y, maxRadius: 72, color: OCC.THEME.palette.jammed, width: 5, life: 0.42 });
      OCC.addPop(game.effects, { x: pt.x, y: pt.y + 24, text: 'JAMMED', color: OCC.THEME.palette.jammed, size: 30, icon: 'jammed' });
    },

    disruptorExpired: () => {},
    disruptorFizzled: (event, game) => game.sfx.dud(),

    disruptorDestroyed: (event, game) => {
      const pt = OCC.projectWorldPoint({ x: event.x, y: event.y });
      OCC.addBurst(game.effects, { x: pt.x, y: pt.y, color: OCC.THEME.units.disruptor, count: 14, speed: 400, isSpark: true });
      OCC.addPop(game.effects, { x: pt.x, y: pt.y - 20, text: 'ECM LOST', color: OCC.THEME.units.disruptor, size: 22, icon: 'disruptor' });
    },

    upgradeReady: (event, game) => {
      game.sfx.upgradeReady();
      const color = OCC.slotStyle(event.menuId, { id: 'upgrade' }).color;
      OCC.addPop(game.effects, {
        x: 360, y: OCC.LAYOUT.wheelCenter.y - OCC.LAYOUT.wheelOuterRadius - 40,
        text: `UPGRADE IN ${event.menuId.toUpperCase()}`,
        color, size: 28, icon: 'upgrade',
      });
    },

    upgradeTaken: (event, game) => {
      const center = OCC.LAYOUT.wheelCenter;
      const color = OCC.slotStyle(event.menuId, { id: 'upgrade' }).color;
      game.sfx.upgradeTaken();
      OCC.addFlash(game.effects, color, 0.22);
      OCC.addRing(game.effects, { x: center.x, y: center.y, maxRadius: OCC.LAYOUT.wheelOuterRadius + 90, color, width: 8, life: 0.55 });
      OCC.addBurst(game.effects, { x: center.x, y: center.y, color, count: 32, speed: 520, isSpark: true });
      OCC.addPop(game.effects, { x: center.x, y: center.y - 60, text: event.text, color: OCC.THEME.palette.white, size: 42, icon: 'upgrade' });
    },
  });
})();
