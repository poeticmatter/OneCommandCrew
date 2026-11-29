// Number formatting shared by the run log (game) and the HUD (graphics).
window.OCC = window.OCC || {};

OCC.formatNumber = function formatNumber(value) {
  return Math.round(value).toLocaleString('en-US');
};

// Energy can be fractional after a sweet-spot tap: whole numbers stay whole, others show one decimal.
OCC.formatEnergy = function formatEnergy(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};
