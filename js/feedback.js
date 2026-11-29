// Translates game events into sound and visual feedback.
window.OCC = window.OCC || {};

const POP_SIZE_BY_POWER = [40, 50, 62, 80];

function onEnemyHit(event, game) {
  const { config, effects, sfx } = game;
  const weapon = config.weapons[event.weaponIndex];
  const from = OCC.LAYOUT.playerOrigin;
  const to = { x: OCC.LAYOUT.enemyTarget.x + (Math.random() - 0.5) * 300, y: OCC.LAYOUT.enemyTarget.y };
  sfx.fire(event.power);
  OCC.addShake(effects, config.feel.shakeOnFire[event.power] * 0.4);
  OCC.addShot(effects, {
    from, to, color: weapon.color, width: 6 + event.power * 4, travelSeconds: config.feel.shotTravelSeconds,
    onArrive: () => {
      sfx.enemyHit(event.power, event.isResisted);
      OCC.addShake(effects, event.isResisted ? 0.05 : config.feel.shakeOnFire[event.power]);
      OCC.addBurst(effects, { x: to.x, y: to.y, color: event.isResisted ? '#8890b0' : weapon.color, count: 10 + event.power * 10, speed: 500 + event.power * 200 });
      const text = event.isResisted ? `${OCC.formatNumber(event.damage)} resisted` : OCC.formatNumber(event.damage);
      const size = event.isResisted ? 30 : POP_SIZE_BY_POWER[event.power];
      OCC.addPop(effects, { x: to.x, y: to.y + 70, text, color: event.isResisted ? '#8890b0' : '#ffffff', size });
      if (!event.isResisted && event.power >= 2) OCC.addFlash(effects, weapon.color, 0.12 + (event.power - 2) * 0.08);
      game.displayEnemyHpTarget = game.combat.enemy.hp;
    },
  });
}

function onPlayerHit(event, game) {
  const { config, effects, sfx } = game;
  const attackType = config.enemyAttacks.types[event.attackTypeIndex];
  const from = { x: 360, y: OCC.LAYOUT.telegraphBox.y + OCC.LAYOUT.telegraphBox.height };
  const to = OCC.LAYOUT.playerOrigin;
  OCC.addShot(effects, {
    from, to, color: attackType.color, width: 26, travelSeconds: 0.12,
    onArrive: () => {
      sfx.playerHit(event.isMatched);
      OCC.addShake(effects, event.isMatched ? config.feel.shakeOnBlockedHit : config.feel.shakeOnPlayerHit);
      OCC.addBurst(effects, { x: to.x, y: to.y, color: attackType.color, count: event.isMatched ? 20 : 40, speed: 700 });
      const label = event.isMatched ? `BLOCKED  -${OCC.formatNumber(event.damage)}` : `-${OCC.formatNumber(event.damage)}`;
      OCC.addPop(effects, { x: to.x, y: to.y - 60, text: label, color: event.isMatched ? '#7cf2c8' : '#ff3b3b', size: event.isMatched ? 44 : 70 });
      OCC.addFlash(effects, event.isMatched ? '#7cf2c8' : '#ff0028', event.isMatched ? 0.15 : 0.45);
      game.displayPlayerHpTarget = game.combat.player.hp;
    },
  });
}

const COMBAT_EVENT_HANDLERS = {
  enemyHit: onEnemyHit,
  playerHit: onPlayerHit,
  defenseRaised: (event, game) => {
    game.sfx.defenseUp();
    const slot = game.config.defense.slots[event.defenseIndex];
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.playerDefenseBar.y, text: `${slot.name} UP`, color: '#7cf2c8', size: 44 });
  },
  defenseExpired: (event, game) => game.sfx.defenseDown(),
  enemyDefenseSwap: (event, game) => {
    game.sfx.enemySwap();
    OCC.addPop(game.effects, { x: 360, y: OCC.LAYOUT.enemyDefenseY + 40, text: 'DEFENSE SWAP', color: '#aab2d4', size: 34 });
  },
  attackTelegraph: (event, game) => game.sfx.telegraph(),
  countdownTick: (event, game) => {
    const isUrgent = event.secondsLeft <= game.config.feel.lowCountdownSeconds;
    game.sfx.countdownBeep(isUrgent);
    if (isUrgent) game.effects.wheelPunch = 1;
  },
  won: (event, game) => game.sfx.win(),
  lost: (event, game) => game.sfx.lose(),
};

OCC.playCombatFeedback = function playCombatFeedback(events, game) {
  events.forEach((event) => {
    const handler = COMBAT_EVENT_HANDLERS[event.type];
    if (!handler) throw new Error(`No feedback handler for combat event "${event.type}"`);
    handler(event, game);
  });
};

OCC.playNavFeedback = function playNavFeedback(events, game) {
  const { attack } = game.combat.enemy;
  const isTense = Boolean(attack) && attack.timer <= game.config.feel.lowCountdownSeconds;
  events.forEach((event) => {
    if (event === 'step') {
      game.sfx.tick(game.nav.index, isTense);
      game.effects.slotPunch = 0.5;
    } else if (event === 'autoBack') {
      game.sfx.back();
      game.effects.wheelPunch = 1;
    }
  });
};
