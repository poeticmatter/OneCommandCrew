// Records every run event and formats a copy-pasteable log with summary statistics.
window.OCC = window.OCC || {};

OCC.createRunLog = function createRunLog() {
  return { entries: [] };
};

OCC.recordRunEntry = function recordRunEntry(runLog, time, entry) {
  return { entries: [...runLog.entries, { time, ...entry }] };
};

function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = (seconds - minutes * 60).toFixed(1).padStart(4, '0');
  return `${minutes}:${remainder}`;
}

function percent(part, whole) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—';
}

const n = (value) => OCC.formatNumber(value);

const ENTRY_FORMATTERS = {
  enter: (entry) => `enter ${entry.wheelTitle}`,
  back: () => 'back (tapped)',
  autoBack: () => 'back (auto)',
  enemyHit: (entry, config) => {
    const weapon = config.weapons[entry.weaponIndex];
    const resisted = entry.isResisted ? `  RESISTED, enemy prevented ${n(entry.baseDamage - entry.damage)}` : '';
    return `FIRE ${weapon.name} ${entry.power + 1} → ${n(entry.damage)}${resisted}  | enemy hull ${n(entry.enemyHpAfter)}`;
  },
  defenseRaised: (entry, config) => {
    const slot = config.defense.slots[entry.defenseIndex];
    const replaced = entry.replacedRemaining > 0 ? `  (replaced shield with ${entry.replacedRemaining.toFixed(1)}s left)` : '';
    return `SHIELD ${slot.name} up ${slot.durationSeconds}s${replaced}`;
  },
  defenseExpired: (entry, config) => {
    const slot = config.defense.slots[entry.defenseIndex];
    return `shield ${slot.name} expired${entry.hitsAbsorbed === 0 ? ' UNUSED' : ''}`;
  },
  attackTelegraph: (entry, config) => `enemy telegraphs ${config.enemyAttacks.types[entry.typeIndex].name} (${n(entry.damage)})`,
  playerHit: (entry, config) => {
    const attack = config.enemyAttacks.types[entry.attackTypeIndex];
    let shield = 'NO SHIELD';
    if (entry.hadDefense) {
      const slotName = config.defense.slots[entry.defenseIndex].name;
      shield = `${slotName} ${entry.isMatched ? 'matched' : 'MISMATCHED'}, prevented ${n(entry.rawDamage - entry.damage)}`;
    }
    return `HIT by ${attack.name} ${n(entry.rawDamage)} → took ${n(entry.damage)} (${shield})  | hull ${n(entry.playerHpAfter)}`;
  },
  enemyDefenseSwap: (entry, config) => {
    const defense = config.enemyDefenses[entry.defenseIndex];
    return `enemy defense → ${defense.name} (resists ${defense.resists.toUpperCase()})`;
  },
  won: () => 'ENEMY DESTROYED',
  lost: () => 'HULL BREACHED',
};

function formatEntry(entry, config) {
  const formatter = ENTRY_FORMATTERS[entry.type];
  if (!formatter) throw new Error(`No run-log formatter for entry "${entry.type}"`);
  return `${formatClock(entry.time).padStart(7)}  ${formatter(entry, config)}`;
}

function entriesOfType(entries, type) {
  return entries.filter((entry) => entry.type === type);
}

function sum(entries, pick) {
  return entries.reduce((total, entry) => total + pick(entry), 0);
}

function summarizeOffense(entries, config) {
  const shots = entriesOfType(entries, 'enemyHit');
  const dealt = sum(shots, (shot) => shot.damage);
  const prevented = sum(shots, (shot) => shot.baseDamage - shot.damage);
  const resistedShots = shots.filter((shot) => shot.isResisted);
  const lines = [
    `Damage dealt:            ${n(dealt)}`,
    `Shots fired:             ${shots.length}  (resisted: ${resistedShots.length}, ${percent(resistedShots.length, shots.length)})`,
    `Enemy resist prevented:  ${n(prevented)}  (${percent(prevented, dealt + prevented)} of your raw damage)`,
    `Avg damage per shot:     ${shots.length ? n(dealt / shots.length) : '—'}`,
  ];
  const powerCounts = config.weapons[0].damage.map((_, power) => shots.filter((shot) => shot.power === power).length);
  lines.push(`Shots by power slot:     ${powerCounts.map((count, power) => `${power + 1}:${count}`).join('  ')}`);
  config.weapons.forEach((weapon, weaponIndex) => {
    const weaponShots = shots.filter((shot) => shot.weaponIndex === weaponIndex);
    lines.push(`  ${weapon.name.padEnd(8)} ${String(weaponShots.length).padStart(3)} shots  ${n(sum(weaponShots, (shot) => shot.damage)).padStart(11)} dmg`);
  });
  return lines;
}

