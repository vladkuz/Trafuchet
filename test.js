import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { runInNewContext } from "node:vm";
import { createApp } from "./app.js";

import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
function client(password, proxy = false, file = ":memory:") {
  const handler = createApp(file, password, true, proxy);
  return async (url, payload, headers = {}, code = 200) => {
    const req = Object.assign(
      Readable.from(payload ? [Buffer.from(JSON.stringify(payload))] : []),
      {
        socket: { remoteAddress: "::ffff:192.0.2.1" },
        method: payload ? "POST" : "GET",
        url,
        headers: {
          host: "localhost",
          "content-type": "application/json",
          origin: "https://example.org",
          "user-agent": "Firefox",
          ...headers,
        },
      },
    );
    let status, body;
    await handler(req, {
      setHeader() {},
      writeHead(s) {
        status = s;
      },
      end(value) {
        body = value;
      },
    });
    assert.equal(status, code, url);
    return Buffer.isBuffer(body) ? body.toString() : body && JSON.parse(body);
  };
}
test("private dashboard and public tracker", async () => {
  const request = client("pass");
  await request("/sites", null, {}, 401);
  await request("/sites", null, {
    authorization: "Basic " + Buffer.from("admin:pass").toString("base64"),
  });
  assert.match(await request("/t.js"), /keepalive/);
  await request("/event", {}, {}, 204);
});
test("tracker through to dashboard, exclusions, isolation and live view", async () => {
  const request = client();
  const { id: site } = await request(
    "/sites",
    { domain: "https://www.example.org/" },
    {},
    201,
  );
  const { id: other } = await request(
    "/sites",
    { domain: "example.net" },
    {},
    201,
  );
  const timers = [],
    pending = [];
  let event;
  const ctx = {
    document: {
      currentScript: {
        dataset: { site },
        src: "https://stats.example.net/t.js",
      },
      referrer: "https://www.google.com/search?q=blue+shoes&secret=1#secret",
      addEventListener() {},
    },
    URL,
    crypto,
    navigator: {},
    window: {},
    location: { pathname: "/a" },
    setInterval: (fn) => timers.push(fn),
    fetch(url, options) {
      event = JSON.parse(options.body);
      assert.equal(url.pathname, "/event");
      const sent = request("/event", event, { "x-country": "CA" }, 204);
      pending.push(sent);
      return sent;
    },
  };
  runInNewContext(await request("/t.js"), ctx);
  ctx.location.pathname = "/b";
  timers[0]();
  timers[1]();
  await Promise.all(pending);
  const stats = () => request("/stats?site=" + site + "&days=30");
  let result = await stats();
  assert.deepEqual(result.totals[1].slice(0, 3), [1, 2, 0]);
  assert.equal(result.grouped.at(-1)[0], 1);
  assert.deepEqual(result.lists.countries, [["CA", 1]]);
  assert.deepEqual(result.lists.sources, [["google.com", 1]]);
  assert.equal(result.live[0].pages, "/b");
  assert.deepEqual(result.lists.referrers, [
    ["https://www.google.com/search", 1],
  ]);
  assert.deepEqual(result.lists.queries, [["blue shoes", 1]]);
  assert.equal(result.recent[0].queries, "blue shoes");
  assert.equal(result.live[0].queries, "blue shoes");
  assert.equal(result.live[0].ips, "192.0.2.1");
  assert.equal(result.live[0].visitor, undefined);
  assert.equal((await request("/live?site=" + site)).length, 1);
  assert.equal(
    (await request("/stats?site=" + other + "&days=1")).live.length,
    0,
  );
  const bot = {
    ...event,
    view: true,
    page: "f".repeat(32),
    visitor: "b".repeat(32),
    path: "/c?secret",
  };
  await request("/event", bot, { origin: "https://elsewhere.org" }, 204);
  await request("/event", bot, { "user-agent": "Googlebot" }, 204);
  assert.equal((await request("/sites"))[0].excluded, 1);
  assert.equal((await stats()).totals[1][1], 2);
  await request("/bots", { site, enabled: false });
  await request("/event", bot, { "user-agent": "Googlebot" }, 204);
  result = await stats();
  assert.deepEqual(result.totals[1].slice(0, 3), [2, 3, 50]);
  assert.equal(JSON.stringify(result).includes("secret"), false);
});

