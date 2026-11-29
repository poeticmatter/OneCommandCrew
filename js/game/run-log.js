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
const of = (entries, predicate) => entries.filter(predicate);
const sum = (entries, pick) => entries.reduce((total, entry) => total + pick(entry), 0);
const isType = (type) => (entry) => entry.type === type;
const row = (label, value) => `${label.padEnd(30)}${value}`;

const ENTRY_FORMATTERS = {
  enter: (entry) => `enter ${entry.wheelId.toUpperCase()}`,
  back: () => 'back to COMMAND',
  powerLap: (entry) => `power dial passed the mark (lap ${entry.lapsPassed})`,
  playerFire: (entry) => {
    const systemPart = entry.systemDamage ? `, ${n(entry.systemDamage)} to ${entry.systemId}` : '';
    return `FIRE ${entry.weaponId.toUpperCase()}${entry.isSweetSpot ? ' PERFECT' : ''} → hull ${n(entry.hullDamage)}${systemPart}  | enemy hull ${n(entry.hullAfter)}`;
  },
  missileLaunched: (entry) => (entry.owner === 'player'
    ? `LAUNCH MISSILE${entry.isSweetSpot ? ' PERFECT' : ''} (${n(entry.damage)}), ammo left ${entry.ammoAfter}`
    : `enemy launches ${entry.count} missile${entry.count > 1 ? 's' : ''}`),
  missileImpact: (entry) => (entry.owner === 'player'
    ? `your missile hits: hull ${n(entry.hullDamage)}${entry.systemId ? `, systems (${entry.systemId})` : ''}  | enemy hull ${n(entry.hullAfter)}`
    : `HIT by enemy missile ${n(entry.rawDamage)} → took ${n(entry.damage)} (shield prevented ${n(entry.prevented)})  | hull ${n(entry.hullAfter)}`),
  enemyLaserHit: (entry) => `HIT by enemy laser ${n(entry.rawDamage)} → took ${n(entry.damage)} (shield prevented ${n(entry.prevented)})  | hull ${n(entry.hullAfter)}`,
  dronesDeployed: (entry) => (entry.owner === 'player'
    ? `DEPLOY INTERCEPTORS${entry.isSweetSpot ? ' PERFECT' : ''}: +${entry.count} (asked ${entry.requested})`
    : `enemy deploys ${entry.count} interceptor drone`),
  droneShot: (entry) => {
    const who = entry.owner === 'player' ? 'your drone' : 'enemy drone';
    if (entry.targetKind === 'missile') return `${who} shoots down a missile (${n(entry.missileDamage)})`;
    if (entry.targetKind === 'drone') return `${who} destroys a drone`;
    return entry.owner === 'player'
      ? `${who} hits hull ${n(entry.damage)}`
      : `${who} hits you ${n(entry.rawDamage)} → took ${n(entry.damage)}`;
  },
  fireFailed: (entry) => `${entry.weaponId.toUpperCase()} failed: ${entry.reason}`,
  systemDamaged: (entry) => `enemy ${entry.systemId} system -${n(entry.damage)} (hp ${n(entry.hpAfter)})`,
  systemDestroyed: (entry) => `ENEMY ${entry.systemId.toUpperCase()} SYSTEM OFFLINE`,
  systemRebooted: (entry) => `enemy ${entry.systemId} system rebooted`,
  exposedSwap: (entry) => `enemy exposes ${entry.systemId}`,
  powerPick: (entry) => `POWER → ${entry.systemId.toUpperCase()} +${entry.levelsAdded} (now ${entry.levelAfter})${entry.previousBoosted && entry.previousBoosted !== entry.systemId ? `, ${entry.previousBoosted} starts fading` : ''}`,
  utilityStart: (entry) => `HOLD ${entry.utilityId.toUpperCase()}`,
  utilityEnd: (entry) => {
    const results = {
      repair: `+${n(entry.repaired)} hull, ${n(entry.materialsSpent)} mats`,
      buildAmmo: `+${entry.ammoBuilt} missiles, ${n(entry.materialsSpent)} mats`,
      collect: `+${entry.collected} mats`,
      disruption: 'released',
    };
    return `release ${entry.utilityId.toUpperCase()} after ${entry.heldSeconds.toFixed(1)}s: ${results[entry.utilityId]}`;
  },
  ammoBuilt: (entry) => `missile built (ammo ${entry.ammoAfter})`,
  disruptionFired: (entry) => (entry.systemId
    ? `DISRUPTION jams enemy ${entry.systemId} for ${entry.duration.toFixed(1)}s (charge ${entry.chargeSeconds.toFixed(1)}s)`
    : 'DISRUPTION fizzled: no target'),
  disruptionEnded: (entry) => `enemy ${entry.systemId} no longer jammed`,
  // Collected/lost materials are aggregated per frame: summarized above, not listed line by line.
  materialsCollected: () => null,
  materialsLost: () => null,
  upgradeReady: (entry) => `upgrade ready (${entry.readyAfter} waiting)`,
  upgradeSweep: (entry) => `upgrades dial sweep: next pick ${entry.secondsCut.toFixed(1)}s sooner (in ${entry.timerAfter.toFixed(1)}s)`,
  upgradeLocked: (entry) => `tapped ${OCC.upgradeById(entry.upgradeId).text} but no pick ready (${entry.secondsLeft.toFixed(1)}s)`,
  upgradeTaken: (entry) => `UPGRADE: ${entry.text}`,
  won: () => 'ENEMY DESTROYED',
  lost: () => 'HULL BREACHED',
};

