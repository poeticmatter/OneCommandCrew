// Upgrades: timed windows grant picks; each offer is a pure transform of the run config.
// The run's effective config = base config with every taken upgrade applied in order (see applyUpgrades).
window.OCC = window.OCC || {};

const SPEED_UPGRADE_WHEELS = ['main', 'weapons', 'utility'];
const OFFER_CATEGORIES = ['stat', 'speed', 'effect'];

function scale(path, factor) {
  return (config) => {
    const next = structuredClone(config);
    const keys = path.split('.');
    const parent = keys.slice(0, -1).reduce((node, key) => node[key], next);
    parent[keys[keys.length - 1]] *= factor;
    return next;
  };
}

function add(path, amount, { min = -Infinity, max = Infinity } = {}) {
  return (config) => {
    const next = structuredClone(config);
    const keys = path.split('.');
    const parent = keys.slice(0, -1).reduce((node, key) => node[key], next);
    const key = keys[keys.length - 1];
    parent[key] = Math.max(min, Math.min(max, parent[key] + amount));
    return next;
  };
}

function compose(...transforms) {
  return (config) => transforms.reduce((next, transform) => transform(next), config);
}

// Text is shown as-is on the wheel: keep it very short.
const UPGRADE_POOL = [
  { id: 'laserDamage', category: 'stat', text: 'LASERS +25%', apply: scale('weapons.laser.hullDamage', 1.25) },
  { id: 'railgunDamage', category: 'stat', text: 'RAILGUN +25%', apply: scale('weapons.railgun.damage', 1.25) },
  { id: 'missileDamage', category: 'stat', text: 'MISSILES +25%', apply: scale('weapons.missile.damage', 1.25) },
  { id: 'droneDamage', category: 'stat', text: 'DRONE DMG +30%', apply: scale('weapons.interceptors.hullDamage', 1.3) },
  { id: 'repairRate', category: 'stat', text: 'REPAIR +30%', apply: scale('utility.repair.hullPerSecond', 1.3) },
  { id: 'shieldStep', category: 'stat', text: 'SHIELD LAPS +25%', apply: add('shields.stepFraction', 0.1, { max: 0.8 }) },

  { id: 'sweetSpot', category: 'effect', text: 'PERFECT ZONE +5%', apply: add('weapons.sweetSpotFraction', 0.05, { max: 0.4 }) },
  { id: 'droneCap', category: 'effect', text: 'DRONE CAP +1', apply: add('weapons.interceptors.maxActive', 1) },
  { id: 'jamCap', category: 'effect', text: 'JAM CAP +4s', apply: add('utility.disruption.maxDisableSeconds', 4) },
  { id: 'shieldLasts', category: 'effect', text: 'SHIELD LASTS +33%', apply: scale('shields.decaySecondsPerCharge', 4 / 3) },
  { id: 'ammoCap', category: 'effect', text: 'AMMO CAP +4', apply: add('player.maxMissileAmmo', 4) },
  { id: 'salvage', category: 'effect', text: 'SALVAGE +50%', apply: compose(scale('materials.hullDamagePerMaterial', 1 / 1.5), scale('materials.systemDamagePerMaterial', 1 / 1.5)) },
  { id: 'cheapAmmo', category: 'effect', text: 'AMMO COST -2', apply: add('utility.buildAmmo.materialsPerMissile', -2, { min: 2 }) },
  { id: 'longDrift', category: 'effect', text: 'DRIFT +5s', apply: add('materials.driftLifeSeconds', 5) },
  { id: 'hull', category: 'effect', text: 'HULL +10%', apply: scale('player.maxHull', 1.1) },
  { id: 'missileShield', category: 'effect', text: 'MSL SHIELD +10%', apply: add('shields.maxMissileReduction', 0.1, { max: 0.7 }) },
  { id: 'repairRamp', category: 'effect', text: 'REPAIR RAMP +50%', apply: scale('utility.repair.rampPerSecond', 1.5) },

  ...SPEED_UPGRADE_WHEELS.map((wheelId) => ({
    id: `speed.${wheelId}`, category: 'speed', text: `${wheelId.toUpperCase()} DIAL +10%`,
    apply: scale(`wheel.secondsPerLapByWheel.${wheelId}`, 1 / 1.1),
  })),
];

const UPGRADES_BY_ID = Object.fromEntries(UPGRADE_POOL.map((upgrade) => [upgrade.id, upgrade]));

OCC.upgradeById = function upgradeById(upgradeId) {
  const upgrade = UPGRADES_BY_ID[upgradeId];
  if (!upgrade) throw new Error(`Unknown upgrade "${upgradeId}"`);
  return upgrade;
};

// One offer per category (stat · speed · effect), so later slots are the bigger, rule-changing ones.
function rollOffers() {
  return OFFER_CATEGORIES.map((category) => {
    const options = UPGRADE_POOL.filter((upgrade) => upgrade.category === category);
    return options[Math.floor(Math.random() * options.length)].id;
  });
}

OCC.createUpgrades = function createUpgrades(upgradeConfig) {
  return { timer: upgradeConfig.intervalSeconds, ready: 0, offers: rollOffers(), taken: [] };
};

OCC.applyUpgrades = function applyUpgrades(baseConfig, takenIds) {
  return takenIds.reduce((config, upgradeId) => OCC.upgradeById(upgradeId).apply(config), baseConfig);
};

OCC.updateUpgradeTimer = function updateUpgradeTimer(upgrades, dt, upgradeConfig, events) {
  const timer = upgrades.timer - dt;
  if (timer > 0) return { ...upgrades, timer };
  events.push({ type: 'upgradeReady', readyAfter: upgrades.ready + 1 });
  return { ...upgrades, timer: timer + upgradeConfig.intervalSeconds, ready: upgrades.ready + 1 };
};

// A full sweep of the Upgrades dial brings the next window sooner.
OCC.applyUpgradeSweep = function applyUpgradeSweep(state, upgradeConfig) {
  const timer = Math.max(0.01, state.upgrades.timer - upgradeConfig.sweepBonusSeconds);
  const event = { type: 'upgradeSweep', secondsCut: state.upgrades.timer - timer, timerAfter: timer };
  return { state: { ...state, upgrades: { ...state.upgrades, timer } }, events: [event] };
};

// Takes an offer if a pick is ready. baseConfig is needed to resolve the new max hull for HULL upgrades.
OCC.takeUpgrade = function takeUpgrade(state, offerIndex, baseConfig) {
  const { upgrades } = state;
  const upgradeId = upgrades.offers[offerIndex];
  if (upgrades.ready <= 0) {
    return { state, events: [{ type: 'upgradeLocked', upgradeId, secondsLeft: upgrades.timer }], isTaken: false };
  }
  const taken = [...upgrades.taken, upgradeId];
  const maxHullBefore = OCC.applyUpgrades(baseConfig, upgrades.taken).player.maxHull;
  const maxHullAfter = OCC.applyUpgrades(baseConfig, taken).player.maxHull;
  const player = { ...state.player, hull: state.player.hull + (maxHullAfter - maxHullBefore) };
  const next = { ...state, player, upgrades: { ...upgrades, ready: upgrades.ready - 1, taken, offers: rollOffers() } };
  return { state: next, events: [{ type: 'upgradeTaken', upgradeId, text: OCC.upgradeById(upgradeId).text }], isTaken: true };
};
