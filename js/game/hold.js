// Hold-and-release actions (Deploy and Salvage). While held, player.hold tracks the action and its running totals.
window.OCC = window.OCC || {};

OCC.startHold = function startHold(state, slot) {
  const id = slot.holdKind === 'deploy' ? slot.itemId : slot.utilityId;
  const hold = { holdKind: slot.holdKind, id, heldSeconds: 0, ammoProgress: 0, repaired: 0, materialsSpent: 0, ammoBuilt: 0, collected: 0 };
  return { state: { ...state, player: { ...state.player, hold } }, events: [{ type: 'holdStart', holdKind: slot.holdKind, id }] };
};

OCC.updateHold = function updateHold(state, dt, config, events) {
  const { hold } = state.player;
  if (!hold) return state;
  const held = { ...state, player: { ...state.player, hold: { ...hold, heldSeconds: hold.heldSeconds + dt } } };
  return hold.holdKind === 'salvage' ? OCC.updateSalvageHold(held, dt, config, events) : held;
};

OCC.endHold = function endHold(state, config) {
  const { hold } = state.player;
  if (!hold) return { state, events: [] };
  const events = [{ type: 'holdEnd', ...hold }];
  const released = { ...state, player: { ...state.player, hold: null } };
  const next = hold.holdKind === 'deploy' ? OCC.launchDeploy(released, hold.id, hold.heldSeconds, config, events) : released;
  return { state: next, events };
};