function formatEntry(entry) {
  const formatter = ENTRY_FORMATTERS[entry.type];
  if (!formatter) throw new Error(`No run-log formatter for entry "${entry.type}"`);
  const text = formatter(entry);
  return text === null ? null : `${formatClock(entry.time).padStart(7)}  ${text}`;
}

function summarizeOffense(entries, durationSeconds) {
  const fires = of(entries, isType('playerFire'));
  const fireBy = (weaponId) => of(fires, (entry) => entry.weaponId === weaponId);
  const missileHits = of(entries, (entry) => entry.type === 'missileImpact' && entry.owner === 'player');
  const launches = of(entries, (entry) => entry.type === 'missileLaunched' && entry.owner === 'player');
  const droneHull = of(entries, (entry) => entry.type === 'droneShot' && entry.owner === 'player' && entry.targetKind === 'hull');
  const deploys = of(entries, (entry) => entry.type === 'dronesDeployed' && entry.owner === 'player');
  const byLaser = sum(fireBy('laser'), (entry) => entry.hullDamage);
  const byRailgun = sum(fireBy('railgun'), (entry) => entry.hullDamage);
  const byMissile = sum(missileHits, (entry) => entry.hullDamage);
  const byDrones = sum(droneHull, (entry) => entry.damage);
  const total = byLaser + byRailgun + byMissile + byDrones;
  const systemDamage = sum(of(entries, isType('systemDamaged')), (entry) => entry.damage);
  const perfectCount = (list) => of(list, (entry) => entry.isSweetSpot).length;
  const actions = [...fires, ...launches, ...deploys];
  return [
    row('Hull damage dealt:', `${n(total)}   (DPS ${n(total / Math.max(1, durationSeconds))})`),
    row('  lasers:', `${n(byLaser)}  (${fireBy('laser').length} shots, ${perfectCount(fireBy('laser'))} perfect)`),
    row('  railgun:', `${n(byRailgun)}  (${fireBy('railgun').length} shots, ${perfectCount(fireBy('railgun'))} perfect)`),
    row('  missiles:', `${n(byMissile)}  (${launches.length} launched, ${missileHits.length} hit, ${perfectCount(launches)} perfect)`),
    row('  interceptor drones:', `${n(byDrones)}  (${sum(deploys, (entry) => entry.count)} deployed over ${deploys.length} picks, ${perfectCount(deploys)} perfect)`),
    row('System damage dealt:', `${n(systemDamage)}  (systems knocked offline: ${of(entries, isType('systemDestroyed')).length})`),
    row('Perfect hits:', `${perfectCount(actions)} of ${actions.length} weapon actions (${percent(perfectCount(actions), actions.length)})`),
  ];
}

