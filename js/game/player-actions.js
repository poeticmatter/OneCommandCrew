// Player tap actions: Energy (Laser, Railgun, Shield) and the energy stored by idling on COMMAND.
// Pure: each returns { state, events } with a new state.
window.OCC = window.OCC || {};

const ENERGY_ACTIONS = {
  laser(state, energySpent, config, events) {
    const damage = OCC.laserDamageFor(energySpent, config.energy);
    const hit = OCC.hitEnemy(state, { hullDamage: damage, systemDamage: 0 }, config, events);
    events.push({ type: 'playerFire', weaponId: 'laser', damage, hullDamage: hit.totalHullDamage, systemDamage: 0, hullAfter: hit.state.enemy.hull });
    return hit.state;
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
  // Raising a shield replaces the current one.
  shield(state, energySpent, config, events) {
    const shield = OCC.shieldFor(energySpent, config.energy);
    events.push({ type: 'shieldRaised', ...shield, replacedRemaining: state.player.shield ? state.player.shield.remaining : 0 });
    return { ...state, player: { ...state.player, shield } };
  },
};

// The effect always uses all stored energy; a tap near the slot's middle spends only part of it (see energySpendFraction).
OCC.applyEnergyAction = function applyEnergyAction(state, actionId, positionInSlot, config) {
  const storedEnergy = state.player.energy;
  const spendFraction = OCC.energySpendFraction(positionInSlot, config.energy);
  const energySpent = storedEnergy * spendFraction;
  const energyLeft = storedEnergy - energySpent;
  const events = [{ type: 'energySpent', actionId, storedEnergy, energySpent, energyLeft, spendFraction }];
  const drained = { ...state, player: { ...state.player, energy: energyLeft } };
  const acted = ENERGY_ACTIONS[actionId](drained, storedEnergy, config, events);
  return { state: OCC.withOutcome(OCC.spawnDrops(acted, events, config), events), events };
};

// A full untouched section of the COMMAND dial.
OCC.applyIdleSection = function applyIdleSection(state) {
  const energy = state.player.energy + 1;
  return { state: { ...state, player: { ...state.player, energy } }, events: [{ type: 'energyCharged', energy }] };
};
