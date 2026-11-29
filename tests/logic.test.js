// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');

global.window = global;
['config', 'format', 'wheels', 'energy', 'enemy', 'units', 'disruptors', 'materials', 'salvage', 'deploy', 'hold', 'upgrades', 'combat', 'player-actions', 'run-log']
  .forEach((file) => require(`../js/game/${file}.js`));

const config = OCC.CONFIG;
const wheels = OCC.buildWheels(config);
const fresh = () => OCC.createCombat(config);
const layoutOf = (wheelId, combat = fresh()) => OCC.wheelLayout(wheels[wheelId], combat, config);

function select(nav, combat = fresh()) {
  return OCC.selectSlot(nav, layoutOf(nav.wheelId, combat), config);
}

function enter(wheelId) {
  const segment = layoutOf(OCC.MAIN_WHEEL).find((candidate) => candidate.slot.target === wheelId);
  return select({ ...OCC.createNav(), position: (segment.start + segment.end) / 2 }).nav;
}

function withPlayer(overrides, combat = fresh()) {
  return { ...combat, player: { ...combat.player, ...overrides } };
}

// --- Dial -------------------------------------------------------------------

test('entering Energy puts the dial on Laser so you can fire immediately', () => {
  assert.strictEqual(select(enter(OCC.ENERGY_WHEEL)).action.actionId, 'laser');
});

test('an Energy action returns to COMMAND where the dial left it', () => {
  const inEnergy = enter(OCC.ENERGY_WHEEL);
  const { nav } = select(inEnergy);
  assert.strictEqual(nav.wheelId, OCC.MAIN_WHEEL);
  assert.strictEqual(nav.position, inEnergy.mainPosition);
});

test('an Energy tap reports where in the slot it landed', () => {
  const nav = enter(OCC.ENERGY_WHEEL);
  const laser = layoutOf(OCC.ENERGY_WHEEL)[0];
  const middle = (laser.start + laser.end) / 2;
  assert.ok(Math.abs(select({ ...nav, position: middle }).action.positionInSlot - 0.5) < 1e-9);
});

test('an untouched full section of COMMAND stores energy', () => {
  const result = OCC.updateNav({ ...OCC.createNav(), position: 0.3 }, wheels.main, layoutOf('main'), 0.2);
  assert.ok(result.events.includes('idleSection'));
});

test('after a tap, the next section boundary only starts the idle section', () => {
  const back = select(enter(OCC.ENERGY_WHEEL)).nav;
  const result = OCC.updateNav({ ...back, position: 0.32, holdTimer: 0 }, wheels.main, layoutOf('main'), 0.1);
  assert.ok(result.events.includes('step'));
  assert.ok(!result.events.includes('idleSection'));
});

test('holding a Deploy slot freezes the dial until release', () => {
  const held = select({ ...enter(OCC.DEPLOY_WHEEL), position: 0.1, holdTimer: 0 }).nav;
  assert.strictEqual(OCC.updateNav(held, wheels.deploy, layoutOf('deploy'), 1).nav.position, 0.1);
  assert.strictEqual(OCC.releaseHold(held, config).nav.wheelId, OCC.MAIN_WHEEL);
});

test('the small upgrade slot only appears when that menu\'s meter is full', () => {
  const combat = fresh();
  assert.ok(!layoutOf('energy', combat).some((segment) => segment.slot.kind === 'upgrade'));
  const ready = { ...combat, upgrades: { ...combat.upgrades, meters: { ...combat.upgrades.meters, energy: config.upgrades.meterSeconds } } };
  const layout = layoutOf('energy', ready);
  const upgrade = layout.find((segment) => segment.slot.kind === 'upgrade');
  assert.ok(upgrade && upgrade.end - upgrade.start < layout[0].end - layout[0].start);
});

// --- Energy -----------------------------------------------------------------

test('an Energy tap away from the middle spends all stored energy', () => {
  const { state } = OCC.applyEnergyAction(withPlayer({ energy: 5 }), 'laser', 0.9, config);
  assert.strictEqual(state.player.energy, 0);
});

test('energy actions still work with no energy', () => {
  const { events } = OCC.applyEnergyAction(fresh(), 'laser', 0.9, config);
  assert.strictEqual(events.find((event) => event.type === 'playerFire').damage, config.energy.laser.baseDamage);
});

test('each extra energy adds less laser damage than the one before', () => {
  const at = (energy) => OCC.laserDamageFor(energy, config.energy);
  assert.ok(at(1) - at(0) > at(2) - at(1));
});