function summarizeDefense(entries, config) {
  const hits = entriesOfType(entries, 'playerHit');
  const raw = sum(hits, (hit) => hit.rawDamage);
  const taken = sum(hits, (hit) => hit.damage);
  const matched = hits.filter((hit) => hit.isMatched);
  const mismatched = hits.filter((hit) => hit.hadDefense && !hit.isMatched);
  const unshielded = hits.filter((hit) => !hit.hadDefense);
  const raised = entriesOfType(entries, 'defenseRaised');
  const expiredUnused = entriesOfType(entries, 'defenseExpired').filter((entry) => entry.hitsAbsorbed === 0);
  const replaced = raised.filter((entry) => entry.replacedRemaining > 0);
  const lines = [
    `Enemy attacks landed:    ${hits.length}`,
    `Incoming raw damage:     ${n(raw)}`,
    `Damage taken:            ${n(taken)}`,
    `You prevented (shields): ${n(raw - taken)}  (${percent(raw - taken, raw)} of incoming)`,
    `  matched shield:   ${String(matched.length).padStart(3)} hits, prevented ${n(sum(matched, (hit) => hit.rawDamage - hit.damage))}`,
    `  wrong shield:     ${String(mismatched.length).padStart(3)} hits, prevented ${n(sum(mismatched, (hit) => hit.rawDamage - hit.damage))}`,
    `  no shield:        ${String(unshielded.length).padStart(3)} hits, took ${n(sum(unshielded, (hit) => hit.damage))}`,
    `Shields raised:          ${raised.length}  (expired unused: ${expiredUnused.length}, replaced early: ${replaced.length})`,
  ];
  config.defense.slots.forEach((slot, defenseIndex) => {
    const count = raised.filter((entry) => entry.defenseIndex === defenseIndex).length;
    lines.push(`  ${slot.name.padEnd(10)} ${count}`);
  });
  return lines;
}

// Time from entering a sub-wheel to acting in it — a direct read on "thinking fast".
function summarizeTempo(entries, durationSeconds) {
  const decisionTimes = [];
  let enteredAt = null;
  entries.forEach((entry) => {
    if (entry.type === 'enter') {
      enteredAt = entry.time;
    } else if (enteredAt !== null && (entry.type === 'enemyHit' || entry.type === 'defenseRaised')) {
      decisionTimes.push(entry.time - enteredAt);
      enteredAt = null;
    } else if (entry.type === 'back' || entry.type === 'autoBack') {
      enteredAt = null;
    }
  });
  const shots = entriesOfType(entries, 'enemyHit');
  const average = decisionTimes.length ? (sum(decisionTimes, (time) => time) / decisionTimes.length).toFixed(2) : '—';
  return [
    `Actions (fire + shield): ${decisionTimes.length}  (${(decisionTimes.length / Math.max(1, durationSeconds / 60)).toFixed(1)} per minute)`,
    `Avg time in sub-wheel before acting: ${average}s`,
    `Backs: tapped ${entriesOfType(entries, 'back').length}, auto ${entriesOfType(entries, 'autoBack').length}`,
    `DPS: ${n(sum(shots, (shot) => shot.damage) / Math.max(1, durationSeconds))}`,
  ];
}

OCC.formatRunLog = function formatRunLog(runLog, combat, { config, backMode }) {
  const { entries } = runLog;
  const outcome = combat.outcome === 'won' ? 'VICTORY' : 'DEFEAT';
  const header = [
    `ONE COMMAND CREW — run log`,
    `Result: ${outcome} in ${formatClock(combat.elapsed)}   Hull left: ${n(combat.player.hp)} / ${n(config.player.maxHp)}   Enemy hull left: ${n(combat.enemy.hp)} / ${n(config.enemy.maxHp)}`,
    `Wheel step seconds: ${Object.entries(config.wheel.stepSecondsByWheel).map(([wheelId, seconds]) => `${wheelId} ${seconds}`).join(', ')}`,
    `Settings: back mode ${backMode}, attack countdown ${config.enemyAttacks.countdownSeconds}s, enemy swap ${config.enemy.defenseSwapSeconds}s`,
  ];
  return [
    ...header, '',
    '== OFFENSE ==', ...summarizeOffense(entries, config), '',
    '== DEFENSE ==', ...summarizeDefense(entries, config), '',
    '== TEMPO ==', ...summarizeTempo(entries, combat.elapsed), '',
    '== FULL LOG ==', ...entries.map((entry) => formatEntry(entry, config)),
  ].join('\n');
};
