// Text and icon readouts shown on wheel slots and in the wheel center, derived read-only from game state.
(() => {
  window.OCC = window.OCC || {};

  function energySubLabel(slot, view) {
    const { config, combat } = view;
    const energy = combat.player.energy;
    if (slot.actionId === 'laser') {
      const sweeps = 1 + Math.floor(energy / config.energy.laser.sweepEnergyPerTarget);
      return `${OCC.formatNumber(OCC.laserDamageFor(energy, config.energy))} · ✕${sweeps}`;
    }
    if (slot.actionId === 'railgun') {
      return `SYS ${Math.round(OCC.railgunSystemChanceFor(energy, config.energy) * 100)}%`;
    }
    const raised = OCC.raiseShield(combat.player.shield, energy, config.energy);
    return `→ ${Math.round(OCC.shieldReduction(raised, 'laser', config.energy) * 100)}%`;
  }

  function holdSubLabel(slot, view) {
    const { config, combat } = view;
    if (slot.holdKind === 'deploy') {
      if (slot.itemId === 'interceptors') {
        const active = combat.drones.filter((drone) => drone.owner === 'player').length;
        return `${active}/${config.deploy.interceptors.maxActive}`;
      }
      return `${combat.player.ammo} AMMO`;
    }
    if (slot.utilityId === 'repair') {
      return combat.player.materials >= 1 ? `${config.salvage.repair.materialsPerSecond}/s` : 'NO MATS';
    }
    if (slot.utilityId === 'buildAmmo') return `${config.salvage.buildAmmo.materialsPerAmmo} MATS`;
    return `${combat.pickups.length} IN SPACE`;
  }

  function isUpgradeReadyIn(menuId, view) {
    return OCC.isUpgradeReady(view.combat.upgrades, menuId, view.config.upgrades);
  }

  OCC.slotLabel = function slotLabel(slot, view) {
    if (slot.kind === 'upgrade') return OCC.upgradeById(view.combat.upgrades.offers[slot.menuId]).text;
    return OCC.slotStyle(view.nav.wheelId, slot).label;
  };

  OCC.slotSubLabel = function slotSubLabel(slot, view) {
    if (slot.kind === 'energy') return energySubLabel(slot, view);
    if (slot.kind === 'hold') return holdSubLabel(slot, view);
    if (slot.kind === 'upgrade') return 'UPGRADE';
    if (slot.kind === 'enter') return isUpgradeReadyIn(slot.target, view) ? 'UPGRADE!' : '';
    return '';
  };

  OCC.slotIcon = function slotIcon(wheelId, slot) {
    const map = OCC.SLOT_ICONS && OCC.SLOT_ICONS[wheelId];
    return (map && map[slot.id]) || slot.id;
  };

  OCC.slotBadgeIcon = function slotBadgeIcon(slot, view) {
    if (slot.kind === 'enter' && isUpgradeReadyIn(slot.target, view)) return 'upgrade';
    return null;
  };

  function holdReadout(hold, view) {
    const { config, combat } = view;
    const icon = OCC.slotIcon(view.nav.wheelId, view.nav.heldSlot || { id: hold.id });
    if (hold.holdKind === 'deploy') {
      const count = OCC.deployCountFor(combat, hold.id, hold.heldSeconds, config);
      const loaded = 1 + Math.floor(hold.heldSeconds / config.deploy.secondsPerExtra);
      const isCapped = count < loaded || count >= config.deploy.maxPerDeploy;
      const loadProgress = (hold.heldSeconds % config.deploy.secondsPerExtra) / config.deploy.secondsPerExtra;
      return {
        big: `×${count}`,
        small: count === 0 ? 'empty' : 'release',
        progress: isCapped ? 1 : loadProgress,
        icon,
      };
    }
    if (hold.id === 'repair') {
      return { big: `+${OCC.formatNumber(hold.repaired)}`, small: 'repairing', icon };
    }
    if (hold.id === 'buildAmmo') {
      const isFull = combat.player.ammo >= config.player.maxAmmo;
      const small = isFull ? 'full' : (combat.player.materials < 1 ? 'no mats' : 'building');
      return { big: `×${combat.player.ammo}`, small, progress: hold.ammoProgress, icon };
    }
    return { big: `+${hold.collected}`, small: 'tractor', icon };
  }

  OCC.centerReadout = function centerReadout(wheel, view) {
    const style = OCC.wheelStyle(wheel.id);
    const { hold } = view.combat.player;
    if (view.nav.isHolding && hold) return { ...holdReadout(hold, view), isLive: true };
    if (wheel.chargesEnergyOnIdleSection) {
      const segment = OCC.segmentAt(OCC.wheelLayout(wheel, view.combat, view.config), view.nav.position);
      const progress = view.nav.isIdleSectionArmed ? OCC.positionInSegment(segment, view.nav.position) : 0;
      return {
        big: OCC.formatEnergy(view.combat.player.energy),
        small: style.hint,
        bigSize: 40,
        progress,
        icon: 'energy',
      };
    }
    if (wheel.id === OCC.ENERGY_WHEEL) {
      return {
        big: OCC.formatEnergy(view.combat.player.energy),
        small: style.hint,
        bigSize: 38,
        icon: 'energy',
      };
    }
    return { title: style.title, small: style.hint, icon: wheel.id };
  };
})();
