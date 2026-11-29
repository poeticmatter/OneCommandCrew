// Text shown on wheel slots and in the wheel center, derived from game state (read-only).
window.OCC = window.OCC || {};

function weaponSubLabel(slot, view) {
  const { config, combat } = view;
  const weapons = config.weapons;
  if (slot.weaponId === 'laser') return OCC.formatNumber(weapons.laser.hullDamage);
  if (slot.weaponId === 'railgun') return OCC.formatNumber(weapons.railgun.damage);
  if (slot.weaponId === 'missile') return `${OCC.formatNumber(weapons.missile.damage)} ×${combat.player.ammo}`;
  const activeCount = combat.drones.filter((drone) => drone.owner === 'player').length;
  return `drones ${activeCount}/${weapons.interceptors.maxActive}`;
}

function utilitySubLabel(slot, view) {
  const { config, combat } = view;
  if (slot.utilityId === 'repair') {
    return combat.player.materials >= 1 ? 'uses mats' : `${Math.round(config.utility.repair.noMaterialsRateFraction * 100)}% no mats`;
  }
  if (slot.utilityId === 'buildAmmo') return `${config.utility.buildAmmo.materialsPerMissile} mats/msl`;
  if (slot.utilityId === 'collect') return `${combat.pickups.length} on screen`;
  return 'longer = longer';
}

function upgradesStatus(upgrades) {
  return upgrades.ready > 0 ? `READY ×${upgrades.ready}` : `${Math.ceil(upgrades.timer)}s`;
}

// Main label: theme label, except upgrade offers show the offer's own text.
OCC.slotLabel = function slotLabel(slot, view) {
  if (slot.kind === 'upgrade') return OCC.upgradeById(view.combat.upgrades.offers[slot.offerIndex]).text;
  return OCC.slotStyle(view.nav.wheelId, slot).label;
};

OCC.slotSubLabel = function slotSubLabel(slot, view) {
  if (slot.kind === 'fire') return weaponSubLabel(slot, view);
  if (slot.kind === 'hold') return utilitySubLabel(slot, view);
  if (slot.kind === 'upgrade') return view.combat.upgrades.ready > 0 ? 'take' : 'locked';
  if (slot.kind === 'enter' && slot.target === OCC.UPGRADES_WHEEL) return upgradesStatus(view.combat.upgrades);
  return '';
};

function holdReadout(utility, view) {
  const { config, combat } = view;
  if (utility.activeId === 'repair') return { big: `+${OCC.formatNumber(utility.repaired)}`, small: 'repairing' };
  if (utility.activeId === 'buildAmmo') {
    const isFull = combat.player.ammo >= config.player.maxMissileAmmo;
    const isStalled = combat.player.materials < 1;
    const small = isFull ? 'ammo full' : (isStalled ? 'no materials' : 'building');
    return { big: `×${combat.player.ammo}`, small, progress: utility.ammoProgress };
  }
  if (utility.activeId === 'collect') return { big: `+${utility.collected}`, small: 'tractor beam' };
  const charge = utility.heldSeconds;
  const disruptionConfig = config.utility.disruption;
  const duration = Math.min(disruptionConfig.maxDisableSeconds, charge * disruptionConfig.disableSecondsPerChargeSecond);
  return { big: `${duration.toFixed(1)}s`, small: 'release to fire', progress: duration / disruptionConfig.maxDisableSeconds };
}

// What the wheel center says. progress (0..1) draws a ring when present.
OCC.centerReadout = function centerReadout(wheel, view) {
  const style = OCC.wheelStyle(wheel.id);
  const { utility } = view.combat.player;
  if (view.nav.isHolding && utility) return { ...holdReadout(utility, view), isLive: true };
  if (wheel.chargesShieldOnIdleSection) {
    const reduction = OCC.shieldReduction(view.combat.player.shield, 'laser', view.config.shields);
    // The ring fills while an untouched section is under way; a tap empties it.
    const slotCount = wheel.slots.length;
    const progress = view.nav.isIdleSectionArmed ? OCC.positionInSlot(view.nav.position, slotCount) : 0;
    return { big: `${Math.round(reduction * 100)}%`, small: style.hint, bigSize: 44, progress };
  }
  if (wheel.id === OCC.UPGRADES_WHEEL) {
    const { upgrades } = view.combat;
    return { big: upgradesStatus(upgrades), small: upgrades.ready > 0 ? style.hint : 'lap = sooner', bigSize: 34 };
  }
  return { title: style.title, small: style.hint };
};
