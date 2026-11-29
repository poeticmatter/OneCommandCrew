// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');

global.window = global;
['config', 'format', 'wheels', 'shields', 'enemy', 'units', 'materials', 'utility', 'upgrades', 'combat', 'run-log']
  .forEach((file) => require(`../js/game/${file}.js`));

const config = OCC.CONFIG;
const wheels = OCC.buildWheels(config);

function enter(wheelId) {
  const mainIndex = wheels[OCC.MAIN_WHEEL].slots.findIndex((slot) => slot.target === wheelId);
  const nav = { ...OCC.createNav(), position: (mainIndex + 0.5) / 4 };
  return OCC.selectSlot(nav, wheels, config).nav;
}

function atPosition(nav, position) {
  return { ...nav, position, holdTimer: 0 };
}

test('entering Weapons puts the dial on Lasers so you can fire immediately', () => {
  const { action } = OCC.selectSlot(enter(OCC.WEAPONS_WHEEL), wheels, config);
  assert.strictEqual(action.weaponId, 'laser');
});

test('every action returns to the main wheel where the dial left it', () => {
  const inWeapons = enter(OCC.WEAPONS_WHEEL);
  const { nav } = OCC.selectSlot(inWeapons, wheels, config);
  assert.strictEqual(nav.wheelId, OCC.MAIN_WHEEL);
  assert.strictEqual(nav.position, inWeapons.mainPosition);
});

test('tapping in the last 5% of a weapon slot is a sweet spot; earlier is not', () => {
  const nav = enter(OCC.WEAPONS_WHEEL);
  assert.ok(OCC.selectSlot(atPosition(nav, 0.249), wheels, config).action.isSweetSpot);
  assert.ok(!OCC.selectSlot(atPosition(nav, 0.2), wheels, config).action.isSweetSpot);
});

test('an untouched full section of COMMAND is an idle section', () => {
  const nav = { ...OCC.createNav(), position: 0.3 };
  const result = OCC.updateNav(nav, wheels, wheels[OCC.MAIN_WHEEL].lapSeconds * 0.05);
  assert.ok(result.events.includes('idleSection'));
});

test('after a tap, the next section boundary only starts the idle section', () => {
  const tapped = OCC.selectSlot({ ...OCC.createNav(), position: 0.1 }, wheels, config).nav; // enter WEAPONS
  const back = OCC.selectSlot(tapped, wheels, config).nav; // fire lasers, back on COMMAND
  const result = OCC.updateNav({ ...back, position: 0.32, holdTimer: 0 }, wheels, 0.1);
  assert.ok(result.events.includes('step'));
  assert.ok(!result.events.includes('idleSection'));
  assert.ok(result.nav.isIdleSectionArmed);
});

test('each shield charge adds less than the one before', () => {
  const at = (charge) => OCC.shieldReduction({ charge }, 'laser', config.shields);
  assert.ok(at(1) - at(0) > at(2) - at(1));
});

test('shields never stop all the damage', () => {
  assert.ok(OCC.shieldReduction({ charge: 1000 }, 'laser', config.shields) < 1);
});

test('shield charge decays over time', () => {
  const shield = OCC.decayShield({ charge: 2 }, config.shields.decaySecondsPerCharge, config.shields);
  assert.strictEqual(shield.charge, 1);
});

test('railgun puts most of its damage into the exposed system', () => {
  const combat = OCC.createCombat(config);
  const { events } = OCC.applyFire(combat, 'railgun', false, config);
  const fire = events.find((event) => event.type === 'playerFire');
  assert.ok(fire.systemDamage > fire.hullDamage);
  assert.strictEqual(fire.systemId, combat.enemy.exposedId);
});

test('lasers hit only the hull', () => {
  const combat = OCC.createCombat(config);
  const { state } = OCC.applyFire(combat, 'laser', false, config);
  assert.deepStrictEqual(state.enemy.systems, combat.enemy.systems);
  assert.ok(state.enemy.hull < combat.enemy.hull);
});

test('firing a missile with no ammo does nothing but report it', () => {
  const combat = OCC.createCombat(config);
  const empty = { ...combat, player: { ...combat.player, ammo: 0 } };
  const { state, events } = OCC.applyFire(empty, 'missile', false, config);
  assert.strictEqual(state.missiles.length, 0);
  assert.strictEqual(events[0].type, 'fireFailed');
});

test('a destroyed system goes offline and the overflow spills onto the hull', () => {
  const combat = OCC.createCombat(config);
  const laser = { ...combat.enemy.systems.laser, hp: 100 };
  const fragile = { ...combat.enemy, systems: { ...combat.enemy.systems, laser } };
  const result = OCC.damageEnemy(fragile, { hullDamage: 0, systemDamage: 1100 }, config.enemy, []);
  assert.ok(!OCC.isSystemOnline(result.enemy.systems.laser));
  assert.strictEqual(result.enemy.hull, combat.enemy.hull - 1000);
});

test('shields reduce enemy lasers more than enemy missiles', () => {
  const shield = { charge: 2 };
  assert.ok(OCC.shieldReduction(shield, 'laser', config.shields) > OCC.shieldReduction(shield, 'missile', config.shields));
});

test('an interceptor drone with no targets hits the hull', () => {
  const combat = OCC.createCombat(config);
  const withDrone = { ...combat, drones: [{ id: 99, owner: 'player', fireTimer: 0.001 }] };
  const events = [];
  OCC.updateDrones(withDrone, 0.01, () => 1, events);
  assert.strictEqual(events[0].targetKind, 'hull');
});

