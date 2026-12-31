// Tech Rescue — History & Navigation Controller
const TRNavigation = (() => {
  let historyStack = [];
  let historyIndex = -1;

  function canGoBack() {
    return historyIndex > 0;
  }

  function canGoForward() {
    return historyIndex < historyStack.length - 1;
  }

  function push(stateKey) {
    if (historyStack[historyIndex] === stateKey) return;
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push(stateKey);
    historyIndex = historyStack.length - 1;
    updateButtons();
  }

  function back(callback) {
    if (!canGoBack()) return;
    historyIndex -= 1;
    updateButtons();
    if (callback) callback(historyStack[historyIndex]);
  }

  function forward(callback) {
    if (!canGoForward()) return;
    historyIndex += 1;
    updateButtons();
    if (callback) callback(historyStack[historyIndex]);
  }

  function updateButtons() {
    const b = document.getElementById('backBtn');
    const f = document.getElementById('forwardBtn');
    if (b) b.disabled = !canGoBack();
    if (f) f.disabled = !canGoForward();
  }

  return { push, back, forward, canGoBack, canGoForward, updateButtons };
})();