function summarizeInterception(entries) {
  const downs = (owner, targetKind) => of(entries, (entry) => entry.type === 'droneShot' && entry.owner === owner && entry.targetKind === targetKind);
  const yourMissilesDowned = downs('enemy', 'missile');
  const theirMissilesDowned = downs('player', 'missile');
  return [
    row('Enemy prevented (intercepts):', `${n(sum(yourMissilesDowned, (entry) => entry.missileDamage))}  (${yourMissilesDowned.length} of your missiles shot down)`),
    row('You prevented (intercepts):', `${n(sum(theirMissilesDowned, (entry) => entry.missileDamage))}  (${theirMissilesDowned.length} enemy missiles shot down)`),
    row('Drones lost:', `you ${downs('enemy', 'drone').length}, enemy ${downs('player', 'drone').length}`),
  ];
}

function summarizeDefense(entries) {
  const lasers = of(entries, isType('enemyLaserHit'));
  const missiles = of(entries, (entry) => entry.type === 'missileImpact' && entry.owner === 'enemy');
  const droneHits = of(entries, (entry) => entry.type === 'droneShot' && entry.owner === 'enemy' && entry.targetKind === 'hull');
  const all = [...lasers, ...missiles, ...droneHits];
  const raw = sum(all, (entry) => entry.rawDamage);
  const taken = sum(all, (entry) => entry.damage);
  const line = (label, list) => row(label, `raw ${n(sum(list, (entry) => entry.rawDamage))}, took ${n(sum(list, (entry) => entry.damage))}, shields prevented ${n(sum(list, (entry) => entry.prevented))}  (${list.length} hits)`);
  return [
    row('Damage taken:', `${n(taken)} of ${n(raw)} incoming`),
    row('You prevented (shields):', `${n(raw - taken)}  (${percent(raw - taken, raw)} of incoming)`),
    line('  enemy lasers:', lasers),
    line('  enemy missiles:', missiles),
    line('  enemy drone fire:', droneHits),
  ];
}

function summarizeMaterials(entries, combat) {
  const collected = sum(of(entries, isType('materialsCollected')), (entry) => entry.value);
  const lost = sum(of(entries, isType('materialsLost')), (entry) => entry.value);
  const ends = of(entries, isType('utilityEnd'));
  const endsFor = (utilityId) => of(ends, (entry) => entry.utilityId === utilityId);
  const heldFor = (utilityId) => `${endsFor(utilityId).length} holds, ${sum(endsFor(utilityId), (entry) => entry.heldSeconds).toFixed(1)}s`;
  const disruptions = of(entries, (entry) => entry.type === 'disruptionFired' && entry.systemId);
  const jamBy = (systemId) => sum(of(disruptions, (entry) => entry.systemId === systemId), (entry) => entry.duration).toFixed(1);
  const onScreen = sum(combat.pickups, (pickup) => pickup.value);
  return [
    row('Materials collected:', `${n(collected)}  (drifted away: ${n(lost)}, ${percent(lost, collected + lost + onScreen)} of drops; on screen at end: ${n(onScreen)})`),
    row('Spent on repairs:', `${n(sum(endsFor('repair'), (entry) => entry.materialsSpent))}  → +${n(sum(endsFor('repair'), (entry) => entry.repaired))} hull`),
    row('Spent on ammo:', `${n(sum(endsFor('buildAmmo'), (entry) => entry.materialsSpent))}  → +${sum(endsFor('buildAmmo'), (entry) => entry.ammoBuilt)} missiles`),
    row('Materials left:', n(Math.floor(combat.player.materials))),
    row('  repair:', heldFor('repair')),
    row('  ammo:', heldFor('buildAmmo')),
    row('  collect:', heldFor('collect')),
    row('  disrupt:', `${heldFor('disruption')}; jammed laser ${jamBy('laser')}s, missile ${jamBy('missile')}s, interceptor ${jamBy('interceptor')}s`),
  ];
}

function summarizeUpgrades(entries, combat) {
  const taken = of(entries, isType('upgradeTaken'));
  const sweeps = of(entries, isType('upgradeSweep'));
  return [
    row('Picks earned:', `${of(entries, isType('upgradeReady')).length}  (taken ${taken.length}, unused at end ${combat.upgrades.ready})`),
    row('Dial sweeps:', `${sweeps.length}, cut ${sum(sweeps, (entry) => entry.secondsCut).toFixed(1)}s off waits`),
    row('Taps while locked:', `${of(entries, isType('upgradeLocked')).length}`),
    row('Taken:', taken.map((entry) => entry.text).join(', ') || '—'),
  ];
}

