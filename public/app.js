const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const shapes = {
  plus: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12h10M12 7v10",
  minus: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12h10",
  filter:
    "M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  down: "m6 9 6 6 6-6",
  right: "m9 6 6 6-6 6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  settings:
    "M10 2h4l.8 2.6 2 .9 2.6-1.1 2 3.5-2 2.1v4l2 2.1-2 3.5-2.6-1.1-2 .9L14 22h-4l-.8-2.6-2-.9-2.6 1.1-2-3.5 2-2.1v-4l-2-2.1 2-3.5 2.6 1.1 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  calendar:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
  users:
    "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1q0-5 7-5t7 5v1M16 4a4 4 0 0 1 0 8m2 4q4 1 4 5",
  eye: "M2 12Q12-4 22 12 12 28 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  bounce: "M2 5l7 14L21 4m-8 1 8-1 1 8",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  up: "M5 17 18 4M7 4h11v11",
  fall: "M5 6 18 19M7 19h11V8",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6",
  shield: "M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6",
  desktop: "M2 4h20v13H2zM12 17v4m-4 0h8",
  phone: "M6 2h12v20H6zM11 18h2",
  direct: "M4 3l16 8-7 2-3 7zM13 13l7 7",
};
const icon = (name, n = 17) =>
  `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
const logos = {
  "google.com":
    '<path fill="#4285f4" d="M22.5 12q0-1-.2-2H12v4h6q-.4 2-2.3 3.3l3.6 2.8Q22.5 17 22.5 12"/> <path fill="#34a853" d="M19.3 20.1A11 11 0 0 1 2 17l3.7-3a6.7 6.7 0 0 0 10 3.3z"/><path fill="#fbbc05" d="M2 17A11 11 0 0 1 2 7l3.7 3q-.7 2 0 4z"/><path fill="#ea4335" d="M2 7a11 11 0 0 1 17.6-3L16.4 7A6.7 6.7 0 0 0 5.7 10z"/>',
  "x.com":
    '<path d="M2 2h6.5l5 7L20 2h2l-7.5 8.5L23 22h-6.5l-5.8-7.9L4 22H1.5l8.2-9.4zM5 3.5l12.3 17h2.6L7.6 3.5z" fill-rule="evenodd"/>',
  "github.com":
    '<circle cx="12" cy="12" r="11.5"/><path fill="white" d="M9 23v-3q-3 1-5-3 2 2 5 1l1-2Q3 15 6 8V5l4 1h4l4-1v3q3 7-4 8l1 2v5z"/>',
  "reddit.com":
    '<circle cx="12" cy="12" r="12" fill="#f54b09"/><ellipse cx="12" cy="14" rx="8" ry="5.5" fill="white"/><path stroke="white" d="m12 9 2-5 4 1" fill="none"/><path stroke="#f54b09" d="M8 13h2m4 0h2m-6 3q2 2 4 0" fill="none"/>',
};
const demo = { id: "demo", domain: "acme.design", bots: 1 };
const local = !document.body.hasAttribute("data-api");
let sites = [],
  site = demo,
  days = 30,
  data,
  metric = 0,
  group = 1,
  compare = true,
  request = 0,
  modal = "";
const names = ["Visitors", "Pageviews", "Bounce rate", "Avg. duration"];
const labels = {
  pages: ["Top pages", "Page", "Views"],
  sources: ["Traffic sources", "Source", "Visitors"],
  referrers: ["Referrers", "Referrer", "Visitors"],
  queries: ["Search queries", "Query", "Visitors"],
  ips: ["IP addresses", "IP address", "Visitors"],
  countries: ["Countries", "Country", "Visitors"],
  devices: ["Devices", "Device", "Visitors"],
  browsers: ["Browsers", "Browser", "Visitors"],
};
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function value(n, k) {
  if (k === 2) return +n.toFixed(1) + "%";
  if (k === 3)
    return Math.floor(Math.round(n) / 60) + "m " + (Math.round(n) % 60) + "s";
  return fmt(n);
}
const date = (t) =>
  new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const stamp = (t) =>
  days === 1 ? new Date(t).toISOString().slice(11, 16) : date(t);
async function api(path, body) {
  if (local)
    throw Error(
      "Run npm start and open http://127.0.0.1:3000 to save websites and receive visits.",
    );
  const res = await fetch(
    "/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (res.status === 204) return;
  const result = await res.json();
  if (!res.ok) throw Error(result || "Could not load analytics");
  return result;
}
function error(e) {
  $("#notice").hidden = false;
  $("#notice").textContent = e.message;
}
function renderHeader() {
  $("#demo").hidden = site !== demo;
  $("#site").innerHTML =
    (site === demo
      ? '<svg width="23" height="23" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="var(--ink)"/><path fill="var(--surface)" d="M3 18 10 6l4 7 2-4 5 9z"/></svg>'
      : icon("globe", 21)) +
    "<span>" +
    esc(site.domain) +
    "</span>" +
    icon("down", 15);
  $("#menu").innerHTML =
    [...sites, demo]
      .map(
        (s) =>
          `<button data-id="${s.id}">${esc(s.domain)}${s === demo ? " (Demo)" : ""}</button>`,
      )
      .join("") + '<button id="add">＋ Add website</button>';
  $("#add").onclick = addSite;
  document
    .querySelectorAll("[data-id]")
    .forEach((b) => (b.onclick = () => choose(b.dataset.id)));
}
function choose(id) {
  site = sites.find((s) => s.id === id) || demo;
  try {
    localStorage.setItem("site", site.id);
  } catch {}
  filters = {};
  renderChips();
  renderHeader();
  refresh();
}
async function refresh(quiet = false, background = false) {
  const ticket = ++request;
  if (!quiet && !background) {
    data = null;
    $("#metrics").innerHTML =
      $("#chart").innerHTML =
      $("#cards").innerHTML =
      $("footer").innerHTML =
        "";
    $("#live").textContent = "Loading…";
  }
  try {
    if (quiet && site === demo) {
      if (modal === "Live view") {
        data.live = demoData(days, filters).live;
        liveView();
      }
      return;
    }
    const result = quiet
      ? { ...data, live: await api("live", { site: site.id, days, filters }) }
      : await loadReport();
    if (ticket !== request) return;
    data = result;
    $("#live").textContent = data.live.length + " online";
    if (modal === "Live view") liveView();
    if (quiet) return;
    $("#notice").hidden = !!data.totals[1][1];
    $("#notice").innerHTML =
      'No visits in this period. <button class="outline">Get tracking code</button>';
    if (Object.keys(filters).length)
      $("#notice").innerHTML =
        'No pageviews match these filters. <button id="clearEmpty">Clear filters</button>';
    $("#notice button").onclick = Object.keys(filters).length
      ? () => selectFilter()
      : settings;
    drawMetrics();
    drawChart();
    drawCards();
  } catch (e) {
    if (ticket === request) error(e);
  }
}
function drawMetrics() {
  $("#metrics").innerHTML = names
    .map((name, k) => {
      const now = data.totals[1][k],
        prev = data.totals[0][k],
        change = prev ? ((now - prev) * 100) / prev : 0;
      const trend = prev
        ? `<span class="trend ${(k === 2 ? change : -change) > 0 ? "bad" : ""}">${change ? icon(change > 0 ? "up" : "fall", 13) : ""}${Math.abs(change).toFixed(1)}%</span>`
        : "";
      return `<button class="${k === metric ? "active" : ""}" aria-pressed="${k === metric}" title="Previous period · ${value(prev, k)}"><span class="metriclabel">${icon(["users", "eye", "bounce", "clock"][k], 18)}${name}</span><span class="value">${value(now, k)}${trend}</span></button>`;
    })
    .join("");
  document.querySelectorAll("#metrics button").forEach(
    (b, k) =>
      (b.onclick = () => {
        metric = k;
        drawMetrics();
        plot();
      }),
  );
}
function drawChart() {
  const opts =
    days === 1
      ? [
          [1, "Hourly"],
          [3, "3 hours"],
        ]
      : [
          [1, "Daily"],
          [7, "Weekly"],
        ];
  if (days === 7) opts[1] = [2, "2 days"];
  $("#chart").innerHTML =
    `<div class="charthead"><span>${days === 1 ? "Last 24 hours" : date(data.start) + " – " + date(data.start + (days - 1) * data.step)}</span><button aria-pressed="${compare}" class="${compare ? "" : "off"}">Previous period</button><label class="select"><select aria-label="Chart interval">${opts.map(([n, t]) => `<option value="${n}" ${group === n ? "selected" : ""}>${t}</option>`).join("")}</select>${icon("down", 14)}</label></div><div class="plot"></div>`;
  $(".charthead button").onclick = () => {
    compare = !compare;
    drawChart();
  };
  $(".charthead select").onchange = (e) => {
    group = +e.target.value;
    plot();
  };
  plot();
}
function series() {
  const values = (group > 1 ? data.grouped : data.series).map(
    (row) => row[metric],
  );
  return [values.slice(0, values.length / 2), values.slice(values.length / 2)];
}
function plot() {
  const el = $(".plot");
  if (!el || !data) return;
  const [prev, now] = series();
  const w = el.clientWidth,
    h = el.clientHeight,
    left = w < 500 ? 45 : 56,
    right = 18,
    bottom = h - 34;
  const max = Math.max(4, ...now, ...(compare ? prev : []));
  const base = 10 ** Math.floor(Math.log10(max / 4));
  const tick =
    [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10]
      .map((x) => x * base)
      .find((x) => x >= max / 4 && Number.isInteger(x)) || Math.ceil(max / 4);
  const x = (i) => left + ((w - left - right) * i) / (now.length - 1);
  const y = (v) => bottom - ((bottom - 12) * v) / (tick * 4);
  const label = (i) => stamp(data.start + i * group * data.step);
  let svg =
    '<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--signal)" stop-opacity=".28"/><stop offset="1" stop-color="var(--signal)" stop-opacity=".012"/></linearGradient></defs>';
  for (let i = 0; i <= 4; i++) {
    const v = i * tick;
    svg += `<path d="M${left} ${y(v)}H${w - right}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="${left - 13}" y="${y(v) + 4}" text-anchor="end">${metric === 3 ? (v >= 60 ? +(v / 60).toFixed(1) + "m" : v + "s") : value(v, metric)}</text>`;
  }
  const steps = Math.min(
    now.length - 1,
    Math.max(2, Math.floor((w - left) / 95)),
  );
  for (let j = 0; j <= steps; j++) {
    const i = Math.round(((now.length - 1) * j) / steps);
    svg += `<text x="${Math.min(w - 22, x(i))}" y="${h - 6}" text-anchor="middle">${label(i)}</text>`;
  }
  function line(a) {
    let d = "M" + x(0) + " " + y(a[0]);
    for (let i = 1; i < a.length; i++) {
      const dx = (x(i) - x(i - 1)) * 0.32;
      const slope = (j) =>
        j && j < a.length - 1 && (a[j + 1] - a[j]) * (a[j] - a[j - 1]) > 0
          ? (y(a[j + 1]) - y(a[j - 1])) * 0.15
          : 0;
      d += `C${x(i - 1) + dx} ${y(a[i - 1]) + slope(i - 1)} ${x(i) - dx} ${y(a[i]) - slope(i)} ${x(i)} ${y(a[i])}`;
    }
    return d;
  }
  const d = line(now);
  svg += `<path d="${d}V${bottom}H${left}Z" fill="url(#area)"/>`;
  if (compare)
    svg += `<path d="${line(prev)}" stroke="var(--comparison)" stroke-width="2.1" stroke-dasharray="5 6" stroke-linecap="round" fill="none"/>`;
  el.innerHTML = `<svg width="100%" height="100%" role="img" aria-label="${names[metric]} trend">${svg}<path d="${d}" stroke="var(--signal)" stroke-width="3" fill="none" stroke-linecap="round"/><g id="marker"></g></svg><div id="tip" hidden></div>`;
  const pointAt = (e) =>
    Math.max(
      0,
      Math.min(
        now.length - 1,
        Math.round(
          (e.clientX - el.getBoundingClientRect().left - left) / (x(1) - left),
        ),
      ),
    );
  el.onclick = (e) => {
    const start = data.start + pointAt(e) * group * data.step;
    activity(0, [
      start,
      Math.min(start + group * data.step, data.start + days * 86400000),
    ]);
  };
  el.onpointermove = (e) => {
    const i = pointAt(e);
    $("#marker").innerHTML =
      `<path d="M${x(i)} 10V${bottom}" stroke="var(--comparison)" stroke-dasharray="4 3"/><circle cx="${x(i)}" cy="${y(now[i])}" r="5" fill="var(--signal)" stroke="var(--surface)" stroke-width="2"/>`;
    const tip = $("#tip");
    tip.hidden = false;
    tip.innerHTML =
      `<b>${label(i)}</b><br>${names[metric]} · ${value(now[i], metric)}` +
      (compare ? "<br>Previous · " + value(prev[i], metric) : "") +
      "<br>Click to view pageviews";
    tip.style.left =
      (x(i) + tip.offsetWidth + 12 < w
        ? x(i) + 12
        : Math.max(0, x(i) - tip.offsetWidth - 12)) + "px";
  };
  el.onpointerleave = () => {
    $("#marker").innerHTML = "";
    $("#tip").hidden = true;
  };
}
function region(code) {
  return /^[A-Z]{2}$/.test(code)
    ? new Intl.DisplayNames("en", { type: "region" }).of(code)
    : "Unknown";
}
function rowActions(key, value) {
  const label = esc(labels[key][1].toLowerCase() + " · " + display(key, value));
  return `<span class="row-actions">
    <button class="include" data-key="${key}" data-value="${esc(value)}" aria-label="Include ${label}" title="Include ${label}">${icon("plus", 17)}</button>
    <button class="exclude" data-exclude="${key}" data-value="${esc(value)}" aria-label="Exclude ${label}" title="Exclude ${label}">${icon("minus", 17)}</button>
  </span>`;
}
function rows(key, limit = 5, search = "") {
  const list = data.lists[key]
    .filter(([v]) => key !== "queries" || v !== "Non-search")
    .filter(([v]) => display(key, v).toLowerCase().includes(search))
    .slice(0, limit);
  const [, col, num] = labels[key],
    total = data.totals[1][+(key === "pages")];
  return (
    `<div class="breakdown labels"><div class="row"><div>${col}</div><div>${num}</div><div>Share</div></div></div>` +
    (list
      .map(([name, n]) => {
        const original = name;
        const share = (n * 100) / total;
        let image = icon("globe", 16);
        if (key === "pages") image = icon("file", 15);
        if (key === "devices")
          image = icon(name === "Desktop" ? "desktop" : "phone", 16);
        if (key === "sources") {
          if (name === "Direct") image = icon("direct", 16);
          if (Object.hasOwn(logos, name))
            image = `<svg width="16" height="16" viewBox="0 0 24 24" fill="var(--ink)">${logos[name]}</svg>`;
        }
        if (key === "countries" && name.length === 2) {
          image = String.fromCodePoint(
            ...Array.from(name, (c) => 127397 + c.charCodeAt()),
          );
          name = region(name);
        }
        return `<div class="breakdown"><button class="row" data-key="${key}" data-value="${esc(original)}" title="Filter by ${esc(name)}"><span style="--bar:${(n / list[0][1]) * 100}%">${image}<b title="${esc(name)}">${esc(name)}</b></span><b>${fmt(n)}</b><em>${+share.toFixed(1)}%</em></button>${rowActions(key, original)}</div>`;
      })
      .join("") ||
      (key === "queries"
        ? "<p>No matching search visits</p>"
        : "<p>No matching visits</p>"))
  );
}
function drawCards() {
  $("#cards").innerHTML = Object.keys(labels)
    .map(
      (k) =>
        `<section class="panel"><div class="panelhead"><h2>${labels[k][0]}</h2><button data-list="${k}">View all ${icon("arrow", 15)}</button></div>${rows(k)}</section>`,
    )
    .join("");
  document.querySelectorAll("[data-list]").forEach(
    (b) =>
      (b.onclick = () => {
        const key = b.dataset.list;
        show(
          labels[key][0],
          `<div class="actions"><input type="search" id="listSearch" placeholder="Search" aria-label="Search"><button id="multi">Select multiple</button></div>${key === "queries" ? '<p>Search engines often omit the query. For aggregate Google terms, open <a href="https://search.google.com/search-console/performance/search-analytics" rel="noreferrer" target="_blank">Search Console ↗</a>.</p>' : ""}<div id="results"></div>`,
        );
        $("#multi").onclick = () => filterDialog(key);
        let limit = 100;
        const render = () => {
          const term = $("#listSearch").value.toLowerCase();
          $("#results").innerHTML = rows(key, limit, term);
          if (
            data.lists[key].length > limit &&
            document.querySelectorAll("#results button.row").length === limit
          ) {
            $("#results").insertAdjacentHTML(
              "beforeend",
              '<button id="more">Show more</button>',
            );
            $("#more").onclick = () => {
              limit += 100;
              render();
            };
          }
        };
        $("#listSearch").oninput = () => {
          limit = 100;
          render();
        };
        render();
      }),
  );
  $("footer").innerHTML =
    `<button>${icon("shield", 16)}Bot filtering ${site.bots ? "on" : "off"}</button>Times in UTC`;
  $("footer button").onclick = settings;
}
function show(title, html) {
  modal = title;
  $("dialog h2").textContent = title;
  $("#content").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
function liveView() {
  if (!data) return;
  show(
    "Live view",
    `<p>${data.live.length} visitors active in the last 5 minutes · Refreshes every 10s${site === demo ? " · Demo" : ""}</p>` +
      activityRows(data.live, true),
  );
}
let filters = {};
const display = (key, v) => (key === "countries" ? region(v) : v);
function loadReport(offset = 0, choices = null, interval = null) {
  return site === demo
    ? demoData(days, filters, offset, choices, interval)
    : api("stats", { site: site.id, days, filters, offset, choices, interval });
}
function selectFilter(key, values) {
  if (key && values.length) filters[key] = values;
  else if (key) delete filters[key];
  else filters = {};
  if ($("dialog").open) $("dialog").close();
  renderChips();
  refresh();
  window.scrollTo?.(0, 0);
}
function excludeValue(key, value) {
  // Excluding the only included value switches that category to all others.
  if (filters[key]) {
    filters[key] = filters[key].filter((v) => v !== value);
    if (!filters[key].length) delete filters[key];
  }
  const field = "!" + key;
  selectFilter(field, [...(filters[field] || []), value]);
}
function renderChips() {
  $("#chips").innerHTML =
    Object.entries(filters)
      .flatMap(([k, values]) => {
        if (k.startsWith("!")) {
          const key = k.slice(1);
          return values.map(
            (v, i) =>
              `<button class="chip excluded" data-restore="${k}" data-index="${i}" title="Undo exclusion"><span>Excluded ${labels[key][1].toLowerCase()} · ${esc(display(key, v))}</span> ×</button>`,
          );
        }
        return `<button class="chip" data-remove="${k}" title="Remove filter"><span>${labels[k][1]} · ${esc(values.map((v) => display(k, v)).join(" or "))}</span> ×</button>`;
      })
      .join("") +
    (Object.keys(filters).length
      ? '<button id="clear">Clear all</button>'
      : "");
}
function filterDialog(initial = "pages") {
  show(
    "Filter traffic",
    `<p>Match any selected value within a category and all categories together.</p>
    <label class="select"><select id="dimension" aria-label="Filter category">${Object.keys(
      labels,
    )
      .map(
        (k) =>
          `<option value="${k}" ${initial === k ? "selected" : ""}>${labels[k][0]}</option>`,
      )
      .join("")}</select>${icon("down")}</label>
    <input id="find" type="search" placeholder="Search values" aria-label="Search values">
    <div id="choices"></div><div class="actions"><button id="reset">Deselect all</button><button id="apply" class="primary">Apply</button></div>`,
  );
  const dim = $("#dimension"),
    search = $("#find"),
    box = $("#choices"),
    apply = $("#apply");
  let version = 0;
  async function populate() {
    const k = dim.value,
      id = ++version,
      selected = new Set(filters[k] || []);
    box.textContent = "Loading…";
    apply.disabled = true;
    search.value = "";
    try {
      const list = filters[k]
        ? await loadReport(0, k)
        : data.lists[k].map(([v]) => v);
      if (!dim.isConnected || version !== id) return;
      const options = [...new Set([...selected, ...list])];
      function render() {
        const term = search.value.trim().toLowerCase();
        const hits = options.filter((v) =>
          (display(k, v) + " " + v).toLowerCase().includes(term),
        );
        box.innerHTML =
          hits
            .slice(0, 200)
            .map(
              (v) =>
                `<label><input type="checkbox" value="${esc(v)}" ${selected.has(v) ? "checked" : ""}>${esc(display(k, v))}</label>`,
            )
            .join("") || "<p>No matching values</p>";
        if (hits.length > 200)
          box.innerHTML +=
            "<p>Showing the first 200. Search to narrow this list.</p>";
        apply.textContent = "Apply (" + selected.size + ")";
      }
      search.oninput = render;
      box.onchange = (e) => {
        if (e.target.checked) selected.add(e.target.value);
        else selected.delete(e.target.value);
        apply.textContent = "Apply (" + selected.size + ")";
      };
      $("#reset").onclick = () => {
        selected.clear();
        render();
      };
      apply.onclick = () => selectFilter(k, [...selected]);
      apply.disabled = false;
      render();
    } catch (e) {
      box.textContent = e.message;
    }
  }
  dim.onchange = populate;
  populate();
}
function activityRows(list, live = false) {
  return (
    list
      .map((v) => {
        const when = live
          ? Math.max(0, Math.floor((Date.now() - v.last) / 1000)) + "s ago"
          : new Date(v.time).toISOString().slice(0, 19).replace("T", " ") +
            " UTC";
        const field = (k) =>
          `<button data-key="${k}" data-value="${esc(v[k])}" title="Filter by ${labels[k][1]}">${esc(display(k, v[k]))}</button>`;
        return `<div class="entry"><b>${field("pages")}</b><small>${when}</small>
      <div>${field("ips")}${rowActions("ips", v.ips)} ${field("countries")} ${field("devices")} ${field("browsers")}</div>
      <div>From ${field("referrers")} ${v.queries === "Non-search" ? "" : " · Search " + field("queries")}</div></div>`;
      })
      .join("") || "<p>No matching pageviews</p>"
  );
}
async function activity(offset = 0, interval = null) {
  if (!data) return;
  show("Pageview log", "<p>Loading…</p>");
  try {
    const result =
      offset || interval ? await loadReport(offset, null, interval) : data;
    if (modal !== "Pageview log") return;
    const total = result.logCount;
    const when = interval
      ? interval
          .map((t) => new Date(t).toISOString().slice(0, 16).replace("T", " "))
          .join(" – ") + " UTC"
      : "Selected reporting period";
    $("#content").innerHTML =
      `<div class="actions"><button id="back" ${offset ? "" : "disabled"}>Previous</button>${total ? fmt(offset + 1) + "–" + fmt(offset + result.recent.length) + " of " + fmt(total) : "0 views"}<button id="next" ${offset + 50 >= total ? "disabled" : ""}>Next</button></div><p>${when}<br>Select any detail to filter the dashboard.</p>` +
      activityRows(result.recent);
    $("#back").onclick = () => activity(offset - 50, interval);
    $("#next").onclick = () => activity(offset + 50, interval);
    $("dialog").scrollTop = 0;
  } catch (e) {
    $("#content").textContent = e.message;
  }
}
$("#filter").innerHTML = icon("filter") + "Filters";
$("#filter").onclick = () => filterDialog();
$("#activity").onclick = () => activity();
document.addEventListener("click", (e) => {
  const exclude = e.target.closest("[data-exclude]");
  if (exclude)
    return excludeValue(exclude.dataset.exclude, exclude.dataset.value);
  const restore = e.target.closest("[data-restore]");
  if (restore) {
    const key = restore.dataset.restore;
    return selectFilter(
      key,
      filters[key].filter((_, i) => i !== Number(restore.dataset.index)),
    );
  }
  const row = e.target.closest("[data-key]");
  if (row) selectFilter(row.dataset.key, [row.dataset.value]);
  const remove = e.target.closest("[data-remove]");
  if (remove) selectFilter(remove.dataset.remove, []);
  if (e.target.id === "clear") selectFilter();
});
function addSite() {
  show(
    "Add website",
    `<form><label>Website domain<input name="domain" required placeholder="example.com" maxlength="300"></label><button class="primary">Add website</button><p role="alert"></p></form>`,
  );
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      const { id } = await api("sites", {
        domain: new FormData(e.target).get("domain"),
      });
      sites = await api("sites");
      choose(id);
      settings();
    } catch (err) {
      if ($("form p")) $("form p").textContent = err.message;
    }
  };
}
async function settings() {
  if (site === demo) {
    show(
      "Settings",
      '<h2>acme.design · Demo</h2><p>This example uses simulated traffic. Add your own website to get the tracking script and configure bot filtering.</p><button id="new" class="primary">Add website</button>',
    );
  } else {
    const selected = site;
    show(
      "Website settings",
      `<h2>${esc(site.domain)}</h2><p>Place this snippet in the head of each page. Use the public HTTPS address of your Trafuchet server for production.</p><pre></pre><button id="copy" class="outline">Copy script</button><hr><label><input type="checkbox" ${site.bots ? "checked" : ""}> Exclude known bots</label><p id="excluded"></p><hr><button id="new" class="primary">Add website</button>`,
    );
    const snippet = `<script async src="${location.origin}/t.js" data-site="${site.id}"></script>`;
    $("pre").textContent = snippet;
    $("#copy").onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(snippet);
        e.target.textContent = "Copied";
      } catch {
        window.getSelection().selectAllChildren($("pre"));
        e.target.textContent = "Selected · Press Ctrl/Cmd+C";
      }
    };
    $('#content input[type="checkbox"]').onchange = async (e) => {
      const box = e.target;
      box.disabled = true;
      try {
        await api("bots", { site: selected.id, enabled: box.checked });
        selected.bots = +box.checked;
        if (data) drawCards();
      } catch (err) {
        box.checked = !box.checked;
        error(err);
      }
      box.disabled = false;
    };
  }
  $("#new").onclick = addSite;
  if (site !== demo) {
    try {
      const updated = (await api("sites")).find((s) => s.id === site.id);
      if ($("#excluded"))
        $("#excluded").textContent =
          fmt(updated.excluded) +
          " bot pageviews excluded since setup. Changes apply to new visits.";
    } catch (e) {
      error(e);
    }
  }
}
$("#range").innerHTML =
  icon("calendar") +
  '<select aria-label="Date range"><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30" selected>Last 30 days</option><option value="90">Last 90 days</option></select>' +
  icon("down", 15);
