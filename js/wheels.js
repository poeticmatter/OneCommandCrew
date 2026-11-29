// Wheel definitions and highlight navigation. Pure functions: each returns a new nav state.
window.OCC = window.OCC || {};

OCC.MAIN_WHEEL = 'main';
OCC.DEFENSE_WHEEL = 'defense';

function stepSecondsFor(config, wheelId) {
  const stepSeconds = config.wheel.stepSecondsByWheel[wheelId];
  if (!(stepSeconds > 0)) throw new Error(`config.wheel.stepSecondsByWheel.${wheelId} must be a positive number`);
  return stepSeconds;
}

OCC.buildWheels = function buildWheels(config) {
  const wheels = {};
  const backSlot = { kind: 'back', label: 'BACK', color: '#6b7390' };

  const mainSlots = config.weapons.map((weapon) => ({
    kind: 'enter', target: weapon.id, label: weapon.name, color: weapon.color,
  }));
  mainSlots.push({ kind: 'enter', target: OCC.DEFENSE_WHEEL, label: config.defense.name, color: config.defense.color });
  wheels[OCC.MAIN_WHEEL] = { id: OCC.MAIN_WHEEL, title: 'COMMAND', color: '#e8ecff', slots: mainSlots, stepSeconds: stepSecondsFor(config, OCC.MAIN_WHEEL) };

  config.weapons.forEach((weapon, weaponIndex) => {
    const fireSlots = weapon.damage.map((damage, power) => ({
      kind: 'fire', weaponIndex, power, damage,
      label: `${weapon.name} ${power + 1}`, color: weapon.color,
    }));
    wheels[weapon.id] = {
      id: weapon.id, title: weapon.name, color: weapon.color, slots: [...fireSlots, backSlot],
      stepSeconds: stepSecondsFor(config, weapon.id),
    };
  });

  const attackColorById = Object.fromEntries(config.enemyAttacks.types.map((type) => [type.id, type.color]));
  const defendSlots = config.defense.slots.map((slot, defenseIndex) => ({
    kind: 'defend', defenseIndex, label: slot.name, color: attackColorById[slot.blocks],
    durationSeconds: slot.durationSeconds,
  }));
  wheels[OCC.DEFENSE_WHEEL] = {
    id: OCC.DEFENSE_WHEEL, title: config.defense.name, color: config.defense.color, slots: [...defendSlots, backSlot],
    stepSeconds: stepSecondsFor(config, OCC.DEFENSE_WHEEL),
  };
  return wheels;
};

OCC.createNav = function createNav() {
  return { wheelId: OCC.MAIN_WHEEL, index: 0, mainIndex: 0, stepTimer: 0, holdTimer: 0 };
};

OCC.currentSlot = function currentSlot(nav, wheels) {
  return wheels[nav.wheelId].slots[nav.index];
};

function returnToMain(nav) {
  return { ...nav, wheelId: OCC.MAIN_WHEEL, index: nav.mainIndex, stepTimer: 0 };
}

// Advances time. Returns { nav, events } where events are 'step' and/or 'autoBack'.
OCC.updateNav = function updateNav(nav, wheels, dt, wheelConfig) {
  if (nav.holdTimer > 0) {
    return { nav: { ...nav, holdTimer: Math.max(0, nav.holdTimer - dt) }, events: [] };
  }
  const { stepSeconds } = wheels[nav.wheelId];
  const stepTimer = nav.stepTimer + dt;
  if (stepTimer < stepSeconds) {
    return { nav: { ...nav, stepTimer }, events: [] };
  }
  const slotCount = wheels[nav.wheelId].slots.length;
  const stepped = { ...nav, stepTimer: stepTimer - stepSeconds, index: (nav.index + 1) % slotCount };
  const landedOnBack = OCC.currentSlot(stepped, wheels).kind === 'back';
  if (landedOnBack && wheelConfig.backMode === 'auto') {
    return { nav: returnToMain(stepped), events: ['autoBack'] };
  }
  return { nav: stepped, events: ['step'] };
};

// Tap on the highlighted slot. Returns { nav, action } — action is the slot that was chosen.
OCC.selectSlot = function selectSlot(nav, wheels, wheelConfig) {
  const slot = OCC.currentSlot(nav, wheels);
  const held = { ...nav, holdTimer: wheelConfig.selectHoldSeconds };
  if (slot.kind === 'enter') {
    // Sub-wheels always start at slot 1 so strength always costs waiting; only the main wheel resumes.
    return { nav: { ...held, wheelId: slot.target, index: 0, mainIndex: nav.index, stepTimer: 0 }, action: slot };
  }
  return { nav: { ...returnToMain(nav), holdTimer: wheelConfig.selectHoldSeconds }, action: slot };
};
