// Wheel definitions and the continuous dial. Pure functions: each returns a new nav state.
window.OCC = window.OCC || {};

OCC.MAIN_WHEEL = 'main';
OCC.WEAPONS_WHEEL = 'weapons';
OCC.POWER_WHEEL = 'power';
OCC.UTILITY_WHEEL = 'utility';

function lapSecondsFor(config, wheelId) {
  const seconds = config.wheel.secondsPerLapByWheel[wheelId];
  if (!(seconds > 0)) throw new Error(`config.wheel.secondsPerLapByWheel.${wheelId} must be a positive number`);
  return seconds;
}

OCC.buildWheels = function buildWheels(config) {
  return {
    [OCC.MAIN_WHEEL]: {
      id: OCC.MAIN_WHEEL, title: 'COMMAND', color: '#e8ecff', lapSeconds: lapSecondsFor(config, OCC.MAIN_WHEEL),
      slots: [
        { kind: 'enter', target: OCC.WEAPONS_WHEEL, label: 'WEAPONS', color: '#ff4d6d' },
        { kind: 'enter', target: OCC.POWER_WHEEL, label: 'POWER', color: '#ffd23f' },
        { kind: 'enter', target: OCC.UTILITY_WHEEL, label: 'UTILITY', color: '#3fd0ff' },
        { kind: 'disabled', label: 'UPGRADES', color: '#c9a2ff' },
      ],
    },
    [OCC.WEAPONS_WHEEL]: {
      id: OCC.WEAPONS_WHEEL, title: 'WEAPONS', color: '#ff4d6d', hint: 'tap at the end', lapSeconds: lapSecondsFor(config, OCC.WEAPONS_WHEEL),
      hasSweetSpots: true,
      slots: [
        { kind: 'fire', weaponId: 'laser', label: 'LASERS', color: '#ff4d6d' },
        { kind: 'fire', weaponId: 'railgun', label: 'RAILGUN', color: '#ff8a3d' },
        { kind: 'fire', weaponId: 'missile', label: 'MISSILES', color: '#ffb000' },
        { kind: 'fire', weaponId: 'interceptors', label: 'INTERCEPT', color: '#ffe066' },
      ],
    },
    [OCC.POWER_WHEEL]: {
      id: OCC.POWER_WHEEL, title: 'POWER', color: '#ffd23f', hint: 'laps = boost', lapSeconds: lapSecondsFor(config, OCC.POWER_WHEEL),
      hasLapMark: true,
      slots: [
        { kind: 'power', systemId: 'shields', label: 'SHIELDS', color: '#7cf2c8' },
        { kind: 'power', systemId: 'weapons', label: 'WEAPONS', color: '#ff6b8a' },
        { kind: 'power', systemId: 'mechanics', label: 'MECHANICS', color: '#3fd0ff' },
      ],
    },
    [OCC.UTILITY_WHEEL]: {
      id: OCC.UTILITY_WHEEL, title: 'UTILITY', color: '#3fd0ff', hint: 'hold', lapSeconds: lapSecondsFor(config, OCC.UTILITY_WHEEL),
      slots: [
        { kind: 'hold', utilityId: 'repair', label: 'REPAIR', color: '#2fd18a' },
        { kind: 'hold', utilityId: 'buildAmmo', label: 'AMMO', color: '#ffb000' },
        { kind: 'hold', utilityId: 'collect', label: 'COLLECT', color: '#3fd0ff' },
        { kind: 'hold', utilityId: 'disruption', label: 'DISRUPT', color: '#c9a2ff' },
      ],
    },
  };
};

// position: 0..1 around the current wheel, starting at the top (the lap mark).
OCC.createNav = function createNav() {
  // isHolding: a Utility slot is being held; the dial is frozen until release.
  return { wheelId: OCC.MAIN_WHEEL, position: 0, mainPosition: 0, lapsPassed: 0, holdTimer: 0, isHolding: false };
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

// Advances the dial. Events: 'step' when it crosses into a new slot, 'lap' when it passes the mark.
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
  if (OCC.currentSlotIndex(next, wheels) !== previousSlot) events.push('step');
  return { nav: next, events };
};

function returnToMain(nav, holdSeconds) {
  return { ...nav, wheelId: OCC.MAIN_WHEEL, position: nav.mainPosition, lapsPassed: 0, holdTimer: holdSeconds };
}

// Tap. Returns { nav, action }: action is the chosen slot plus how it was chosen.
OCC.selectSlot = function selectSlot(nav, wheels, config) {
  const wheel = wheels[nav.wheelId];
  const slot = OCC.currentSlot(nav, wheels);
  const holdSeconds = config.wheel.selectHoldSeconds;
  if (slot.kind === 'disabled') return { nav, action: slot };
  if (slot.kind === 'enter') {
    // Sub-wheels always start at slot 1 (and at the Power lap mark); only the main wheel resumes.
    const entered = { ...nav, wheelId: slot.target, position: 0, mainPosition: nav.position, lapsPassed: 0, holdTimer: holdSeconds };
    return { nav: entered, action: slot };
  }
  if (slot.kind === 'hold') return { nav: { ...nav, isHolding: true }, action: slot };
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
