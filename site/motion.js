(() => {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

  function syncMotion() {
    const running = !preference.matches && !document.hidden;
    document.documentElement.dataset.motion = running ? "on" : "off";
  }

  preference.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  window.addEventListener("pageshow", syncMotion);
  syncMotion();
})();
