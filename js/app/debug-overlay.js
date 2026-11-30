// On-screen error overlay for testing on phones (?debug=1). Loaded before every other script so it also catches
// errors from scripts that fail to load or parse. Shows window errors, unhandled promise rejections and console.error.
(() => {
  const isDebug = new URLSearchParams(window.location.search).get('debug') === '1';
  if (!isDebug) return;

  const MAX_ENTRIES = 20;
  const panel = document.createElement('div');
  panel.id = 'debug-overlay';
  panel.style.cssText = [
    'position:fixed', 'left:0', 'right:0', 'top:0', 'max-height:45%', 'overflow:hidden', 'z-index:9999',
    'pointer-events:none', 'margin:0', 'padding:6px 8px', 'background:rgba(110,0,20,0.88)', 'color:#fff',
    'font:11px/1.35 Menlo,Consolas,monospace', 'white-space:pre-wrap', 'word-break:break-word',
  ].join(';');
  panel.textContent = `debug on · ${navigator.userAgent}\n`;
  const attach = () => document.body.appendChild(panel);
  if (document.body) attach();
  else document.addEventListener('DOMContentLoaded', attach);

  let entries = 0;
  function show(kind, text) {
    entries += 1;
    if (entries > MAX_ENTRIES) return;
    panel.textContent += `\n[${kind}] ${text}`;
  }

  // WebKit stacks don't include the message, so always lead with "Name: message", then the stack.
  function describe(error) {
    if (!(error instanceof Error)) return String(error);
    const headline = `${error.name}: ${error.message}`;
    if (!error.stack) return headline;
    return error.stack.startsWith(headline) ? error.stack : `${headline}\n${error.stack}`;
  }

  // On file:// or cross-origin script loads the browser hides details and reports only "Script error.".
  window.addEventListener('error', (event) => {
    const where = event.filename ? ` @ ${event.filename.split('/').slice(-2).join('/')}:${event.lineno}:${event.colno}` : '';
    show('error', `${event.error ? describe(event.error) : event.message}${where}`);
  });
  window.addEventListener('unhandledrejection', (event) => show('promise', describe(event.reason)));
  const originalConsoleError = console.error.bind(console);
  console.error = (...args) => {
    show('console', args.map(describe).join(' '));
    originalConsoleError(...args);
  };
})();
