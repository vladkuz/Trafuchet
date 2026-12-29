// Apply the preference before the dashboard paints.
(() => {
  const root = document.documentElement;
  const system = window.matchMedia?.("(prefers-color-scheme: dark)");
  let saved;
  try {
    saved = localStorage.getItem("trafuchet.theme");
  } catch {}
  function apply() {
    const dark = saved ? saved === "dark" : system?.matches;
    root.dataset.theme = dark ? "dark" : "light";
    const button = document.getElementById("theme");
    if (button) {
      button.title = dark ? "Switch to light theme" : "Switch to dark theme";
      button.setAttribute("aria-label", button.title);
    }
  }
  apply();
  system?.addEventListener?.("change", apply);
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("theme").onclick = () => {
      saved = root.dataset.theme === "dark" ? "light" : "dark";
      apply();
      try {
        localStorage.setItem("trafuchet.theme", saved);
      } catch {}
    };
  });
})();