// How long each Power system held the boost, from its pick until a different system was picked (or the run ended).
function summarizePower(entries, durationSeconds) {
  const picks = of(entries, isType('powerPick'));
  const boostedSeconds = { shields: 0, weapons: 0, mechanics: 0 };
  picks.forEach((pick, index) => {
    const isNewBoost = index === 0 || picks[index - 1].systemId !== pick.systemId;
    if (!isNewBoost) return;
    const nextSwitch = picks.slice(index + 1).find((later) => later.systemId !== pick.systemId);
    boostedSeconds[pick.systemId] += (nextSwitch ? nextSwitch.time : durationSeconds) - pick.time;
  });
  return OCC.POWER_SYSTEMS.map((systemId) => {
    const systemPicks = of(picks, (pick) => pick.systemId === systemId);
    const peak = systemPicks.reduce((best, pick) => Math.max(best, pick.levelAfter), 0);
    const added = sum(systemPicks, (pick) => pick.levelsAdded);
    return row(`  ${systemId}:`, `${systemPicks.length} picks, +${added} levels, peak ${peak}, boosted ${Math.round(boostedSeconds[systemId])}s (${percent(boostedSeconds[systemId], durationSeconds)})`);
  });
}

// Time from entering a sub-wheel to acting in it: a direct read on "thinking fast" (and on Power patience).
function summarizeTempo(entries, durationSeconds) {
  const isAction = (entry) => ['playerFire', 'powerPick', 'fireFailed', 'utilityStart', 'upgradeTaken', 'back'].includes(entry.type)
    || (['missileLaunched', 'dronesDeployed'].includes(entry.type) && entry.owner === 'player');
  const waits = { weapons: [], power: [], utility: [], upgrades: [] };
  let entered = null;
  entries.forEach((entry) => {
    if (entry.type === 'enter') {
      entered = entry;
    } else if (entered && isAction(entry)) {
      waits[entered.wheelId].push(entry.time - entered.time);
      entered = null;
    }
  });
  const average = (list) => (list.length ? `${(sum(list, (value) => value) / list.length).toFixed(2)}s` : '—');
  const actionCount = waits.weapons.length + waits.power.length + waits.utility.length + of(entries, isType('upgradeTaken')).length;
  return [
    row('Actions:', `${actionCount}  (${(actionCount / Math.max(1, durationSeconds / 60)).toFixed(1)} per minute)`),
    row('Avg wait inside WEAPONS:', average(waits.weapons)),
    row('Avg wait inside POWER:', average(waits.power)),
    row('Avg wait inside UTILITY:', average(waits.utility)),
    row('Avg visit to UPGRADES:', `${average(waits.upgrades)} (fight time, slowed)`),
  ];
}

OCC.formatRunLog = function formatRunLog(runLog, combat, { config }) {
  const { entries } = runLog;
  const duration = combat.elapsed;
  const laps = Object.entries(config.wheel.secondsPerLapByWheel).map(([wheelId, seconds]) => `${wheelId} ${seconds}s`).join(', ');
  return [
    'ONE COMMAND CREW — run log',
    `Result: ${combat.outcome === 'won' ? 'VICTORY' : 'DEFEAT'} in ${formatClock(duration)}   Hull left: ${n(combat.player.hull)} / ${n(config.player.maxHull)}   Enemy hull left: ${n(combat.enemy.hull)} / ${n(config.enemy.maxHull)}`,
    `Settings: lap time ${laps}; sweet spot ${Math.round(config.weapons.sweetSpotFraction * 100)}%; missiles left ${combat.player.ammo}`,
    '',
    '== OFFENSE ==', ...summarizeOffense(entries, duration), '',
    '== INTERCEPTION ==', ...summarizeInterception(entries), '',
    '== DEFENSE ==', ...summarizeDefense(entries), '',
    '== MATERIALS & UTILITY ==', ...summarizeMaterials(entries, combat), '',
    '== POWER ==', ...summarizePower(entries, duration), '',
    '== UPGRADES ==', ...summarizeUpgrades(entries, combat), '',
    '== TEMPO ==', ...summarizeTempo(entries, duration), '',
    '== FULL LOG ==', ...entries.map(formatEntry).filter((line) => line !== null),
  ].join('\n');
};
