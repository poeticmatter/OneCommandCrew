// Wheel definitions and the continuous dial. Pure functions: each returns a new nav state.
window.OCC = window.OCC || {};

OCC.MAIN_WHEEL = 'main';
OCC.WEAPONS_WHEEL = 'weapons';
OCC.UTILITY_WHEEL = 'utility';
OCC.UPGRADES_WHEEL = 'upgrades';

function lapSecondsFor(config, wheelId) {
  const seconds = config.wheel.secondsPerLapByWheel[wheelId];
  if (!(seconds > 0)) throw new Error(`config.wheel.secondsPerLapByWheel.${wheelId} must be a positive number`);
  return seconds;
}

// Wheels hold only rules. Titles, labels, hints and colors live in graphics/theme.js, keyed by wheel and slot id.
OCC.buildWheels = function buildWheels(config) {
  const wheel = (id, slots, rules = {}) => ({ id, lapSeconds: lapSecondsFor(config, id), slots, ...rules });
  return {
    // Every full section the dial crosses untouched charges shields (see updateNav 'idleSection').
    [OCC.MAIN_WHEEL]: wheel(OCC.MAIN_WHEEL, [
      { id: 'weapons', kind: 'enter', target: OCC.WEAPONS_WHEEL },
      { id: 'utility', kind: 'enter', target: OCC.UTILITY_WHEEL },
      { id: 'upgrades', kind: 'enter', target: OCC.UPGRADES_WHEEL },
    ], { chargesShieldOnIdleSection: true }),
    [OCC.WEAPONS_WHEEL]: wheel(OCC.WEAPONS_WHEEL, [
      { id: 'laser', kind: 'fire', weaponId: 'laser' },
      { id: 'railgun', kind: 'fire', weaponId: 'railgun' },
      { id: 'missile', kind: 'fire', weaponId: 'missile' },
      { id: 'interceptors', kind: 'fire', weaponId: 'interceptors' },
    ], { hasSweetSpots: true }),
    [OCC.UTILITY_WHEEL]: wheel(OCC.UTILITY_WHEEL, [
      { id: 'repair', kind: 'hold', utilityId: 'repair' },
      { id: 'buildAmmo', kind: 'hold', utilityId: 'buildAmmo' },
      { id: 'collect', kind: 'hold', utilityId: 'collect' },
      { id: 'disruption', kind: 'hold', utilityId: 'disruption' },
    ]),
    // Offers are rolled into combat state; slots point at offer positions. Time slows while this wheel is open.
    [OCC.UPGRADES_WHEEL]: wheel(OCC.UPGRADES_WHEEL, [
      { id: 'offer0', kind: 'upgrade', offerIndex: 0 },
      { id: 'offer1', kind: 'upgrade', offerIndex: 1 },
      { id: 'offer2', kind: 'upgrade', offerIndex: 2 },
      { id: 'back', kind: 'back' },
    ], { hasLapMark: true, isSlowMotion: true }),
  };
};

// position: 0..1 around the current wheel, starting at the top (the lap mark).
OCC.createNav = function createNav() {
  // isHolding: a Utility slot is being held; the dial is frozen until release.
  // isIdleSectionArmed: the COMMAND dial has crossed a section boundary since the last tap, so the next boundary
  // completes an untouched section. The run starts with the dial on a boundary, so the first section already counts.
  return { wheelId: OCC.MAIN_WHEEL, position: 0, mainPosition: 0, lapsPassed: 0, holdTimer: 0, isHolding: false, isIdleSectionArmed: true };
};

OCC.slotIndexAt = function slotIndexAt(position, slotCount) {
  return Math.min(slotCount - 1, Math.floor(position * slotCount));
};

OCC.positionInSlot = function positionInSlot(position, slotCount) {
  return position * slotCount - OCC.slotIndexAt(position, slotCount);
};

OCC.currentSlotIndex = function currentSlotIndex(nav, wheels) {
  return OCC.slotIndexAt(nav.position, wheels[nav.wheelId].slots.length);
};

OCC.currentSlot = function currentSlot(nav, wheels) {
  return wheels[nav.wheelId].slots[OCC.currentSlotIndex(nav, wheels)];
};

// Advances the dial. Events: 'step' when it crosses into a new slot, 'lap' when it passes the mark,
// 'idleSection' when a shield-charging wheel completes a full section with no tap.
OCC.updateNav = function updateNav(nav, wheels, dt) {
  if (nav.isHolding) return { nav, events: [] };
  if (nav.holdTimer > 0) {
    return { nav: { ...nav, holdTimer: Math.max(0, nav.holdTimer - dt) }, events: [] };
  }
  const wheel = wheels[nav.wheelId];
  const previousSlot = OCC.currentSlotIndex(nav, wheels);
  const advanced = nav.position + dt / wheel.lapSeconds;
  const hasLapped = advanced >= 1;
  const next = { ...nav, position: advanced % 1, lapsPassed: nav.lapsPassed + (hasLapped ? 1 : 0) };
  const events = [];
  if (hasLapped) events.push('lap');

  const hasCrossedBoundary = OCC.currentSlotIndex(next, wheels) !== previousSlot;
  if (hasCrossedBoundary) events.push('step');
  if (hasCrossedBoundary && wheel.chargesShieldOnIdleSection) {
    if (nav.isIdleSectionArmed) events.push('idleSection');
    next.isIdleSectionArmed = true;
  }
  return { nav: next, events };
};

function returnToMain(nav, holdSeconds) {
  return { ...nav, wheelId: OCC.MAIN_WHEEL, position: nav.mainPosition, lapsPassed: 0, holdTimer: holdSeconds };
}

// Tap. Returns { nav, action }: action is the chosen slot plus how it was chosen.
OCC.selectSlot = function selectSlot(tappedNav, wheels, config) {
  // Any tap breaks the current idle section.
  const nav = { ...tappedNav, isIdleSectionArmed: false };
  const wheel = wheels[nav.wheelId];
  const slot = OCC.currentSlot(nav, wheels);
  const holdSeconds = config.wheel.selectHoldSeconds;
  if (slot.kind === 'disabled') return { nav, action: slot };
  if (slot.kind === 'enter') {
    // Sub-wheels always start at slot 1 (at the top); only the main wheel resumes.
    const entered = { ...nav, wheelId: slot.target, position: 0, mainPosition: nav.position, lapsPassed: 0, holdTimer: holdSeconds };
    return { nav: entered, action: slot };
  }
  if (slot.kind === 'hold') return { nav: { ...nav, isHolding: true }, action: slot };
  // Whether an upgrade pick leaves the wheel depends on a pick being ready; the caller decides (returnToMainWheel).
  if (slot.kind === 'upgrade') return { nav, action: slot };
  const inSlot = OCC.positionInSlot(nav.position, wheel.slots.length);
  const isSweetSpot = Boolean(wheel.hasSweetSpots) && inSlot >= 1 - config.weapons.sweetSpotFraction;
  return { nav: returnToMain(nav, holdSeconds), action: { ...slot, isSweetSpot, lapsPassed: nav.lapsPassed } };
};

// Release of a held Utility slot. Returns { nav, action } where action is the slot that was held, or null.
OCC.releaseHold = function releaseHold(nav, wheels, config) {
  if (!nav.isHolding) return { nav, action: null };
  const slot = OCC.currentSlot(nav, wheels);
  return { nav: { ...returnToMain(nav, config.wheel.selectHoldSeconds), isHolding: false }, action: slot };
};

OCC.returnToMainWheel = function returnToMainWheel(nav, config) {
  return returnToMain(nav, config.wheel.selectHoldSeconds);
};
