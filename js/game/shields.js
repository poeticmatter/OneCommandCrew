// Shields: built by idling. Each untouched section of the COMMAND dial adds one charge; charge decays over time.
// Strength has diminishing returns and never reaches 100%: each charge closes stepFraction of the gap to the max.
window.OCC = window.OCC || {};

OCC.createShield = function createShield() {
  return { charge: 0 };
};

OCC.addShieldCharge = function addShieldCharge(shield) {
  return { ...shield, charge: shield.charge + 1 };
};

OCC.decayShield = function decayShield(shield, dt, shieldConfig) {
  return { ...shield, charge: Math.max(0, shield.charge - dt / shieldConfig.decaySecondsPerCharge) };
};

// attackKind: 'laser' (lasers and similar, including drone fire) or 'missile'.
OCC.shieldReduction = function shieldReduction(shield, attackKind, shieldConfig) {
  const max = attackKind === 'missile' ? shieldConfig.maxMissileReduction : shieldConfig.maxLaserReduction;
  return max * (1 - Math.pow(1 - shieldConfig.stepFraction, shield.charge));
};
