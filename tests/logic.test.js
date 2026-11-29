// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');

global.window = global;
require('../js/config.js');
require('../js/wheels.js');
require('../js/combat.js');

const config = OCC.CONFIG;
const wheels = OCC.buildWheels(config);
const slotMode = { ...config.wheel, backMode: 'slot' };
const autoMode = { ...config.wheel, backMode: 'auto' };

function stepOnce(nav, wheelConfig) {
  return OCC.updateNav({ ...nav, holdTimer: 0 }, wheels, wheels[nav.wheelId].stepSeconds, wheelConfig);
}

test('entering a sub-wheel always starts at slot 1', () => {
  let nav = OCC.createNav();
  nav = OCC.selectSlot(nav, wheels, slotMode).nav;
  nav = stepOnce(nav, slotMode).nav;
  nav = OCC.selectSlot(nav, wheels, slotMode).nav; // fire slot 2, back to main
  nav = OCC.selectSlot(nav, wheels, slotMode).nav; // re-enter
  assert.strictEqual(nav.wheelId, 'laser');
  assert.strictEqual(nav.index, 0);
});

test('selecting an action returns to the main wheel on the system it came from', () => {
  let nav = { ...OCC.createNav(), index: 2 };
  nav = OCC.selectSlot(nav, wheels, slotMode).nav;
  const result = OCC.selectSlot(nav, wheels, slotMode);
  assert.strictEqual(result.action.kind, 'fire');
  assert.strictEqual(result.nav.wheelId, OCC.MAIN_WHEEL);
  assert.strictEqual(result.nav.index, 2);
});

test('auto-back mode leaves the sub-wheel when the highlight reaches back', () => {
  let nav = OCC.selectSlot(OCC.createNav(), wheels, autoMode).nav;
  const events = [];
  for (let i = 0; i < 4; i++) {
    const result = stepOnce(nav, autoMode);
    nav = result.nav;
    events.push(...result.events);
  }
  assert.ok(events.includes('autoBack'));
  assert.strictEqual(nav.wheelId, OCC.MAIN_WHEEL);
});

test('each wheel steps at its own configured speed', () => {
  const customConfig = { ...config, wheel: { ...config.wheel, stepSecondsByWheel: { ...config.wheel.stepSecondsByWheel, main: 0.5, laser: 2 } } };
  const customWheels = OCC.buildWheels(customConfig);
  let nav = OCC.createNav();
  assert.deepStrictEqual(OCC.updateNav(nav, customWheels, 0.6, slotMode).events, ['step']);
  nav = OCC.selectSlot(nav, customWheels, slotMode).nav;
  nav = { ...nav, holdTimer: 0 };
  assert.deepStrictEqual(OCC.updateNav(nav, customWheels, 0.6, slotMode).events, []);
});

test('slot mode wraps past the back slot to slot 1', () => {
  let nav = OCC.selectSlot(OCC.createNav(), wheels, slotMode).nav;
  for (let i = 0; i < 5; i++) nav = stepOnce(nav, slotMode).nav;
  assert.strictEqual(nav.wheelId, 'laser');
  assert.strictEqual(nav.index, 0);
});

test('firing the resisted weapon is reduced but never nullified', () => {
  const combat = { ...OCC.createCombat(config) };
  combat.enemy = { ...combat.enemy, defenseIndex: 0 }; // resists laser
  const { events } = OCC.applyFire(combat, 0, 3, config);
  assert.ok(events[0].isResisted);
  assert.ok(events[0].damage > 0 && events[0].damage < config.weapons[0].damage[3]);
});

test('a matching defense reduces the incoming hit more than a mismatched one', () => {
  function hitWith(defenseIndex) {
    let combat = OCC.createCombat(config);
    combat = { ...combat, enemy: { ...combat.enemy, attack: { typeIndex: 0, timer: 0.01, damage: 10000 } } };
    combat = OCC.applyDefend(combat, defenseIndex, config).state;
    const { events } = OCC.updateCombat(combat, 0.05, config);
    return events.find((event) => event.type === 'playerHit').damage;
  }
  assert.ok(hitWith(0) < hitWith(1));
  assert.ok(hitWith(0) > 0);
});

test('reducing enemy hp to zero wins the run', () => {
  let combat = OCC.createCombat(config);
  combat = { ...combat, enemy: { ...combat.enemy, hp: 1, defenseIndex: 1 } };
  const { state } = OCC.applyFire(combat, 0, 0, config);
  assert.strictEqual(state.outcome, 'won');
});

test('run log reports damage prevented by player shields and by enemy resists', () => {
  global.document = undefined;
  require('../js/layout.js');
  require('../js/run-log.js');
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, {
    type: 'playerHit', rawDamage: 10000, damage: 2500, isMatched: true, hadDefense: true, defenseIndex: 0, attackTypeIndex: 0, playerHpAfter: 1,
  });
  runLog = OCC.recordRunEntry(runLog, 2, {
    type: 'enemyHit', weaponIndex: 0, power: 3, damage: 18000, baseDamage: 60000, isResisted: true, enemyHpAfter: 1,
  });
  const combat = { ...OCC.createCombat(config), outcome: 'lost', elapsed: 2 };
  const text = OCC.formatRunLog(runLog, combat, { config, backMode: 'slot' });
  assert.match(text, /You prevented \(shields\): 7,500/);
  assert.match(text, /Enemy resist prevented:\s+42,000/);
});
