// Text and icon readouts shown on wheel slots and in the wheel center, derived read-only from game state.
(() => {
  window.OCC = window.OCC || {};

  const percent = (fraction) => `${Math.round(fraction * 100)}%`;

  // Short labels for the game's "can't continue" reasons.
  const BLOCKED_LABELS = { 'no materials': 'NO MATS', 'hull full': 'FULL', 'ammo full': 'FULL' };

  function energySubLabel(slot, view) {
    const preview = OCC.energyPreview(view.combat, view.config.energy);
    if (slot.actionId === 'laser') return `${OCC.formatNumber(preview.laser.damage)} · ✕${preview.laser.sweepCount}`;
    if (slot.actionId === 'railgun') return `SYS ${percent(preview.railgun.systemChance)}`;
    return `→ ${percent(preview.shield.laserReductionAfter)}`;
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
    const blocked = OCC.salvageBlockedReason(combat, slot.utilityId, config);
    if (blocked) return BLOCKED_LABELS[blocked];
    if (slot.utilityId === 'repair') return `${config.salvage.repair.materialsPerSecond}/s`;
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
      const preview = OCC.deployPreview(combat, config);
      return {
        big: `×${preview.count}`,
        small: preview.isReleaseQueued ? 'launching' : (preview.count === 0 ? 'loading' : 'release'),
        progress: preview.progressToNext,
        icon,
      };
    }
    if (hold.id === 'repair') {
      return { big: `+${OCC.formatNumber(hold.repaired)}`, small: 'repairing', icon };
    }
    if (hold.id === 'buildAmmo') {
      const blocked = OCC.salvageBlockedReason(combat, 'buildAmmo', config);
      const small = blocked ? BLOCKED_LABELS[blocked].toLowerCase() : 'building';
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
