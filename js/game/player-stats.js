// End-of-run statistics for the player (the full developer log lives in run-log.js).
// Read-only: derived from the run log entries and the final combat state.
window.OCC = window.OCC || {};

function sumOf(entries, pick) {
  return entries.reduce((total, entry) => total + pick(entry), 0);
}

function hitsOnEnemy(entries) {
  return entries.filter((entry) => entry.type === 'playerFire'
    || (entry.type === 'missileImpact' && entry.owner === 'player')
    || (entry.type === 'droneShot' && entry.owner === 'player' && entry.targetKind === 'hull'));
}

function hitsOnPlayer(entries) {
  return entries.filter((entry) => entry.type === 'enemyLaserHit'
    || (entry.type === 'missileImpact' && entry.owner === 'enemy')
    || (entry.type === 'droneShot' && entry.owner === 'enemy' && entry.targetKind === 'hull'));
}

const hullDamageOf = (entry) => (entry.type === 'droneShot' ? entry.damage : entry.hullDamage);

// meaning matches the popup palette (dealt / taken / gain / info) so the screen reads like the fight did.
OCC.playerStats = function playerStats(runLog, combat, config) {
  const { entries } = runLog;
  const dealt = hitsOnEnemy(entries);
  const taken = hitsOnPlayer(entries);
  const energyUses = entries.filter((entry) => entry.type === 'energySpent');
  const missilesStopped = entries.filter((entry) => (entry.type === 'droneShot' && entry.owner === 'player' && entry.targetKind === 'missile')
    || (entry.type === 'laserSweep' && entry.targetKind === 'missile'));
  const isWin = combat.outcome === 'won';
  const enemyHullLeft = combat.enemy.hull / config.enemy.maxHull;
  return {
    isWin,
    elapsedSeconds: combat.elapsed,
    headline: isWin ? 'Dreadnought destroyed' : `Dreadnought hull left: ${Math.round(enemyHullLeft * 100)}%`,
    rows: [
      { id: 'damageDealt', label: 'Damage dealt', value: sumOf(dealt, hullDamageOf), meaning: 'dealt', icon: 'laser' },
      { id: 'biggestHit', label: 'Biggest hit', value: dealt.reduce((best, entry) => Math.max(best, hullDamageOf(entry)), 0), meaning: 'dealt', icon: 'railgun' },
      { id: 'systemsDown', label: 'Systems knocked out', value: entries.filter((entry) => entry.type === 'systemDestroyed').length, meaning: 'dealt', icon: 'offline' },
      { id: 'perfectTaps', label: 'Perfect taps', value: energyUses.filter((entry) => entry.isPerfect).length, meaning: 'gain', icon: 'sweetSpot' },
      { id: 'damageBlocked', label: 'Damage blocked by shields', value: sumOf(taken, (entry) => entry.prevented || 0), meaning: 'gain', icon: 'shield' },
      { id: 'missilesStopped', label: 'Missiles shot down', value: missilesStopped.length, meaning: 'gain', icon: 'interceptors' },
      { id: 'materials', label: 'Materials collected', value: sumOf(entries.filter((entry) => entry.type === 'materialsCollected'), (entry) => entry.value), meaning: 'gain', icon: 'materials' },
      { id: 'damageTaken', label: 'Damage taken', value: sumOf(taken, (entry) => entry.damage), meaning: 'taken', icon: 'warning' },
      { id: 'upgrades', label: 'Upgrades taken', value: entries.filter((entry) => entry.type === 'upgradeTaken').length, meaning: 'info', icon: 'upgrade' },
    ],
  };
};
