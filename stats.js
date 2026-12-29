import aggregate from "./public/report.js";

export function report(db, site, days, options = {}, now = Date.now()) {
  const { filters = {}, offset = 0, choices } = options;
  if (!Number.isSafeInteger(offset) || offset < 0)
    throw new TypeError("Invalid offset");
  const rows = db
    .prepare(
      `SELECT rowid AS seq, visitor,time,last,pages,sources,referrers,queries,ips,countries,devices,browsers
    FROM views WHERE site=? AND time>=? ORDER BY visitor,time,rowid`,
    )
    .iterate(site, now - (days * 2 + 1) * 86400000);
  return aggregate(rows, days, now, filters, offset, choices, options.interval);
}
export function active(db, site, filters, now = Date.now()) {
  const rows = db
    .prepare(
      "SELECT * FROM views WHERE site=? AND last>=? ORDER BY visitor,time,rowid",
    )
    .iterate(site, now - 300000);
  return aggregate(rows, 1, now, filters).live;
}
