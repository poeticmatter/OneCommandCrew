// Player tap actions: Energy (Laser, Railgun, Shield) and the energy stored by idling on COMMAND.
// Pure: each returns { state, events } with a new state.
window.OCC = window.OCC || {};

// Laser sweep: destroy enemy missiles (closest to impact first), then enemy drones.
function sweepField(state, count, events) {
  let next = state;
  for (let i = 0; i < count; i++) {
    const missile = next.missiles
      .filter((candidate) => candidate.owner === 'enemy')
      .sort((a, b) => b.age / b.flightSeconds - a.age / a.flightSeconds)[0];
    if (missile) {
      events.push({ type: 'laserSweep', targetKind: 'missile', missileDamage: missile.damage, ...OCC.missilePosition(missile) });
      next = { ...next, missiles: next.missiles.filter((candidate) => candidate.id !== missile.id) };
      continue;
    }
    const drone = next.drones.find((candidate) => candidate.owner === 'enemy');
    if (!drone) break;
    events.push({ type: 'laserSweep', targetKind: 'drone', ...OCC.dronePosition(next, drone.id) });
    next = { ...next, drones: next.drones.filter((candidate) => candidate.id !== drone.id) };
  }
  return next;
}

const ENERGY_ACTIONS = {
  // Hits the hull and sweeps the field: 1 enemy missile/drone, +1 per sweepEnergyPerTarget energy.
  laser(state, energySpent, config, events) {
    const damage = OCC.laserDamageFor(energySpent, config.energy);
    const hit = OCC.hitEnemy(state, { hullDamage: damage, systemDamage: 0 }, config, events);
    const sweepCount = OCC.laserSweepCountFor(energySpent, config.energy);
    events.push({ type: 'playerFire', weaponId: 'laser', damage, hullDamage: hit.totalHullDamage, systemDamage: 0, sweepCount, hullAfter: hit.state.enemy.hull });
    return sweepField(hit.state, sweepCount, events);
  },
  // Always hits the hull; may also hit the exposed system (more energy = better odds).
  railgun(state, energySpent, config, events) {
    const railgun = config.energy.railgun;
    const systemChance = OCC.railgunSystemChanceFor(energySpent, config.energy);
    const isSystemHit = Math.random() < systemChance;
    const systemDamage = isSystemHit ? railgun.systemDamage : 0;
    const hit = OCC.hitEnemy(state, { hullDamage: railgun.hullDamage, systemDamage }, config, events);
    events.push({
      type: 'playerFire', weaponId: 'railgun', damage: railgun.hullDamage + systemDamage, hullDamage: hit.totalHullDamage,
      systemDamage, systemId: isSystemHit ? hit.systemId : null, systemChance, isSystemHit, hullAfter: hit.state.enemy.hull,
    });
    return hit.state;
  },
  // Raising a shield adds to the current pool.
  shield(state, energySpent, config, events) {
    const poolBefore = state.player.shield ? state.player.shield.pool : 0;
    const shield = OCC.raiseShield(state.player.shield, energySpent, config.energy);
    events.push({
      type: 'shieldRaised', poolBefore, poolAfter: shield.pool,
      laserReduction: OCC.shieldReduction(shield, 'laser', config.energy), missileReduction: OCC.shieldReduction(shield, 'missile', config.energy),
    });
    return { ...state, player: { ...state.player, shield } };
  },
};

// The effect always uses all stored energy; a tap near the slot's middle spends only part of it (see energySpendFraction).
OCC.applyEnergyAction = function applyEnergyAction(state, actionId, positionInSlot, config) {
  const storedEnergy = state.player.energy;
  const spendFraction = OCC.energySpendFraction(positionInSlot, config.energy);
  const energySpent = storedEnergy * spendFraction;
  const energyLeft = storedEnergy - energySpent;
  const isPerfect = OCC.isPerfectSpend(spendFraction, config.energy);
  const events = [{ type: 'energySpent', actionId, storedEnergy, energySpent, energyLeft, spendFraction, isPerfect }];
  const drained = { ...state, player: { ...state.player, energy: energyLeft } };
  const acted = ENERGY_ACTIONS[actionId](drained, storedEnergy, config, events);
  return { state: OCC.withOutcome(OCC.spawnDrops(acted, events, config), events), events };
};

// A full untouched section of the COMMAND dial.
OCC.applyIdleSection = function applyIdleSection(state) {
  const energy = state.player.energy + 1;
  return { state: { ...state, player: { ...state.player, energy } }, events: [{ type: 'energyCharged', energy }] };
};
