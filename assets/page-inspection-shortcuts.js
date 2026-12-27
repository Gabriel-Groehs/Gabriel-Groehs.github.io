(() => {
  // A page can cancel DOM shortcuts. Browser menus and downloaded assets stay accessible.
  const editable = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
  const developerToolsKeys = new Set(['i', 'j', 'c', 'k', 'm']);

  document.addEventListener('contextmenu', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest(editable)) {
      event.preventDefault();
    }
  }, { capture: true });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const controlShift = event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey;
    const commandOption = event.metaKey && event.altKey && !event.ctrlKey;
    const sourceShortcut = key === 'u' && (commandOption
      || (event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey));

    if (key === 'f12' || sourceShortcut
        || ((controlShift || commandOption) && developerToolsKeys.has(key))) {
      event.preventDefault();
    }
  }, { capture: true });
})();