$("#range select").onchange = (e) => {
  days = +e.target.value;
  group = 1;
  refresh();
};
$("#export").innerHTML = icon("download") + "<span>Export</span>";
$("#export").onclick = () => {
  if (!data) return;
  const rows = data.series
    .slice(data.series.length / 2)
    .map((a, i) =>
      [new Date(data.start + i * data.step).toISOString(), ...a].join(","),
    );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          "UTC,Visitors,Pageviews,Bounce rate (%),Avg duration (seconds)",
          ...rows,
        ].join("\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = site.domain + "-" + days + "d.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("#settings").innerHTML = icon("settings", 19) + "<span>Settings</span>";
$("#settings").onclick = settings;
$("#live").onclick = liveView;
$("#close").onclick = () => $("dialog").close();
$("dialog").onclose = () => (modal = "");
$("dialog").onclick = (e) => {
  const d = $("dialog"),
    r = d.getBoundingClientRect();
  if (
    e.target === d &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    d.close();
};
function menu(open) {
  $("#menu").hidden = !open;
  $("#site").setAttribute("aria-expanded", open);
}
document.onclick = (e) =>
  menu(!!e.target.closest("#site") && $("#menu").hidden);
document.onkeydown = (e) => {
  if (e.key === "Escape") menu(false);
};
window.onresize = plot;
let polls = 0;
setInterval(() => {
  if (!document.hidden && data)
    refresh(
      !!modal ||
        (++polls % 6 !== 0 && data.totals[1][1] > 0) ||
        !!document.activeElement.closest("#chart,#metrics,#cards"),
      true,
    );
}, 10000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && data) refresh(false, true);
});
async function init() {
  if (!local) sites = await api("sites");
  let saved;
  try {
    saved = localStorage.getItem("site");
  } catch {}
  choose(
    saved === "demo" || sites.some((s) => s.id === saved)
      ? saved
      : sites[0]?.id,
  );
}
init().catch(error);
