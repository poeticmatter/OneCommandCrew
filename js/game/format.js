// Number formatting shared by the run log (game) and the HUD (graphics).
window.OCC = window.OCC || {};

OCC.formatNumber = function formatNumber(value) {
  return Math.round(value).toLocaleString('en-US');
};