test("filter combinations, live, pageview pagination and missing search terms", async () => {
  const request = client();
  const { id: site } = await request(
    "/sites",
    { domain: "example.org" },
    {},
    201,
  );
  const payload = { site, days: 7 };
  const send = (i, path, ref, headers = {}) =>
    request(
      "/event",
      {
        site,
        visitor: String(i).padStart(32, "0"),
        page: String(i).padStart(32, "0"),
        path,
        ref,
        view: true,
        term: i === 1 ? "" : "unrelated",
        ips: "203.0.113.8",
      },
      { "x-real-ip": "203.0.113.9", ...headers },
      204,
    );
  await send(1, "/a", "https://www.google.com/");
  await send(2, "/b", "https://news.example/a?key=x#id");
  await send(3, "/b", "", { "user-agent": "iPhone Mobile Safari" });
  const filters = {
    pages: ["/a", "/b"],
    devices: ["Desktop"],
    ips: ["192.0.2.1"],
  };
  const result = await request("/stats", { ...payload, filters });
  assert.equal(result.totals[1][1], 2);
  assert.equal(result.series.at(-1)[1], 2);
  const t = result.recent[0].time;
  const log = await request("/stats", {
    ...payload,
    filters,
    interval: [t - 10000, t + 1],
  });
  assert.equal(log.logCount, 2);
  assert.equal(
    (
      await request("/stats", {
        ...payload,
        filters,
        interval: [t + 1, t + 100],
      })
    ).logCount,
    0,
  );
  assert.deepEqual(result.lists.queries, [
    ["Not provided", 1],
    ["Non-search", 1],
  ]);
  assert.equal(result.recent[0].referrers, "https://news.example/a");
  assert.deepEqual(
    await request("/stats", { ...payload, filters, choices: "devices" }),
    ["Desktop", "Mobile"],
  );
  assert.equal((await request("/live", { ...payload, filters })).length, 2);
  assert.equal(
    (
      await request("/stats", {
        ...payload,
        filters: { sources: ["' OR 1=1"] },
      })
    ).totals[1][0],
    0,
  );
  await request(
    "/stats",
    { ...payload, filters: { visitor: ["id"] } },
    {},
    400,
  );
  for (let i = 4; i <= 51; i++) await send(i, "/new", "");
  assert.equal((await request("/stats", payload)).recent.length, 50);
  assert.equal(
    (await request("/stats", { ...payload, offset: 50 })).recent[0].pages,
    "/a",
  );
});
test("only trust an explicitly enabled, single IP proxy header", async () => {
  const request = client("", true);
  const { id: site } = await request(
    "/sites",
    { domain: "example.org" },
    {},
    201,
  );
  for (const [k, ip] of ["2001:db8::1", "127.0.0.1, 203.0.113.2"].entries()) {
    await request(
      "/event",
      {
        site,
        visitor: String(k).repeat(32),
        page: String(k).repeat(32),
        path: "/",
        view: true,
      },
      { "x-real-ip": ip },
      204,
    );
  }
  assert.deepEqual((await request("/stats", { site, days: 1 })).lists.ips, [
    ["2001:db8::1", 1],
    ["Unknown", 1],
  ]);
});
test("upgrade preserves old events and does not invent IPs or queries", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "trafuchet-")),
    file = join(dir, "test.sqlite");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE sites(id TEXT PRIMARY KEY,domain TEXT UNIQUE,bots INTEGER DEFAULT 1,excluded INTEGER DEFAULT 0);
 INSERT INTO sites(id,domain) VALUES ('a','example.org');
 CREATE TABLE views(site TEXT,page TEXT,visitor TEXT,time INTEGER,last INTEGER,pages TEXT,sources TEXT,countries TEXT,devices TEXT,browsers TEXT,PRIMARY KEY(site,page));`);
  db.prepare(
    "INSERT INTO views VALUES('a','p','v',?,?,'/','google.com','CA','Desktop','Firefox')",
  ).run(Date.now(), Date.now());
  db.close();
  for (let i = 0; i < 2; i++) {
    const request = client("", false, file);
    const {
      recent: [row],
    } = await request("/stats", { site: "a", days: 1 });
    assert.equal(row.referrers, "google.com");
    assert.equal(row.ips, "Unknown");
    assert.equal(row.queries, "Unknown");
  }
});

test("exclusions combine with selections across both periods and undo without deleting visits", async () => {
  const request = client("", true);
  const { id: site } = await request(
    "/sites",
    { domain: "example.org" },
    {},
    201,
  );
  const ips = ["192.0.2.1", "2001:db8::a", "192.0.2.3"];
  for (const [i, ip] of ips.entries()) {
    await request(
      "/event",
      {
        site,
        visitor: String(i).repeat(32),
        page: String(i).repeat(32),
        path: "/" + i,
        view: true,
      },
      { "x-real-ip": ip },
      204,
    );
  }
  const payload = {
    site,
    days: 7,
    filters: { devices: ["Desktop"], "!ips": ips.slice(0, 2) },
  };
  const result = await request("/stats", payload);
  assert.deepEqual(result.lists.ips, [[ips[2], 1]]);
  assert.equal(result.series.at(-1)[1], 1);
  assert.equal(result.grouped.at(-1)[1], 1);
  assert.equal(result.totals[1][0], 1);
  assert.deepEqual(
    result.recent.map((r) => r.pages),
    ["/2"],
  );
  assert.deepEqual(await request("/stats", { ...payload, choices: "ips" }), [
    ips[2],
  ]);
  assert.deepEqual(
    (await request("/live", payload)).map((r) => r.ips),
    [ips[2]],
  );
  assert.equal((await request("/stats", { site, days: 7 })).logCount, 3);
  const { default: aggregate } = await import("./public/report.js");
  const now = Date.now();
  const rows = ips.flatMap((ip, i) =>
    [8, 0].map((days) => ({
      visitor: String(i),
      ips: ip,
      time: now - days * 86400000,
      last: now - days * 86400000,
    })),
  );
  const comparison = aggregate(rows, 7, now, { "!ips": [ips[0]] });
  assert.deepEqual(
    comparison.totals.map((t) => t[1]),
    [2, 2],
  );
});

test("theme follows system preference until the user picks a saved theme", async () => {
  const request = client();
  const script = await request("/theme.js");
  const root = { dataset: {} },
    button = {
      setAttribute(name, value) {
        this[name] = value;
      },
    };
  const system = {
    matches: true,
    addEventListener(_, handler) {
      this.change = handler;
    },
  };
  const store = new Map();
  const load = () =>
    runInNewContext(script, {
      document: {
        documentElement: root,
        getElementById: () => button,
        addEventListener: (_, fn) => fn(),
      },
      window: { matchMedia: () => system },
      localStorage: {
        getItem: (key) => store.get(key),
        setItem: (key, value) => store.set(key, value),
      },
    });
  load();
  assert.equal(root.dataset.theme, "dark");
  system.matches = false;
  system.change();
  assert.equal(root.dataset.theme, "light");
  button.onclick();
  assert.equal(button["aria-label"], "Switch to light theme");
  load();
  assert.equal(root.dataset.theme, "dark");
  button.onclick();
  assert.equal(root.dataset.theme, "light");
});
test("event collection is rate limited per address", async () => {
  const request = client("pass", true);
  const from = (ip) => ({ "x-real-ip": ip });
  for (let i = 0; i < 300; i++)
    await request("/event", {}, from("192.0.2.10"), 204);
  await request("/event", {}, from("192.0.2.10"), 429);
  await request("/event", {}, from("192.0.2.11"), 204);
});
