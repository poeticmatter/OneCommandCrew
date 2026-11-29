// Upgrades live inside the three sub-menus. Each menu's meter fills while you're NOT in that menu
// (and pauses while you are); when full, that menu shows a small slot with its one offer.
// Each offer is a pure transform of the run config; effective config = base + every taken upgrade, in order.
window.OCC = window.OCC || {};

function nodeAt(config, path) {
  const keys = path.split('.');
  return { parent: keys.slice(0, -1).reduce((node, key) => node[key], config), key: keys[keys.length - 1] };
}

function scale(path, factor) {
  return (config) => {
    const next = structuredClone(config);
    const { parent, key } = nodeAt(next, path);
    parent[key] *= factor;
    return next;
  };
}

function add(path, amount, { min = -Infinity, max = Infinity } = {}) {
  return (config) => {
    const next = structuredClone(config);
    const { parent, key } = nodeAt(next, path);
    parent[key] = Math.max(min, Math.min(max, parent[key] + amount));
    return next;
  };
}

function compose(...transforms) {
  return (config) => transforms.reduce((next, transform) => transform(next), config);
}

const faster = (wheelId) => scale(`wheel.secondsPerLapByWheel.${wheelId}`, 1 / 1.1);

// Text is shown as-is in a small wheel slot: keep it very short.
const UPGRADE_POOLS = {
  energy: [
    { id: 'laserDamage', text: 'LASER +25%', apply: scale('energy.laser.baseDamage', 1.25) },
    { id: 'railgunDamage', text: 'RAIL +25%', apply: compose(scale('energy.railgun.hullDamage', 1.25), scale('energy.railgun.systemDamage', 1.25)) },
    { id: 'railgunChance', text: 'RAIL SYS +10%', apply: add('energy.railgun.baseSystemChance', 0.1, { max: 0.9 }) },
    { id: 'shieldPool', text: 'SHIELD POOL +25%', apply: compose(scale('energy.shield.basePoolAdded', 1.25), scale('energy.shield.maxPoolAdded', 1.25), scale('energy.shield.poolCapacity', 1.25)) },
    { id: 'shieldStrength', text: 'SHIELD +10%', apply: add('energy.shield.fullLaserReduction', 0.1, { max: 0.9 }) },
    { id: 'sweetSpot', text: 'PERFECT +5%', apply: add('energy.perfectRampFraction', 0.05, { max: 0.45 }) },
    { id: 'speed.energy', text: 'ENERGY DIAL+', apply: faster('energy') },
    { id: 'speed.main', text: 'COMMAND DIAL+', apply: faster('main') },
  ],
  deploy: [
    { id: 'missileDamage', text: 'MISSILE +25%', apply: scale('deploy.missile.damage', 1.25) },
    { id: 'droneDamage', text: 'DRONE +30%', apply: scale('deploy.interceptors.hullDamage', 1.3) },
    { id: 'droneCap', text: 'DRONE CAP +1', apply: add('deploy.interceptors.maxActive', 1) },
    { id: 'disruptorLife', text: 'DISRUPT +30%', apply: scale('deploy.disruptor.lifeSeconds', 1.3) },
    { id: 'fastLoad', text: 'LOAD FASTER', apply: scale('deploy.secondsPerExtra', 0.75) },
    { id: 'ammoCap', text: 'AMMO CAP +4', apply: add('player.maxAmmo', 4) },
    { id: 'speed.deploy', text: 'DEPLOY DIAL+', apply: faster('deploy') },
  ],
  salvage: [
    { id: 'repairRate', text: 'REPAIR +30%', apply: scale('salvage.repair.hullPerSecond', 1.3) },
    { id: 'repairRamp', text: 'RAMP +50%', apply: scale('salvage.repair.rampPerSecond', 1.5) },
    { id: 'salvageYield', text: 'SALVAGE +50%', apply: compose(scale('materials.hullDamagePerMaterial', 1 / 1.5), scale('materials.systemDamagePerMaterial', 1 / 1.5)) },
    { id: 'cheapAmmo', text: 'AMMO -2 MATS', apply: add('salvage.buildAmmo.materialsPerAmmo', -2, { min: 2 }) },
    { id: 'longDrift', text: 'DRIFT +5s', apply: add('materials.driftLifeSeconds', 5) },
    { id: 'hull', text: 'HULL +10%', apply: scale('player.maxHull', 1.1) },
    { id: 'speed.salvage', text: 'SALVAGE DIAL+', apply: faster('salvage') },
  ],
};

OCC.ALL_UPGRADE_IDS = Object.values(UPGRADE_POOLS).flat().map((upgrade) => upgrade.id);

const UPGRADES_BY_ID = Object.fromEntries(Object.values(UPGRADE_POOLS).flat().map((upgrade) => [upgrade.id, upgrade]));

OCC.upgradeById = function upgradeById(upgradeId) {
  const upgrade = UPGRADES_BY_ID[upgradeId];
  if (!upgrade) throw new Error(`Unknown upgrade "${upgradeId}"`);
  return upgrade;
};

function rollOffer(menuId) {
  const pool = UPGRADE_POOLS[menuId];
  return pool[Math.floor(Math.random() * pool.length)].id;
}

OCC.createUpgrades = function createUpgrades() {
  const meters = {};
  const offers = {};
  OCC.SUB_MENUS.forEach((menuId) => {
    meters[menuId] = 0;
    offers[menuId] = rollOffer(menuId);
  });
  return { meters, offers, taken: [] };
};

OCC.isUpgradeReady = function isUpgradeReady(upgrades, menuId, upgradeConfig) {
  return upgrades.meters[menuId] >= upgradeConfig.meterSeconds;
};

OCC.applyUpgrades = function applyUpgrades(baseConfig, takenIds) {
  return takenIds.reduce((config, upgradeId) => OCC.upgradeById(upgradeId).apply(config), baseConfig);
};

// activeMenuId: the sub-menu the dial is in (its meter pauses), or null on COMMAND.
OCC.updateUpgradeMeters = function updateUpgradeMeters(upgrades, dt, activeMenuId, upgradeConfig, events) {
  const meters = { ...upgrades.meters };
  OCC.SUB_MENUS.forEach((menuId) => {
    if (menuId === activeMenuId || meters[menuId] >= upgradeConfig.meterSeconds) return;
    meters[menuId] = Math.min(upgradeConfig.meterSeconds, meters[menuId] + dt);
    if (meters[menuId] >= upgradeConfig.meterSeconds) events.push({ type: 'upgradeReady', menuId, upgradeId: upgrades.offers[menuId] });
  });
  return { ...upgrades, meters };
};

// baseConfig is needed to resolve the new max hull for HULL upgrades (current hull rises by the same amount).
OCC.takeUpgrade = function takeUpgrade(state, menuId, baseConfig) {
  const { upgrades } = state;
  const upgradeId = upgrades.offers[menuId];
  const taken = [...upgrades.taken, upgradeId];
  const maxHullBefore = OCC.applyUpgrades(baseConfig, upgrades.taken).player.maxHull;
  const maxHullAfter = OCC.applyUpgrades(baseConfig, taken).player.maxHull;
  const player = { ...state.player, hull: state.player.hull + (maxHullAfter - maxHullBefore) };
  const next = {
    ...state, player,
    upgrades: { taken, meters: { ...upgrades.meters, [menuId]: 0 }, offers: { ...upgrades.offers, [menuId]: rollOffer(menuId) } },
  };
  return { state: next, events: [{ type: 'upgradeTaken', menuId, upgradeId, text: OCC.upgradeById(upgradeId).text }] };
};
