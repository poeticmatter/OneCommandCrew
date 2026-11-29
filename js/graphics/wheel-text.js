// Text shown on wheel slots and in the wheel center, derived from game state (read-only).
window.OCC = window.OCC || {};

// Energy slots preview what a tap would do right now with the stored energy (non-perfect).
function energySubLabel(slot, view) {
  const { config, combat } = view;
  const energy = combat.player.energy;
  if (slot.actionId === 'laser') {
    const sweeps = 1 + Math.floor(energy / config.energy.laser.sweepEnergyPerTarget);
    return `${OCC.formatNumber(OCC.laserDamageFor(energy, config.energy))} ✕${sweeps}`;
  }
  if (slot.actionId === 'railgun') return `sys ${Math.round(OCC.railgunSystemChanceFor(energy, config.energy) * 100)}%`;
  const raised = OCC.raiseShield(combat.player.shield, energy, config.energy);
  return `→ ${Math.round(OCC.shieldReduction(raised, 'laser', config.energy) * 100)}%`;
}

function holdSubLabel(slot, view) {
  const { config, combat } = view;
  if (slot.holdKind === 'deploy') {
    if (slot.itemId === 'interceptors') {
      const active = combat.drones.filter((drone) => drone.owner === 'player').length;
      return `${active}/${config.deploy.interceptors.maxActive} out`;
    }
    return `ammo ${combat.player.ammo}`;
  }
  if (slot.utilityId === 'repair') {
    return combat.player.materials >= 1 ? 'uses mats' : `${Math.round(config.salvage.repair.noMaterialsRateFraction * 100)}% no mats`;
  }
  if (slot.utilityId === 'buildAmmo') return `${config.salvage.buildAmmo.materialsPerAmmo} mats each`;
  return `${combat.pickups.length} on screen`;
}

function isUpgradeReadyIn(menuId, view) {
  return OCC.isUpgradeReady(view.combat.upgrades, menuId, view.config.upgrades);
}

// Main label: theme label, except upgrade slots show the offer's own text.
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

function holdReadout(hold, view) {
  const { config, combat } = view;
  if (hold.holdKind === 'deploy') {
    const count = OCC.deployCountFor(combat, hold.id, hold.heldSeconds, config);
    const loaded = 1 + Math.floor(hold.heldSeconds / config.deploy.secondsPerExtra);
    const isCapped = count < loaded || count >= config.deploy.maxPerDeploy;
    const loadProgress = (hold.heldSeconds % config.deploy.secondsPerExtra) / config.deploy.secondsPerExtra;
    return { big: `×${count}`, small: count === 0 ? 'nothing to launch' : 'release to launch', progress: isCapped ? 1 : loadProgress };
  }
  if (hold.id === 'repair') return { big: `+${OCC.formatNumber(hold.repaired)}`, small: 'repairing' };
  if (hold.id === 'buildAmmo') {
    const isFull = combat.player.ammo >= config.player.maxAmmo;
    const small = isFull ? 'ammo full' : (combat.player.materials < 1 ? 'no materials' : 'building');
    return { big: `×${combat.player.ammo}`, small, progress: hold.ammoProgress };
  }
  return { big: `+${hold.collected}`, small: 'tractor beam' };
}

// What the wheel center says. progress (0..1) draws a ring when present.
OCC.centerReadout = function centerReadout(wheel, view) {
  const style = OCC.wheelStyle(wheel.id);
  const { hold } = view.combat.player;
  if (view.nav.isHolding && hold) return { ...holdReadout(hold, view), isLive: true };
  if (wheel.chargesEnergyOnIdleSection) {
    // The ring fills while an untouched section is under way; a tap empties it.
    const segment = OCC.segmentAt(OCC.wheelLayout(wheel, view.combat, view.config), view.nav.position);
    const progress = view.nav.isIdleSectionArmed ? OCC.positionInSegment(segment, view.nav.position) : 0;
    return { big: `⚡${OCC.formatEnergy(view.combat.player.energy)}`, small: style.hint, bigSize: 44, progress };
  }
  if (wheel.id === OCC.ENERGY_WHEEL) return { big: `⚡${OCC.formatEnergy(view.combat.player.energy)}`, small: style.hint, bigSize: 40 };
  return { title: style.title, small: style.hint };
};
