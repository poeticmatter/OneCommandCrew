// Records every run event and formats a copy-pasteable log with summary statistics.
window.OCC = window.OCC || {};

OCC.createRunLog = function createRunLog() {
  return { entries: [] };
};

OCC.recordRunEntry = function recordRunEntry(runLog, time, entry) {
  return { entries: [...runLog.entries, { time, ...entry }] };
};

// Rounds to tenths first so 119.96 s shows as 2:00.0, not 1:60.0.
function formatClock(seconds) {
  const tenths = Math.round(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  const remainder = ((tenths - minutes * 600) / 10).toFixed(1).padStart(4, '0');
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
const pct = (fraction) => `${Math.round(fraction * 100)}%`;

const SALVAGE_RESULTS = {
  collect: (entry) => `+${entry.collected} mats`,
  buildAmmo: (entry) => `+${entry.ammoBuilt} ammo, ${n(entry.materialsSpent)} mats`,
  repair: (entry) => `+${n(entry.repaired)} hull, ${n(entry.materialsSpent)} mats`,
};

const ENTRY_FORMATTERS = {
  enter: (entry) => `enter ${entry.wheelId.toUpperCase()}`,
  energyCharged: (entry) => `energy +1 (idle section) → ${OCC.formatEnergy(entry.energy)}`,
  energySpent: (entry) => `${entry.actionId.toUpperCase()} at ${OCC.formatEnergy(entry.storedEnergy)} energy${entry.multiplier > 1 ? ` — SWEET SPOT ${pct(entry.sweetStrength)}${entry.isPerfect ? ' PERFECT' : ''}` : ''}`,
  playerFire: (entry) => {
    const sweepPart = entry.weaponId === 'laser' ? `, sweeps ${entry.sweepCount}` : '';
    const systemPart = entry.weaponId === 'railgun'
      ? (entry.isSystemHit ? `, SYSTEM HIT ${n(entry.systemDamage)} to ${entry.systemId}` : ', no system hit') + ` (chance ${pct(entry.systemChance)})`
      : '';
    return `  ${entry.weaponId.toUpperCase()} → hull ${n(entry.hullDamage)}${sweepPart}${systemPart}  | enemy hull ${n(entry.hullAfter)}`;
  },
  shieldRaised: (entry) => `  SHIELD +${n(entry.poolAdded)} (pool ${n(entry.poolBefore)} → ${n(entry.poolAfter)})${entry.fullBlockAdded > 0 ? `, FULL BLOCK +${entry.fullBlockAdded.toFixed(1)}s (now ${entry.fullBlockSeconds.toFixed(1)}s)` : ''}`,
  shieldBroken: () => 'shield broken',
  laserSweep: (entry) => `  laser sweeps an enemy ${entry.targetKind}`,
  droneLost: (entry) => `your drone destroyed by enemy ${entry.cause}`,
  holdStart: (entry) => `HOLD ${entry.id.toUpperCase()}`,
  autoRelease: (entry) => `auto-release ${entry.id.toUpperCase()}: ${entry.reason}`,
  holdEnd: (entry) => `release ${entry.id.toUpperCase()} after ${entry.heldSeconds.toFixed(1)}s${entry.holdKind === 'salvage' ? `: ${SALVAGE_RESULTS[entry.id](entry)}` : ''}`,
  deployLaunched: (entry) => `  DEPLOY ${entry.count} × ${entry.itemId.toUpperCase()}, ammo left ${entry.ammoAfter}`,
  fireFailed: (entry) => `  ${entry.weaponId.toUpperCase()} failed: ${entry.reason}`,
  ammoBuilt: (entry) => `ammo built (now ${entry.ammoAfter})`,
  missileLaunched: (entry) => `enemy launches ${entry.count} missile${entry.count > 1 ? 's' : ''}`,
  missileImpact: (entry) => (entry.owner === 'player'
    ? `your missile hits: hull ${n(entry.hullDamage)}${entry.systemId ? `, systems (${entry.systemId})` : ''}  | enemy hull ${n(entry.hullAfter)}`
    : `HIT by enemy missile ${n(entry.rawDamage)} → took ${n(entry.damage)} (shield prevented ${n(entry.prevented)})  | hull ${n(entry.hullAfter)}`),
  enemyLaserHit: (entry) => `HIT by enemy laser ${n(entry.rawDamage)} → took ${n(entry.damage)} (shield prevented ${n(entry.prevented)}${entry.isFullBlock ? ', FULL BLOCK' : ''}, pool left ${n(entry.shieldPoolAfter)})  | hull ${n(entry.hullAfter)}`,
  dronesDeployed: (entry) => `enemy deploys ${entry.count} interceptor drone`,
  droneShot: (entry) => {
    const who = entry.owner === 'player' ? 'your drone' : 'enemy drone';
    if (entry.targetKind === 'missile') return `${who} shoots down a missile (${n(entry.missileDamage)})${entry.isShooterDestroyed ? ' and dies in the blast' : ''}`;
    if (entry.targetKind === 'drone') return `${who} destroys a drone`;
    if (entry.targetKind === 'disruptor') return `${who} destroys a disruptor`;
    return entry.owner === 'player' ? `${who} hits hull ${n(entry.damage)}` : `${who} hits you ${n(entry.rawDamage)} → took ${n(entry.damage)}`;
  },
  disruptorLatched: (entry) => `disruptor jams enemy ${entry.systemId}`,
  disruptorExpired: (entry) => `disruptor on ${entry.systemId} wore out`,
  disruptorFizzled: () => 'disruptor found no live system',
  disruptorDestroyed: (entry) => `enemy ${entry.by} destroys a disruptor`,
  systemDamaged: (entry) => `enemy ${entry.systemId} system -${n(entry.damage)} (hp ${n(entry.hpAfter)})`,
  systemDestroyed: (entry) => `ENEMY ${entry.systemId.toUpperCase()} SYSTEM OFFLINE`,
  systemRebooted: (entry) => `enemy ${entry.systemId} system rebooted`,
  exposedSwap: (entry) => `enemy exposes ${entry.systemId}`,
  upgradeReady: (entry) => `upgrade ready in ${entry.menuId.toUpperCase()}: ${OCC.upgradeById(entry.upgradeId).text}`,
  upgradeTaken: (entry) => `UPGRADE (${entry.menuId}): ${entry.text}`,
  // Collected/lost materials are aggregated per frame: summarized above, not listed line by line.
  materialsCollected: () => null,
  materialsLost: () => null,
  tutorialStep: (entry) => `tutorial step ${entry.stepIndex + 1}: ${entry.label}`,
  graceEnded: () => 'enemy systems online (grace period over)',
  tutorialDetour: (entry) => `tutorial correction: ${entry.label}`,
  tutorialEnd: (entry) => (entry.isSkipped ? `tutorial skipped at step ${entry.stepIndex + 1}` : 'tutorial finished'),
  won: () => 'ENEMY DESTROYED',
  lost: () => 'HULL BREACHED',
};

function formatEntry(entry) {
  const formatter = ENTRY_FORMATTERS[entry.type];
  if (!formatter) throw new Error(`No run-log formatter for entry "${entry.type}"`);
  const text = formatter(entry);
  return text === null ? null : `${formatClock(entry.time).padStart(7)}  ${text}`;
}

const byOwner = (type, owner) => (entry) => entry.type === type && entry.owner === owner;

function summarizeOffense(entries, durationSeconds) {
  const fires = of(entries, isType('playerFire'));
  const fireBy = (weaponId) => of(fires, (entry) => entry.weaponId === weaponId);
  const railgun = fireBy('railgun');
  const missileHits = of(entries, byOwner('missileImpact', 'player'));
  const deploys = of(entries, isType('deployLaunched'));
  const deployedOf = (itemId) => sum(of(deploys, (entry) => entry.itemId === itemId), (entry) => entry.count);
  const droneHull = of(entries, (entry) => byOwner('droneShot', 'player')(entry) && entry.targetKind === 'hull');
  const byLaser = sum(fireBy('laser'), (entry) => entry.hullDamage);
  const byRailgun = sum(railgun, (entry) => entry.hullDamage);
  const byMissile = sum(missileHits, (entry) => entry.hullDamage);
  const byDrones = sum(droneHull, (entry) => entry.damage);
  const total = byLaser + byRailgun + byMissile + byDrones;
  const systemHits = of(railgun, (entry) => entry.isSystemHit).length;
  return [
    row('Hull damage dealt:', `${n(total)}   (DPS ${n(total / Math.max(1, durationSeconds))})`),
    row('  lasers:', `${n(byLaser)}  (${fireBy('laser').length} shots, swept ${of(entries, (entry) => entry.type === 'laserSweep' && entry.targetKind === 'missile').length} missiles + ${of(entries, (entry) => entry.type === 'laserSweep' && entry.targetKind === 'drone').length} drones)`),
    row('  railgun:', `${n(byRailgun)}  (${railgun.length} shots, system hit ${systemHits} = ${percent(systemHits, railgun.length)})`),
    row('  missiles:', `${n(byMissile)}  (${deployedOf('missile')} launched, ${missileHits.length} hit)`),
    row('  interceptor drones:', `${n(byDrones)}  (${deployedOf('interceptors')} deployed)`),
    row('System damage dealt:', `${n(sum(of(entries, isType('systemDamaged')), (entry) => entry.damage))}  (systems knocked offline: ${of(entries, isType('systemDestroyed')).length})`),
  ];
}

function summarizeEnergy(entries, durationSeconds) {
  const charges = of(entries, isType('energyCharged')).length;
  const spends = of(entries, isType('energySpent'));
  const spendLine = (actionId) => {
    const list = of(spends, (entry) => entry.actionId === actionId);
    const average = list.length ? (sum(list, (entry) => entry.storedEnergy) / list.length).toFixed(1) : '—';
    const sweet = of(list, (entry) => entry.multiplier > 1);
    const perfect = of(list, (entry) => entry.isPerfect).length;
    return row(`  ${actionId}:`, `${list.length} uses, avg ${average} energy, ${sweet.length} sweet-spot taps (${perfect} perfect)`);
  };
  return [
    row('Energy stored (idle sections):', `${charges}  (${(charges / Math.max(1, durationSeconds / 60)).toFixed(1)} per minute)`),
    row('Spent at 0 energy:', `${of(spends, (entry) => entry.storedEnergy === 0).length} of ${spends.length} uses`),
    spendLine('laser'), spendLine('railgun'), spendLine('shield'),
  ];
}

function summarizeOrdnance(entries) {
  const downs = (owner, targetKind) => of(entries, (entry) => byOwner('droneShot', owner)(entry) && entry.targetKind === targetKind);
  const latched = of(entries, isType('disruptorLatched'));
  const deployed = sum(of(entries, (entry) => entry.type === 'deployLaunched' && entry.itemId === 'disruptor'), (entry) => entry.count);
  const jamsOn = (systemId) => of(latched, (entry) => entry.systemId === systemId).length;
  return [
    row('Enemy prevented (intercepts):', `${n(sum(downs('enemy', 'missile'), (entry) => entry.missileDamage))}  (${downs('enemy', 'missile').length} of your missiles shot down)`),
    row('You prevented (intercepts):', `${n(sum(downs('player', 'missile'), (entry) => entry.missileDamage))}  (${downs('player', 'missile').length} enemy missiles shot down)`),
    row('Drones lost:', `you ${downs('enemy', 'drone').length + of(entries, isType('droneLost')).length + of(entries, (entry) => entry.isShooterDestroyed).length} (enemy drones ${downs('enemy', 'drone').length}, enemy lasers ${of(entries, isType('droneLost')).length}, missile blasts ${of(entries, (entry) => entry.isShooterDestroyed).length}); enemy ${downs('player', 'drone').length + of(entries, (entry) => entry.type === 'laserSweep' && entry.targetKind === 'drone').length}`),
    row('Disruptors:', `${deployed} deployed, ${latched.length} latched (laser ${jamsOn('laser')}, missile ${jamsOn('missile')}, interceptor ${jamsOn('interceptor')})`),
    row('  lost to:', `enemy lasers ${of(entries, isType('disruptorDestroyed')).length}, enemy drones ${downs('enemy', 'disruptor').length}, wore out ${of(entries, isType('disruptorExpired')).length}`),
  ];
}

function summarizeDefense(entries, durationSeconds) {
  const lasers = of(entries, isType('enemyLaserHit'));
  const missiles = of(entries, byOwner('missileImpact', 'enemy'));
  const droneHits = of(entries, (entry) => byOwner('droneShot', 'enemy')(entry) && entry.targetKind === 'hull');
  const all = [...lasers, ...missiles, ...droneHits];
  const raw = sum(all, (entry) => entry.rawDamage);
  const taken = sum(all, (entry) => entry.damage);
  const raises = of(entries, isType('shieldRaised'));
  const poolAdded = sum(raises, (entry) => entry.poolAfter - entry.poolBefore);
  const line = (label, list) => row(label, `raw ${n(sum(list, (entry) => entry.rawDamage))}, took ${n(sum(list, (entry) => entry.damage))}, shields prevented ${n(sum(list, (entry) => entry.prevented))}  (${list.length} hits)`);
  return [
    row('Damage taken:', `${n(taken)} of ${n(raw)} incoming`),
    row('You prevented (shields):', `${n(raw - taken)}  (${percent(raw - taken, raw)} of incoming)`),
    line('  enemy lasers:', lasers),
    line('  enemy missiles:', missiles),
    line('  enemy drone fire:', droneHits),
    row('Shield pool raised:', `${n(poolAdded)} over ${raises.length} raises; broken ${of(entries, isType('shieldBroken')).length} times`),
    row('Full-block windows:', `${of(raises, (entry) => entry.fullBlockAdded > 0).length}, ${sum(raises, (entry) => entry.fullBlockAdded).toFixed(1)}s total; laser shots fully blocked ${of(lasers, (entry) => entry.isFullBlock).length}`),
  ];
}

function summarizeHolds(entries, combat) {
  const collected = sum(of(entries, isType('materialsCollected')), (entry) => entry.value);
  const lost = sum(of(entries, isType('materialsLost')), (entry) => entry.value);
  const ends = of(entries, isType('holdEnd'));
  const endsFor = (id) => of(ends, (entry) => entry.id === id);
  const heldFor = (id) => `${endsFor(id).length} holds, ${sum(endsFor(id), (entry) => entry.heldSeconds).toFixed(1)}s`;
  const deploys = of(entries, isType('deployLaunched'));
  const onScreen = sum(combat.pickups, (pickup) => pickup.value);
  return [
    row('Materials collected:', `${n(collected)}  (drifted away: ${n(lost)}, ${percent(lost, collected + lost + onScreen)} of drops)`),
    row('Spent on repairs:', `${n(sum(endsFor('repair'), (entry) => entry.materialsSpent))}  → +${n(sum(endsFor('repair'), (entry) => entry.repaired))} hull`),
    row('Spent on ammo:', `${n(sum(endsFor('buildAmmo'), (entry) => entry.materialsSpent))}  → +${sum(endsFor('buildAmmo'), (entry) => entry.ammoBuilt)} ammo`),
    row('Left at end:', `${n(Math.floor(combat.player.materials))} materials, ${combat.player.ammo} ammo`),
    row('  collect / ammo / repair:', `${heldFor('collect')} / ${heldFor('buildAmmo')} / ${heldFor('repair')}`),
    row('  deploys:', `${deploys.length}, avg ${deploys.length ? (sum(deploys, (entry) => entry.count) / deploys.length).toFixed(1) : '—'} items each; failed ${of(entries, isType('fireFailed')).length}`),
  ];
}

function summarizeUpgrades(entries, combat) {
  const taken = of(entries, isType('upgradeTaken'));
  return [
    row('Offers that became ready:', `${of(entries, isType('upgradeReady')).length}  (taken ${taken.length})`),
    row('Taken:', taken.map((entry) => `${entry.text} (${entry.menuId})`).join(', ') || '—'),
    row('Meters at end:', OCC.SUB_MENUS.map((menuId) => `${menuId} ${combat.upgrades.meters[menuId].toFixed(0)}s`).join(', ')),
  ];
}

// Time from entering a sub-wheel to acting in it: a direct read on "thinking fast".
function summarizeTempo(entries, durationSeconds) {
  const isAction = (entry) => ['energySpent', 'holdStart', 'upgradeTaken'].includes(entry.type);
  const waits = { energy: [], deploy: [], salvage: [] };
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
  const actionCount = waits.energy.length + waits.deploy.length + waits.salvage.length;
  return [
    row('Actions:', `${actionCount}  (${(actionCount / Math.max(1, durationSeconds / 60)).toFixed(1)} per minute)`),
    row('Avg wait inside ENERGY:', average(waits.energy)),
    row('Avg wait inside DEPLOY:', average(waits.deploy)),
    row('Avg wait inside SALVAGE:', average(waits.salvage)),
  ];
}

OCC.formatRunLog = function formatRunLog(runLog, combat, { config }) {
  const { entries } = runLog;
  const duration = combat.elapsed;
  const laps = Object.entries(config.wheel.secondsPerLapByWheel).map(([wheelId, seconds]) => `${wheelId} ${seconds.toFixed(2)}s`).join(', ');
  return [
    'ONE COMMAND CREW — run log',
    `Result: ${combat.outcome === 'won' ? 'VICTORY' : 'DEFEAT'} in ${formatClock(duration)}   Hull left: ${n(combat.player.hull)} / ${n(config.player.maxHull)}   Enemy hull left: ${n(combat.enemy.hull)} / ${n(config.enemy.maxHull)}`,
    `Settings: lap time ${laps}; sweet-spot ramp ${Math.round(config.energy.perfectRampFraction * 100)}% before mid-slot (×${config.energy.sweetSpotMinMultiplier} → ×${config.energy.sweetSpotMaxMultiplier})`,
    '',
    '== OFFENSE ==', ...summarizeOffense(entries, duration), '',
    '== ENERGY ==', ...summarizeEnergy(entries, duration), '',
    '== ORDNANCE ==', ...summarizeOrdnance(entries), '',
    '== DEFENSE ==', ...summarizeDefense(entries, duration), '',
    '== SALVAGE & DEPLOY ==', ...summarizeHolds(entries, combat), '',
    '== UPGRADES ==', ...summarizeUpgrades(entries, combat), '',
    '== TEMPO ==', ...summarizeTempo(entries, duration), '',
    '== FULL LOG ==', ...entries.map(formatEntry).filter((line) => line !== null),
  ].join('\n');
};
