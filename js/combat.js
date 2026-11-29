// Combat rules. Pure functions: each returns { state, events } with a new state object.
window.OCC = window.OCC || {};

function pickDifferentIndex(count, currentIndex) {
  const offset = 1 + Math.floor(Math.random() * (count - 1));
  return (currentIndex + offset) % count;
}

function createAttack(config, attackCount) {
  const attacks = config.enemyAttacks;
  return {
    typeIndex: Math.floor(Math.random() * attacks.types.length),
    timer: attacks.countdownSeconds,
    damage: Math.round(attacks.baseDamage * Math.pow(attacks.damageGrowthPerAttack, attackCount)),
  };
}

OCC.createCombat = function createCombat(config) {
  return {
    elapsed: 0,
    outcome: null, // null | 'won' | 'lost'
    player: { hp: config.player.maxHp, defense: null }, // defense: { defenseIndex, remaining, hitsAbsorbed }
    enemy: {
      hp: config.enemy.maxHp,
      defenseIndex: Math.floor(Math.random() * config.enemyDefenses.length),
      defenseTimer: config.enemy.defenseSwapSeconds,
      attack: createAttack(config, 0),
      attackCount: 0,
      gapTimer: 0,
    },
  };
};

function updatePlayerDefense(player, dt, events) {
  if (!player.defense) return player;
  const remaining = player.defense.remaining - dt;
  if (remaining > 0) return { ...player, defense: { ...player.defense, remaining } };
  events.push({ type: 'defenseExpired', defenseIndex: player.defense.defenseIndex, hitsAbsorbed: player.defense.hitsAbsorbed });
  return { ...player, defense: null };
}

function updateEnemyDefense(enemy, dt, config, events) {
  const defenseTimer = enemy.defenseTimer - dt;
  if (defenseTimer > 0) return { ...enemy, defenseTimer };
  const defenseIndex = pickDifferentIndex(config.enemyDefenses.length, enemy.defenseIndex);
  events.push({ type: 'enemyDefenseSwap', defenseIndex });
  return { ...enemy, defenseIndex, defenseTimer: defenseTimer + config.enemy.defenseSwapSeconds };
}

function resolveIncomingHit(player, attack, config) {
  const attackType = config.enemyAttacks.types[attack.typeIndex];
  const defenseSlot = player.defense ? config.defense.slots[player.defense.defenseIndex] : null;
  const isMatched = Boolean(defenseSlot) && defenseSlot.blocks === attackType.id;
  let reduction = 0;
  if (defenseSlot) reduction = isMatched ? config.defense.matchReduction : config.defense.mismatchReduction;
  const damage = Math.round(attack.damage * (1 - reduction));
  return {
    damage, rawDamage: attack.damage, isMatched, hadDefense: Boolean(defenseSlot),
    defenseIndex: player.defense ? player.defense.defenseIndex : null, attackTypeIndex: attack.typeIndex,
  };
}

function updateEnemyAttack(state, dt, config, events) {
  const { enemy } = state;
  if (enemy.gapTimer > 0) {
    const gapTimer = enemy.gapTimer - dt;
    if (gapTimer > 0) return { ...state, enemy: { ...enemy, gapTimer } };
    const attack = createAttack(config, enemy.attackCount);
    events.push({ type: 'attackTelegraph', typeIndex: attack.typeIndex, damage: attack.damage });
    return { ...state, enemy: { ...enemy, gapTimer: 0, attack } };
  }
  const previousTimer = enemy.attack.timer;
  const timer = previousTimer - dt;
  if (Math.ceil(timer) < Math.ceil(previousTimer) && timer > 0) {
    events.push({ type: 'countdownTick', secondsLeft: Math.ceil(timer) });
  }
  if (timer > 0) return { ...state, enemy: { ...enemy, attack: { ...enemy.attack, timer } } };

  const hit = resolveIncomingHit(state.player, enemy.attack, config);
  const hp = Math.max(0, state.player.hp - hit.damage);
  events.push({ type: 'playerHit', ...hit, playerHpAfter: hp });
  const { defense } = state.player;
  return {
    ...state,
    player: { ...state.player, hp, defense: defense && { ...defense, hitsAbsorbed: defense.hitsAbsorbed + 1 } },
    enemy: { ...enemy, attack: null, attackCount: enemy.attackCount + 1, gapTimer: config.enemyAttacks.gapSeconds },
  };
}

function withOutcome(state, events) {
  if (state.outcome) return state;
  if (state.enemy.hp <= 0) {
    events.push({ type: 'won' });
    return { ...state, outcome: 'won' };
  }
  if (state.player.hp <= 0) {
    events.push({ type: 'lost' });
    return { ...state, outcome: 'lost' };
  }
  return state;
}

OCC.updateCombat = function updateCombat(state, dt, config) {
  if (state.outcome) return { state, events: [] };
  const events = [];
  let next = { ...state, elapsed: state.elapsed + dt };
  next = { ...next, player: updatePlayerDefense(next.player, dt, events) };
  next = { ...next, enemy: updateEnemyDefense(next.enemy, dt, config, events) };
  next = updateEnemyAttack(next, dt, config, events);
  return { state: withOutcome(next, events), events };
};

OCC.applyFire = function applyFire(state, weaponIndex, power, config) {
  const weapon = config.weapons[weaponIndex];
  const isResisted = config.enemyDefenses[state.enemy.defenseIndex].resists === weapon.id;
  const baseDamage = weapon.damage[power];
  const damage = Math.round(isResisted ? baseDamage * (1 - config.enemy.resistReduction) : baseDamage);
  const hp = Math.max(0, state.enemy.hp - damage);
  const events = [{ type: 'enemyHit', weaponIndex, power, damage, baseDamage, isResisted, enemyHpAfter: hp }];
  const next = { ...state, enemy: { ...state.enemy, hp } };
  return { state: withOutcome(next, events), events };
};

OCC.applyDefend = function applyDefend(state, defenseIndex, config) {
  const remaining = config.defense.slots[defenseIndex].durationSeconds;
  const replacedRemaining = state.player.defense ? state.player.defense.remaining : 0;
  const next = { ...state, player: { ...state.player, defense: { defenseIndex, remaining, hitsAbsorbed: 0 } } };
  return { state: next, events: [{ type: 'defenseRaised', defenseIndex, replacedRemaining }] };
};
