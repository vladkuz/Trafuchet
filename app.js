import { isIP } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { report, active } from "./stats.js";

const files = new Map();
for (const path of [
  "index.html",
  "favicon.svg",
  "app.js",
  "demo.js",
  "report.js",
  "style.css",
  "theme.js",
  "files/bricolage-grotesque-latin-wght-normal.woff2",
  "files/ibm-plex-mono-latin-500-normal.woff2",
  "t.js",
  ...[400, 500, 600, 700].map(
    (w) => "files/inter-latin-" + w + "-normal.woff2",
  ),
]) {
  files.set(
    "/" + path,
    readFileSync(new URL("./public/" + path, import.meta.url)),
  );
}
// The same HTML can be previewed as a standalone demo without the API.
files.set(
  "/index.html",
  files.get("/index.html").toString().replace("<body>", "<body data-api>"),
);
const mime = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};
const bot =
  /bot|crawler|spider|headless|lighthouse|preview|slurp|curl|wget|python|scan|monitor|facebookexternalhit|httpclient|puppeteer|phantomjs/i;
function host(input) {
  if (typeof input !== "string" || !input || input.length > 300) return "";
  try {
    const u = new URL(input.includes("://") ? input : "https://" + input);
    if (
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      !/^[a-z0-9.-]+$/.test(u.hostname)
    )
      return "";
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function createApp(
  file,
  password = "",
  trustCountry = false,
  trustProxy = false,
) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS sites(id TEXT PRIMARY KEY,domain TEXT UNIQUE,bots INTEGER DEFAULT 1,excluded INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS views(site TEXT,page TEXT,visitor TEXT,time INTEGER,last INTEGER,pages TEXT,sources TEXT,countries TEXT,devices TEXT,browsers TEXT,PRIMARY KEY(site,page));
    CREATE INDEX IF NOT EXISTS visit ON views(site,visitor,last);
    CREATE INDEX IF NOT EXISTS recent ON views(site,last);
    CREATE INDEX IF NOT EXISTS timeline ON views(site,time);`);
  const existing = db
    .prepare("PRAGMA table_info(views)")
    .all()
    .map((c) => c.name);
  for (const col of ["ips", "referrers", "queries"]) {
    if (!existing.includes(col))
      db.exec(
        `ALTER TABLE views ADD COLUMN ${col} TEXT NOT NULL DEFAULT 'Unknown'`,
      );
  }
  if (!existing.includes("referrers"))
    db.exec("UPDATE views SET referrers=sources");
  const siteById = db.prepare("SELECT * FROM sites WHERE id=?");
  const auth = Buffer.from(
    "Basic " + Buffer.from("admin:" + password).toString("base64"),
  );
  // Fixed one-minute window per address, cleared together to bound memory.
  const hits = new Map();
  let windowStart = 0;
  function limited(address) {
    const now = Date.now();
    if (now - windowStart >= 60000) {
      hits.clear();
      windowStart = now;
    }
    const count = (hits.get(address) || 0) + 1;
    hits.set(address, count);
    return count > 300;
  }
  function collect(headers, data, site, remote) {
    if (!site || host(headers.origin) !== site.domain) return;
    const { visitor, page, path, view, ref } = data;
    if (
      ![visitor, page].every(
        (x) => typeof x === "string" && /^[a-f0-9]{32}$/.test(x),
      ) ||
      typeof path !== "string" ||
      !path.startsWith("/")
    )
      return;
    const ua = headers["user-agent"] || "";
    if (site.bots && (!ua || bot.test(ua))) {
      if (view === true)
        db.prepare("UPDATE sites SET excluded=excluded+1 WHERE id=?").run(
          site.id,
        );
      return;
    }
    const now = Date.now();
    if (view === false) {
      db.prepare(
        "UPDATE views SET last=? WHERE site=? AND page=? AND visitor=? AND last>=?",
      ).run(now, site.id, page, visitor, now - 1800000);
      return;
    }
    if (view !== true) return;
    const domain = host(ref);
    let source = "Direct",
      referrer = "Direct",
      query = "Non-search";
    if (domain && domain !== site.domain) {
      source = domain;
      referrer = domain;
      try {
        const url = new URL(ref);
        referrer = (
          url.origin + (url.pathname === "/" ? "" : url.pathname)
        ).slice(0, 768);
      } catch {} // Older trackers only send a hostname.
      if (
        /(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|yandex\.[a-z]+|baidu\.com|ecosia\.org|search\.brave\.com)$/i.test(
          domain,
        )
      ) {
        query =
          typeof data.term === "string" && data.term.trim()
            ? data.term.trim().slice(0, 256)
            : "Not provided";
      }
    } else {
      const prior = db
        .prepare(
          "SELECT sources,referrers,queries FROM views WHERE site=? AND visitor=? AND last>=? ORDER BY last DESC,rowid DESC LIMIT 1",
        )
        .get(site.id, visitor, now - 1800000);
      if (prior)
        ({ sources: source, referrers: referrer, queries: query } = prior);
    }
    const address = trustProxy ? headers["x-real-ip"] : remote;
    const ip =
      typeof address === "string" && isIP(address)
        ? address.replace(/^::ffff:(?=\d+\.)/i, "")
        : "Unknown";
    const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)
      ? "Tablet"
      : /Mobile|iPhone/i.test(ua)
        ? "Mobile"
        : "Desktop";
    const browser = /Edg/.test(ua)
      ? "Edge"
      : /Firefox|FxiOS/.test(ua)
        ? "Firefox"
        : /Chrome|CriOS/.test(ua)
          ? "Chrome"
          : /Safari/.test(ua)
            ? "Safari"
            : "Other";
    const country = trustCountry && headers["x-country"];
    db.prepare(
      "INSERT OR IGNORE INTO views(site,page,visitor,time,last,pages,sources,countries,devices,browsers,ips,referrers,queries) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ).run(
      site.id,
      page,
      visitor,
      now,
      now,
      path.split(/[?#]/)[0].slice(0, 512),
      source,
      country && /^[A-Z]{2}$/.test(country) ? country : "Unknown",
      device,
      browser,
      ip,
      referrer,
      query,
    );
  }
  return async function handle(req, res) {
    const send = (code, value) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(value));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      const url = new URL(req.url, "http://localhost");
      const path = url.pathname === "/" ? "/index.html" : url.pathname;
      const event = path === "/event";
      if (!event && path !== "/t.js") {
        const supplied = Buffer.from(req.headers.authorization || "");
        if (
          password &&
          (supplied.length !== auth.length || !timingSafeEqual(auth, supplied))
        ) {
          res.setHeader("WWW-Authenticate", 'Basic realm="Trafuchet"');
          return send(401);
        }
        if (
          !password &&
          !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)
        )
          return send(403);
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
        );
      }
      if (files.has(path)) {
        if (path === "/t.js")
          res.setHeader("Cache-Control", "public, max-age=3600");
        res.writeHead(200, { "Content-Type": mime[path.split(".").pop()] });
        return res.end(files.get(path));
      }
      if (req.method === "POST") {
        if (!event && req.headers["content-type"] !== "application/json")
          return send(403);
        if (
          event &&
          limited(
            trustProxy ? req.headers["x-real-ip"] : req.socket?.remoteAddress,
          )
        )
          return send(429);
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          if ((size += chunk.length) > (event ? 8192 : 65536)) return send(413);
          chunks.push(chunk);
        }
        const data = JSON.parse(Buffer.concat(chunks));
        if (event) {
          if (typeof data.site === "string")
            collect(
              req.headers,
              data,
              siteById.get(data.site),
              req.socket?.remoteAddress,
            );
          return send(204);
        }
        if (path === "/stats" || path === "/live") {
          if (!siteById.get(data.site) || ![1, 7, 30, 90].includes(data.days))
            return send(400, "Invalid report");
          return send(
            200,
            path === "/live"
              ? active(db, data.site, data.filters)
              : report(db, data.site, data.days, data),
          );
        }
        if (path === "/sites") {
          const domain = host(data.domain?.trim());
          if (!domain) return send(400, "Enter a valid hostname");
          const id = randomUUID();
          if (
            !db
              .prepare("INSERT OR IGNORE INTO sites(id,domain) VALUES(?,?)")
              .run(id, domain).changes
          )
            return send(409, "Site already exists");
          return send(201, { id });
        }
        if (path === "/bots" && typeof data.enabled === "boolean") {
          db.prepare("UPDATE sites SET bots=? WHERE id=?").run(
            +data.enabled,
            data.site,
          );
          return send(200, true);
        }
      }
      if (path === "/sites")
        return send(200, db.prepare("SELECT * FROM sites").all());
      if (path === "/live")
        return send(200, active(db, url.searchParams.get("site")));
      if (path === "/stats") {
        const id = url.searchParams.get("site"),
          days = Number(url.searchParams.get("days"));
        if (siteById.get(id) && [1, 7, 30, 90].includes(days))
          return send(200, report(db, id, days));
      }
      send(404);
    } catch (e) {
      if (e instanceof SyntaxError || e instanceof TypeError)
        return send(400, "Invalid request");
      console.error(e);
      send(500, "Server error");
    }
  };
}
