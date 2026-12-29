(() => {
  const script = document.currentScript;
  if (
    !script ||
    window.__trafuchet ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === "1"
  )
    return;
  window.__trafuchet = true;
  const url = new URL("/event", script.src);
  const id = () =>
    Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
      x.toString(16).padStart(8, "0"),
    ).join("");
  let visitor,
    page,
    path,
    last = 0,
    ref = "",
    term = "";
  try {
    const u = new URL(document.referrer);
    if (/^https?:$/.test(u.protocol) && u.hostname !== location.hostname) {
      ref = (u.origin + u.pathname).slice(0, 768);
      const engine = u.hostname.toLowerCase();
      if (
        /(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|yandex\.[a-z]+|baidu\.com|ecosia\.org|search\.brave\.com)$/.test(
          engine,
        )
      ) {
        const key = engine.includes("yahoo.")
          ? "p"
          : engine.includes("yandex.")
            ? "text"
            : engine.includes("baidu.")
              ? "wd"
              : "q";
        term = (u.searchParams.get(key) || "").slice(0, 256);
      }
    }
  } catch {}
  function send(view) {
    try {
      visitor ||= localStorage.getItem("_trafuchet") || id();
      if (!localStorage.getItem("_trafuchet"))
        localStorage.setItem("_trafuchet", visitor);
    } catch {
      visitor ||= id();
    }
    if (view) {
      path = location.pathname;
      page = id();
    }
    fetch(url, {
      method: "POST",
      mode: "no-cors",
      credentials: "omit",
      keepalive: true,
      referrerPolicy: "origin",
      body: JSON.stringify({
        site: script.dataset.site,
        visitor,
        page,
        path: path.slice(0, 512),
        view,
        ref,
        term,
      }),
    }).catch(() => {});
    ref = term = "";
    last = Date.now();
  }
  function check() {
    if (
      !document.hidden &&
      (location.pathname !== path || Date.now() - last > 1800000)
    )
      send(true);
  }
  check();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && page) send(false);
    else check();
  });
  // Detect client-side routes without wrapping the host's history methods.
  setInterval(check, 1500);
  setInterval(() => {
    if (!document.hidden && page) send(false);
  }, 30000);
})();
