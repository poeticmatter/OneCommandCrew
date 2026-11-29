// End-of-run DOM panel showing the run log with a copy button.
window.OCC = window.OCC || {};

(function setUpRunLogPanel() {
  const panel = document.getElementById('run-log-panel');
  const textArea = document.getElementById('run-log-text');
  const copyButton = document.getElementById('run-log-copy');
  const COPY_LABEL = 'COPY LOG';
  const COPIED_LABEL_SECONDS = 1.5;

  // Interacting with the panel must not count as the game's one-button press.
  ['pointerdown', 'keydown'].forEach((type) => panel.addEventListener(type, (event) => event.stopPropagation()));

  function selectAllText() {
    textArea.focus();
    textArea.select();
  }

  async function copyLog() {
    try {
      await navigator.clipboard.writeText(textArea.value);
      copyButton.textContent = 'COPIED!';
    } catch (error) {
      // Clipboard API is blocked on file:// in some browsers; fall back to a selection the user can copy.
      console.warn('Clipboard write failed; text selected for manual copy.', error);
      selectAllText();
      copyButton.textContent = 'SELECTED — PRESS CTRL+C';
    }
    setTimeout(() => { copyButton.textContent = COPY_LABEL; }, COPIED_LABEL_SECONDS * 1000);
  }

  copyButton.addEventListener('click', copyLog);

  OCC.showRunLogPanel = function showRunLogPanel(text) {
    textArea.value = text;
    textArea.scrollTop = 0;
    panel.classList.add('is-visible');
  };

  OCC.hideRunLogPanel = function hideRunLogPanel() {
    panel.classList.remove('is-visible');
  };
})();