test('a tap at the exact middle gets the full effect but spends only half', () => {
  const full = OCC.applyEnergyAction(withPlayer({ energy: 4 }), 'laser', 0.9, config).events.find((event) => event.type === 'playerFire');
  const { state, events } = OCC.applyEnergyAction(withPlayer({ energy: 4 }), 'laser', 0.5, config);
  assert.strictEqual(events.find((event) => event.type === 'playerFire').damage, full.damage);
  assert.ok(Math.abs(state.player.energy - 2) < 1e-9);
});

test('approaching the middle saves part of the energy; just past it saves none', () => {
  const ramp = config.energy.perfectRampFraction;
  const nearly = OCC.energySpendFraction(0.5 - ramp / 2, config.energy);
  assert.ok(nearly > config.energy.perfectSpendFraction && nearly < 1);
  assert.strictEqual(OCC.energySpendFraction(0.51, config.energy), 1);
  assert.strictEqual(OCC.energySpendFraction(0.5 - ramp - 0.01, config.energy), 1);
});

test('more energy makes the shield stronger and longer, never total', () => {
  const weak = OCC.shieldFor(0, config.energy);
  const strong = OCC.shieldFor(10, config.energy);
  assert.ok(strong.laserReduction > weak.laserReduction && strong.durationSeconds > weak.durationSeconds);
  assert.ok(OCC.shieldFor(1000, config.energy).laserReduction < 1);
});

test('shields reduce enemy lasers more than enemy missiles', () => {
  const shield = OCC.shieldFor(2, config.energy);
  assert.ok(OCC.shieldReduction(shield, 'laser') > OCC.shieldReduction(shield, 'missile'));
});

test('a raised shield expires after its duration', () => {
  const shield = OCC.shieldFor(0, config.energy);
  assert.strictEqual(OCC.updateShield(shield, shield.durationSeconds + 0.1, []), null);
});

test('railgun always damages the hull, even when it misses the system', () => {
  const original = Math.random;
  Math.random = () => 0.999;
  try {
    const { events } = OCC.applyEnergyAction(fresh(), 'railgun', 0.9, config);
    const fire = events.find((event) => event.type === 'playerFire');
    assert.ok(!fire.isSystemHit && fire.hullDamage === config.energy.railgun.hullDamage);
  } finally {
    Math.random = original;
  }
});

test('more energy raises the railgun system-hit chance', () => {
  assert.ok(OCC.railgunSystemChanceFor(4, config.energy) > OCC.railgunSystemChanceFor(0, config.energy));
});

// --- Deploy -----------------------------------------------------------------

test('holding Deploy longer launches more, each costing one ammo', () => {
  const combat = withPlayer({ ammo: 10 });
  const short = OCC.deployCountFor(combat, 'missile', 0.1, config);
  const long = OCC.deployCountFor(combat, 'missile', 1.6, config);
  assert.ok(long > short);
  const after = OCC.launchDeploy(combat, 'missile', 1.6, config, []);
  assert.strictEqual(after.player.ammo, 10 - long);
  assert.strictEqual(after.missiles.length, long);
});

test('deploying with no ammo launches nothing', () => {
  const events = [];
  const after = OCC.launchDeploy(withPlayer({ ammo: 0 }), 'disruptor', 2, config, events);
  assert.strictEqual(after.disruptors.length, 0);
  assert.strictEqual(events[0].type, 'fireFailed');
});

test('a disruptor that arrives jams a system until it wears out', () => {
  let state = OCC.createDisruptor(fresh(), config.deploy.disruptor);
  state = OCC.updateDisruptors(state, config.deploy.disruptor.flightSeconds + 0.01, []);
  const jammedId = state.disruptors[0].systemId;
  assert.ok(OCC.isSystemDisrupted(state.enemy.systems[jammedId]));
  state = OCC.updateDisruptors(state, config.deploy.disruptor.lifeSeconds, []);
  assert.strictEqual(state.disruptors.length, 0);
  assert.ok(!OCC.isSystemDisrupted(state.enemy.systems[jammedId]));
});

test('an enemy laser shot destroys a disruptor', () => {
  const state = OCC.createDisruptor(fresh(), config.deploy.disruptor);
  assert.strictEqual(OCC.laserDestroysDisruptor(state, []).disruptors.length, 0);
});

// --- Salvage ----------------------------------------------------------------

function holding(id, overrides = {}) {
  return OCC.startHold(withPlayer(overrides), { holdKind: 'salvage', utilityId: id }).state;
}

test('repairing without materials still works at a fraction of the rate', () => {
  const withMats = OCC.updateHold(holding('repair', { hull: 10000, materials: 100 }), 0.1, config, []);
  const without = OCC.updateHold(holding('repair', { hull: 10000, materials: 0 }), 0.1, config, []);
  const ratio = (without.player.hull - 10000) / (withMats.player.hull - 10000);
  assert.ok(Math.abs(ratio - config.salvage.repair.noMaterialsRateFraction) < 0.001);
});

