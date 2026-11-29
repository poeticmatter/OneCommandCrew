// Wheel definitions and the continuous dial. Pure functions: each returns a new nav state.
// Titles, labels and colors live in graphics/theme.js, keyed by wheel and slot id.
window.OCC = window.OCC || {};

OCC.MAIN_WHEEL = 'main';
OCC.ENERGY_WHEEL = 'energy';
OCC.DEPLOY_WHEEL = 'deploy';
OCC.SALVAGE_WHEEL = 'salvage';
OCC.SUB_MENUS = [OCC.ENERGY_WHEEL, OCC.DEPLOY_WHEEL, OCC.SALVAGE_WHEEL];

function lapSecondsFor(config, wheelId) {
  const seconds = config.wheel.secondsPerLapByWheel[wheelId];
  if (!(seconds > 0)) throw new Error(`config.wheel.secondsPerLapByWheel.${wheelId} must be a positive number`);
  return seconds;
}

function upgradeSlot(menuId) {
  return { id: 'upgrade', kind: 'upgrade', menuId };
}

OCC.buildWheels = function buildWheels(config) {
  const wheel = (id, slots, rules = {}) => ({ id, lapSeconds: lapSecondsFor(config, id), slots, ...rules });
  return {
    // Every full section the dial crosses untouched stores 1 energy (see updateNav 'idleSection').
    [OCC.MAIN_WHEEL]: wheel(OCC.MAIN_WHEEL, [
      { id: 'energy', kind: 'enter', target: OCC.ENERGY_WHEEL },
      { id: 'deploy', kind: 'enter', target: OCC.DEPLOY_WHEEL },
      { id: 'salvage', kind: 'enter', target: OCC.SALVAGE_WHEEL },
    ], { chargesEnergyOnIdleSection: true }),
    [OCC.ENERGY_WHEEL]: wheel(OCC.ENERGY_WHEEL, [
      { id: 'laser', kind: 'energy', actionId: 'laser' },
      { id: 'railgun', kind: 'energy', actionId: 'railgun' },
      { id: 'shield', kind: 'energy', actionId: 'shield' },
      upgradeSlot(OCC.ENERGY_WHEEL),
    ], { hasSweetSpots: true }),
    [OCC.DEPLOY_WHEEL]: wheel(OCC.DEPLOY_WHEEL, [
      { id: 'missile', kind: 'hold', holdKind: 'deploy', itemId: 'missile' },
      { id: 'interceptors', kind: 'hold', holdKind: 'deploy', itemId: 'interceptors' },
      { id: 'disruptor', kind: 'hold', holdKind: 'deploy', itemId: 'disruptor' },
      upgradeSlot(OCC.DEPLOY_WHEEL),
    ]),
    [OCC.SALVAGE_WHEEL]: wheel(OCC.SALVAGE_WHEEL, [
      { id: 'collect', kind: 'hold', holdKind: 'salvage', utilityId: 'collect' },
      { id: 'buildAmmo', kind: 'hold', holdKind: 'salvage', utilityId: 'buildAmmo' },
      { id: 'repair', kind: 'hold', holdKind: 'salvage', utilityId: 'repair' },
      upgradeSlot(OCC.SALVAGE_WHEEL),
    ]),
  };
};

// The wheel's visible slots as arcs of the dial (0..1). Upgrade slots are narrow and only present while
// that menu's offer is ready, so the layout depends on game state.
OCC.wheelLayout = function wheelLayout(wheel, combat, config) {
  const visible = wheel.slots.filter((slot) => slot.kind !== 'upgrade' || OCC.isUpgradeReady(combat.upgrades, slot.menuId, config.upgrades));
  const weightOf = (slot) => (slot.kind === 'upgrade' ? config.wheel.upgradeSlotWeight : 1);
  const totalWeight = visible.reduce((total, slot) => total + weightOf(slot), 0);
  let start = 0;
  return visible.map((slot, index) => {
    const end = start + weightOf(slot) / totalWeight;
    const segment = { slot, index, start, end: index === visible.length - 1 ? 1 : end };
    start = end;
    return segment;
  });
};

