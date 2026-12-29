// Shared by the SQLite service and the standalone, simulated dashboard.
function aggregate(
  rows,
  days,
  now,
  filters = {},
  offset = 0,
  choices = null,
  interval = null,
) {
  const day = 86400000;
  const step = days === 1 ? day / 24 : day;
  const end = (Math.floor(now / step) + 1) * step;
  const start = end - days * day,
    count = (days * day) / step;
  const dimensions = [
    "pages",
    "sources",
    "referrers",
    "queries",
    "ips",
    "countries",
    "devices",
    "browsers",
  ];
  // A leading ! marks an exclusion, independent of any positive selection.
  const selected = Object.entries(filters).map(([field, values]) => {
    const exclude = field.startsWith("!");
    return [exclude ? field.slice(1) : field, values, exclude];
  });
  if (
    selected.some(
      ([k, values]) =>
        !dimensions.includes(k) ||
        !Array.isArray(values) ||
        !values.length ||
        !values.every((v) => typeof v === "string"),
    )
  )
    throw new TypeError("Invalid filter");
  const rules = selected.map(([k, v, exclude]) => [k, new Set(v), exclude]);
  const matches = (row, except) =>
    rules.every(([key, set, exclude]) =>
      exclude ? !set.has(row[key]) : key === except || set.has(row[key]),
    );
  const from = start - days * day;
  if (choices) {
    if (!dimensions.includes(choices)) throw new TypeError("Invalid dimension");
    const values = new Set();
    for (const row of rows)
      if (row.time >= start && matches(row, choices)) values.add(row[choices]);
    return [...values].sort();
  }
  function metrics() {
    let visitors = 0;
    let views = 0,
      sessions = 0,
      bounces = 0,
      duration = 0;
    let previous;
    return {
      add(row) {
        if (previous?.visitor !== row.visitor) visitors++;
        views++;
        if (
          !previous ||
          previous.visitor !== row.visitor ||
          row.time - previous.last > 1800000
        ) {
          sessions++;
          bounces++;
          previous = { visitor: row.visitor, last: row.time, single: true };
        } else if (previous.single) {
          bounces--;
          previous.single = false;
        }
        const last = Math.max(row.last, previous.last);
        duration += last - previous.last;
        previous.last = last;
      },
      values: () => [
        visitors,
        views,
        sessions ? (100 * bounces) / sessions : 0,
        sessions ? duration / 1000 / sessions : 0,
      ],
    };
  }
  const buckets = Array.from({ length: count * 2 }, metrics);
  const width = days === 1 ? 3 : days === 7 ? 2 : 7,
    columns = Math.ceil(count / width);
  const grouped = Array.from({ length: columns * 2 }, metrics);
  const totals = [metrics(), metrics()];
  const groups = Object.fromEntries(dimensions.map((k) => [k, new Map()]));
  if (
    interval &&
    (!Array.isArray(interval) ||
      interval.length !== 2 ||
      !interval.every(Number.isSafeInteger))
  )
    throw new TypeError("Invalid interval");
  let logCount = 0;
  const recent = [],
    live = new Map();
  // Rows arrive ordered by visitor, then time. Keep only the requested
  // page of recent activity plus its preceding rows.
  const newest = (a, b) => b.time - a.time || b.seq - a.seq;
  const limit = offset + 50;
  for (const row of rows) {
    if (row.time < from || row.time >= end) continue;
    if (
      row.last >= now - 300000 &&
      (!live.has(row.visitor) || row.last >= live.get(row.visitor).last)
    )
      live.set(row.visitor, row);
    if (!matches(row)) continue;
    if (interval && (row.time < interval[0] || row.time >= interval[1]))
      continue;
    const i = Math.floor((row.time - from) / step),
      period = Number(i >= count);
    buckets[i].add(row);
    grouped[period * columns + Math.floor((i % count) / width)].add(row);
    totals[period].add(row);
    if (!period) continue;
    logCount++;
    recent.push(row);
    if (recent.length >= limit * 2) {
      recent.sort(newest);
      recent.length = limit;
    }
    if (interval) continue;
    for (const k of dimensions) {
      const map = groups[k],
        value = row[k];
      const entry = map.get(value) || { n: 0 };
      if (k === "pages" || entry.last !== row.visitor) entry.n++;
      entry.last = row.visitor;
      map.set(value, entry);
    }
  }
  const lists = {};
  for (const [name, map] of Object.entries(groups))
    lists[name] = Array.from(map, ([k, v]) => [k, v.n]).sort(
      (a, b) => b[1] - a[1],
    );
  const details = (row) =>
    Object.fromEntries([...dimensions, "time", "last"].map((k) => [k, row[k]]));
  if (interval)
    return {
      logCount,
      recent: recent.sort(newest).slice(offset, limit).map(details),
    };
  return {
    logCount,
    start,
    step,
    series: buckets.map((x) => x.values()),
    totals: totals.map((x) => x.values()),
    lists,
    grouped: grouped.map((x) => x.values()),
    recent: recent.sort(newest).slice(offset, limit).map(details),
    live: [...live.values()]
      .filter((r) => matches(r))
      .sort((a, b) => b.last - a.last)
      .map(details),
  };
}
if (typeof module !== "undefined") module.exports = aggregate;
