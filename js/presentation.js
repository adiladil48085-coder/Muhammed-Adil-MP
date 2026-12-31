// Tech Rescue — TV Presentation Mode & Fullscreen API
const TRPresentation = (() => {
  function isPresenting() {
    return document.body.classList.contains('presentation-mode');
  }

  function enter() {
    document.body.classList.add('presentation-mode');
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  function exit() {
    document.body.classList.remove('presentation-mode');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function toggle() {
    if (isPresenting()) exit();
    else enter();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  function init() {
    const tvBtn = document.getElementById('tvModeBtn');
    const exitBtn = document.getElementById('exitTvModeBtn');
    const fsBtn = document.getElementById('fullscreenBtn');
    if (tvBtn) tvBtn.addEventListener('click', toggle);
    if (exitBtn) exitBtn.addEventListener('click', exit);
    if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
  }

  return { enter, exit, toggle, toggleFullscreen, isPresenting, init };
})();