test('run log reports damage the enemy prevented by intercepting your missiles', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, { type: 'droneShot', owner: 'enemy', droneId: 1, targetKind: 'missile', targetId: 2, missileDamage: 50000 });
  const combat = { ...OCC.createCombat(config), outcome: 'lost', elapsed: 2 };
  const text = OCC.formatRunLog(runLog, combat, { config });
  assert.match(text, /Enemy prevented \(intercepts\):\s+50,000/);
});


function holding(utilityId, overrides = {}) {
  const combat = OCC.createCombat(config);
  const base = { ...combat, player: { ...combat.player, ...overrides } };
  return OCC.startUtility(base, utilityId).state;
}

test('holding a Utility slot freezes the dial until release', () => {
  const nav = atPosition(enter(OCC.UTILITY_WHEEL), 0.1);
  const held = OCC.selectSlot(nav, wheels, config).nav;
  assert.strictEqual(OCC.updateNav(held, wheels, 1).nav.position, 0.1);
  assert.strictEqual(OCC.releaseHold(held, wheels, config).nav.wheelId, OCC.MAIN_WHEEL);
});

test('repairing without materials still works at a fraction of the rate', () => {
  const damaged = { hull: 10000 };
  const withMats = OCC.updateUtility(holding('repair', { ...damaged, materials: 100 }), 0.1, config, []);
  const without = OCC.updateUtility(holding('repair', { ...damaged, materials: 0 }), 0.1, config, []);
  const ratio = (without.player.hull - 10000) / (withMats.player.hull - 10000);
  assert.ok(Math.abs(ratio - config.utility.repair.noMaterialsRateFraction) < 0.001);
});

test('holding Build Ammo spends materials to make missiles', () => {
  let state = holding('buildAmmo', { materials: 100, ammo: 0 });
  const events = [];
  for (let i = 0; i < 20; i++) state = OCC.updateUtility(state, 0.1, config, events);
  assert.ok(state.player.ammo >= 1);
  assert.ok(state.player.materials < 100);
});

test('a longer Disruption charge jams the enemy system for longer', () => {
  const jamFor = (seconds) => {
    let state = holding('disruption');
    state = OCC.updateUtility(state, seconds, config, []);
    return OCC.endUtility(state, config).events.find((event) => event.type === 'disruptionFired').duration;
  };
  assert.ok(jamFor(2) > jamFor(0.5));
});

test('uncollected materials drift away after their lifetime', () => {
  let state = OCC.spawnMaterials(OCC.createCombat(config), { x: 360, y: 500, value: 3 });
  const events = [];
  state = OCC.updatePickups(state, config.materials.driftLifeSeconds + 0.1, { isCollecting: false, pullMultiplier: 1 }, config, events);
  assert.strictEqual(state.pickups.length, 0);
  assert.strictEqual(events[0].type, 'materialsLost');
});

test('holding Collect pulls materials into the ship', () => {
  let state = OCC.spawnMaterials(OCC.createCombat(config), { x: 360, y: 500, value: 3 });
  const before = state.player.materials;
  for (let i = 0; i < 60; i++) state = OCC.updatePickups(state, 1 / 30, { isCollecting: true, pullMultiplier: 1 }, config, []);
  assert.strictEqual(state.player.materials, before + 3);
});

test('repairing at full hull spends no materials', () => {
  const state = OCC.updateUtility(holding('repair', { materials: 50 }), 0.5, config, []);
  assert.strictEqual(state.player.materials, 50);
});

test('an upgrade pick becomes ready after the interval', () => {
  const events = [];
  const upgrades = OCC.updateUpgradeTimer(OCC.createUpgrades(config.upgrades), config.upgrades.intervalSeconds + 0.1, config.upgrades, events);
  assert.strictEqual(upgrades.ready, 1);
  assert.strictEqual(events[0].type, 'upgradeReady');
});

test('a sweep of the upgrades dial brings the next pick sooner', () => {
  const combat = OCC.createCombat(config);
  const { state } = OCC.applyUpgradeSweep(combat, config.upgrades);
  assert.strictEqual(state.upgrades.timer, combat.upgrades.timer - config.upgrades.sweepBonusSeconds);
});

test('taking an offer with no pick ready is refused', () => {
  const result = OCC.takeUpgrade(OCC.createCombat(config), 0, config);
  assert.strictEqual(result.isTaken, false);
});

test('taking an offer spends the pick, records it and rerolls the offers', () => {
  const combat = OCC.createCombat(config);
  const ready = { ...combat, upgrades: { ...combat.upgrades, ready: 1 } };
  const { state, isTaken } = OCC.takeUpgrade(ready, 1, config);
  assert.ok(isTaken);
  assert.strictEqual(state.upgrades.ready, 0);
  assert.deepStrictEqual(state.upgrades.taken, [combat.upgrades.offers[1]]);
});

test('a dial speed upgrade makes that wheel faster and leaves the base config alone', () => {
  const upgraded = OCC.applyUpgrades(config, ['speed.weapons']);
  assert.ok(upgraded.wheel.secondsPerLapByWheel.weapons < config.wheel.secondsPerLapByWheel.weapons);
  assert.strictEqual(config.wheel.secondsPerLapByWheel.weapons, 3.6);
});

test('a hull upgrade raises max hull and current hull by the same amount', () => {
  const combat = OCC.createCombat(config);
  const offers = ['laserDamage', 'speed.main', 'hull'];
  const ready = { ...combat, upgrades: { ...combat.upgrades, ready: 1, offers } };
  const { state } = OCC.takeUpgrade(ready, 2, config);
  assert.strictEqual(state.player.hull, Math.round(config.player.maxHull * 1.1));
});

test('the offers are one stat, one dial speed and one effect upgrade', () => {
  const { offers } = OCC.createUpgrades(config.upgrades);
  assert.deepStrictEqual(offers.map((id) => OCC.upgradeById(id).category), ['stat', 'speed', 'effect']);
});