OCC.segmentAt = function segmentAt(layout, position) {
  return layout.find((segment) => position < segment.end) || layout[layout.length - 1];
};

OCC.positionInSegment = function positionInSegment(segment, position) {
  return (position - segment.start) / (segment.end - segment.start);
};

// position: 0..1 around the current wheel, starting at the top.
// isHolding: a hold slot is being held; the dial is frozen until release. heldSlot: which one.
// isIdleSectionArmed: the COMMAND dial crossed a section boundary since the last tap, so the next boundary completes
// an untouched section. The run starts with the dial on a boundary, so the first section already counts.
OCC.createNav = function createNav() {
  return {
    wheelId: OCC.MAIN_WHEEL, position: 0, mainPosition: 0, lapsPassed: 0, holdTimer: 0,
    isHolding: false, heldSlot: null, isIdleSectionArmed: true,
  };
};

// Advances the dial. Events: 'step' on crossing into a new slot, 'lap' on passing the top,
// 'idleSection' when an energy-charging wheel completes a full section with no tap.
OCC.updateNav = function updateNav(nav, wheel, layout, dt) {
  if (nav.isHolding) return { nav, events: [] };
  if (nav.holdTimer > 0) {
    return { nav: { ...nav, holdTimer: Math.max(0, nav.holdTimer - dt) }, events: [] };
  }
  const previousSlotId = OCC.segmentAt(layout, nav.position).slot.id;
  const advanced = nav.position + dt / wheel.lapSeconds;
  const hasLapped = advanced >= 1;
  const next = { ...nav, position: advanced % 1, lapsPassed: nav.lapsPassed + (hasLapped ? 1 : 0) };
  const events = [];
  if (hasLapped) events.push('lap');
  const hasCrossedBoundary = OCC.segmentAt(layout, next.position).slot.id !== previousSlotId;
  if (hasCrossedBoundary) events.push('step');
  if (hasCrossedBoundary && wheel.chargesEnergyOnIdleSection) {
    if (nav.isIdleSectionArmed) events.push('idleSection');
    next.isIdleSectionArmed = true;
  }
  return { nav: next, events };
};

function returnToMain(nav, holdSeconds) {
  return { ...nav, wheelId: OCC.MAIN_WHEEL, position: nav.mainPosition, lapsPassed: 0, holdTimer: holdSeconds, isHolding: false, heldSlot: null };
}

OCC.returnToMainWheel = function returnToMainWheel(nav, config) {
  return returnToMain(nav, config.wheel.selectHoldSeconds);
};

// Tap (press). Returns { nav, action }: action is the chosen slot plus how it was chosen.
OCC.selectSlot = function selectSlot(tappedNav, wheel, layout, config) {
  // Any tap breaks the current idle section.
  const nav = { ...tappedNav, isIdleSectionArmed: false };
  const segment = OCC.segmentAt(layout, nav.position);
  const { slot } = segment;
  const holdSeconds = config.wheel.selectHoldSeconds;
  if (slot.kind === 'enter') {
    // Sub-wheels always start at slot 1 (at the top); only the main wheel resumes.
    const entered = { ...nav, wheelId: slot.target, position: 0, mainPosition: nav.position, lapsPassed: 0, holdTimer: holdSeconds };
    return { nav: entered, action: slot };
  }
  if (slot.kind === 'hold') return { nav: { ...nav, isHolding: true, heldSlot: slot }, action: slot };
  const isSweetSpot = Boolean(wheel.hasSweetSpots) && slot.kind === 'energy'
    && OCC.positionInSegment(segment, nav.position) >= 1 - config.energy.sweetSpotFraction;
  return { nav: returnToMain(nav, holdSeconds), action: { ...slot, isSweetSpot } };
};

// Release of a held slot. Returns { nav, action } where action is the slot that was held, or null.
OCC.releaseHold = function releaseHold(nav, config) {
  if (!nav.isHolding) return { nav, action: null };
  return { nav: returnToMain(nav, config.wheel.selectHoldSeconds), action: nav.heldSlot };
};
