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
  // Energy sets the hull damage; the sweet spot adds sweeps (enemy missiles first, then drones).
  laser(state, energySpent, sweet, config, events) {
    const damage = OCC.laserDamageFor(energySpent, config.energy);
    const hit = OCC.hitEnemy(state, { hullDamage: damage, systemDamage: 0 }, config, events);
    const sweepCount = OCC.laserSweepCountFor(sweet.strength, config.energy);
    events.push({ type: 'playerFire', weaponId: 'laser', damage, hullDamage: hit.totalHullDamage, systemDamage: 0, sweepCount, hullAfter: hit.state.enemy.hull });
    return sweepField(hit.state, sweepCount, events);
  },
  // Energy sets the damage; it always hits the hull, and the sweet spot raises the chance to also hit the exposed system.
  railgun(state, energySpent, sweet, config, events) {
    const damage = OCC.railgunDamageFor(energySpent, config.energy);
    const systemChance = OCC.railgunSystemChanceFor(sweet.strength, config.energy);
    const isSystemHit = Math.random() < systemChance;
    const { hullDamage } = damage;
    const systemDamage = isSystemHit ? damage.systemDamage : 0;
    const hit = OCC.hitEnemy(state, { hullDamage, systemDamage }, config, events);
    events.push({
      type: 'playerFire', weaponId: 'railgun', damage: hullDamage + systemDamage, hullDamage: hit.totalHullDamage,
      systemDamage, systemId: isSystemHit ? hit.systemId : null, systemChance, isSystemHit, hullAfter: hit.state.enemy.hull,
    });
    return hit.state;
  },
  // Raising a shield adds to the current pool.
  // Energy and the sweet spot both make it bigger: the pool added is multiplied by the sweet spot.
  shield(state, energySpent, sweet, config, events) {
    const poolBefore = state.player.shield ? state.player.shield.pool : 0;
    const shield = OCC.raiseShield(state.player.shield, energySpent, config.energy, sweet.multiplier);
    events.push({
      type: 'shieldRaised', poolBefore, poolAfter: shield.pool,
      laserReduction: OCC.shieldReduction(shield, 'laser', config.energy), missileReduction: OCC.shieldReduction(shield, 'missile', config.energy),
    });
    return { ...state, player: { ...state.player, shield } };
  },
};

// Every Energy action spends all stored energy. A tap in the sweet spot boosts its special effect
// (Laser sweeps, Railgun system-hit chance, Shield pool size).
OCC.applyEnergyAction = function applyEnergyAction(state, actionId, positionInSlot, config) {
  const storedEnergy = state.player.energy;
  const sweet = {
    multiplier: OCC.sweetSpotMultiplier(positionInSlot, config.energy),
    strength: OCC.sweetSpotStrength(positionInSlot, config.energy),
  };
  const isPerfect = OCC.isPerfectTap(positionInSlot, config.energy);
  const events = [{ type: 'energySpent', actionId, storedEnergy, multiplier: sweet.multiplier, sweetStrength: sweet.strength, isPerfect }];
  const drained = { ...state, player: { ...state.player, energy: 0 } };
  const acted = ENERGY_ACTIONS[actionId](drained, storedEnergy, sweet, config, events);
  return { state: OCC.withOutcome(OCC.spawnDrops(acted, events, config), events), events };
};

// A full untouched section of the COMMAND dial.
OCC.applyIdleSection = function applyIdleSection(state) {
  const energy = state.player.energy + 1;
  return { state: { ...state, player: { ...state.player, energy } }, events: [{ type: 'energyCharged', energy }] };
};