test('repairing at full hull spends no materials', () => {
  assert.strictEqual(OCC.updateHold(holding('repair', { materials: 50 }), 0.5, config, []).player.materials, 50);
});

test('holding Ammo spends materials to build ammo', () => {
  let state = holding('buildAmmo', { materials: 100, ammo: 0 });
  for (let i = 0; i < 20; i++) state = OCC.updateHold(state, 0.1, config, []);
  assert.ok(state.player.ammo >= 1 && state.player.materials < 100);
});

test('uncollected materials drift away after their lifetime', () => {
  let state = OCC.spawnMaterials(fresh(), { x: 360, y: 500, value: 3 });
  const events = [];
  state = OCC.updatePickups(state, config.materials.driftLifeSeconds + 0.1, { isCollecting: false }, config, events);
  assert.strictEqual(state.pickups.length, 0);
  assert.strictEqual(events[0].type, 'materialsLost');
});

test('holding Collect pulls materials into the ship', () => {
  let state = OCC.spawnMaterials(fresh(), { x: 360, y: 500, value: 3 });
  const before = state.player.materials;
  for (let i = 0; i < 60; i++) state = OCC.updatePickups(state, 1 / 30, { isCollecting: true }, config, []);
  assert.strictEqual(state.player.materials, before + 3);
});

// --- Upgrades ---------------------------------------------------------------

test('an upgrade meter fills while you are away from that menu and pauses inside it', () => {
  const upgrades = OCC.updateUpgradeMeters(OCC.createUpgrades(), 10, OCC.ENERGY_WHEEL, config.upgrades, []);
  assert.strictEqual(upgrades.meters.energy, 0);
  assert.strictEqual(upgrades.meters.deploy, 10);
});

test('taking an upgrade empties that menu\'s meter and records it', () => {
  const combat = fresh();
  const { state } = OCC.takeUpgrade(combat, OCC.DEPLOY_WHEEL, config);
  assert.strictEqual(state.upgrades.meters.deploy, 0);
  assert.deepStrictEqual(state.upgrades.taken, [combat.upgrades.offers.deploy]);
});

test('a dial speed upgrade makes that wheel faster and leaves the base config alone', () => {
  const upgraded = OCC.applyUpgrades(config, ['speed.energy']);
  assert.ok(upgraded.wheel.secondsPerLapByWheel.energy < config.wheel.secondsPerLapByWheel.energy);
  assert.strictEqual(config.wheel.secondsPerLapByWheel.energy, 3.6);
});

// --- Enemy ------------------------------------------------------------------

test('a destroyed system goes offline and the overflow spills onto the hull', () => {
  const combat = fresh();
  const fragile = { ...combat.enemy, systems: { ...combat.enemy.systems, laser: { ...combat.enemy.systems.laser, hp: 100 } } };
  const result = OCC.damageEnemy(fragile, { hullDamage: 0, systemDamage: 1100 }, config.enemy, []);
  assert.ok(!OCC.isSystemOnline(result.enemy.systems.laser));
  assert.strictEqual(result.enemy.hull, combat.enemy.hull - 1000);
});

test('an interceptor drone with no targets hits the hull', () => {
  const withDrone = { ...fresh(), drones: [{ id: 99, owner: 'player', fireTimer: 0.001 }] };
  const events = [];
  OCC.updateDrones(withDrone, 0.01, () => 1, events);
  assert.strictEqual(events[0].targetKind, 'hull');
});

test('run log reports damage the enemy prevented by intercepting your missiles', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, { type: 'droneShot', owner: 'enemy', droneId: 1, targetKind: 'missile', targetId: 2, missileDamage: 50000 });
  const text = OCC.formatRunLog(runLog, { ...fresh(), outcome: 'lost', elapsed: 2 }, { config });
  assert.match(text, /Enemy prevented \(intercepts\):\s+50,000/);
});

test('the enemy interceptor bay launches two drones at a time', () => {
  const combat = fresh();
  const bay = { ...combat.enemy.systems.interceptor, chargeTimer: 0.01 };
  const ready = { ...combat, enemy: { ...combat.enemy, systems: { ...combat.enemy.systems, interceptor: bay } } };
  const { state } = OCC.updateCombat(ready, 0.02, config);
  assert.strictEqual(state.drones.filter((drone) => drone.owner === 'enemy').length, 2);
});

test('run log clock never shows 60 seconds', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 119.96, { type: 'won' });
  const text = OCC.formatRunLog(runLog, { ...fresh(), outcome: 'won', elapsed: 120 }, { config });
  assert.match(text, /2:00\.0  ENEMY DESTROYED/);
});
