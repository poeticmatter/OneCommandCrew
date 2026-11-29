// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');

global.window = global;
['config', 'layout', 'wheels', 'power', 'enemy', 'units', 'combat', 'run-log'].forEach((file) => require(`../js/${file}.js`));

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

test('the dial counts laps past the mark', () => {
  const nav = atPosition(enter(OCC.POWER_WHEEL), 0.95);
  const result = OCC.updateNav(nav, wheels, wheels[OCC.POWER_WHEEL].lapSeconds * 0.1);
  assert.ok(result.events.includes('lap'));
  assert.strictEqual(result.nav.lapsPassed, 1);
});

test('re-picking the same power system adds levels up to the cap', () => {
  let power = OCC.createPower();
  power = OCC.applyPowerPick(power, 'shields', 3, config.power).power;
  power = OCC.applyPowerPick(power, 'shields', 20, config.power).power;
  assert.strictEqual(power.levels.shields, config.power.maxLevel);
});

test('switching the boost makes the old system fade instead of dropping at once', () => {
  let power = OCC.applyPowerPick(OCC.createPower(), 'weapons', 4, config.power).power;
  power = OCC.applyPowerPick(power, 'shields', 0, config.power).power;
  assert.strictEqual(power.levels.weapons, 5);
  power = OCC.updatePowerFade(power, config.power.fadeSecondsPerLevel + 0.01, config.power);
  assert.strictEqual(power.levels.weapons, 4);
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
  const power = OCC.createPower();
  assert.ok(OCC.shieldReduction(power, 'laser', config.power) > OCC.shieldReduction(power, 'missile', config.power));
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
