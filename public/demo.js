function demoData(days, filters, offset, choices, interval) {
  const count = days === 1 ? 24 : days,
    step = (days * 86400000) / count;
  const start = (Math.floor(Date.now() / step) + 1 - count) * step;
  const current = [
    310, 382, 353, 490, 416, 464, 563, 431, 394, 495, 477, 586, 708, 611, 532,
    553, 463, 527, 657, 590, 689, 842, 743, 654, 718, 692, 803, 935, 784, 862,
  ];
  const prior = [
    205, 267, 260, 346, 311, 392, 359, 291, 284, 370, 401, 354, 467, 414, 381,
    439, 351, 408, 444, 398, 524, 483, 539, 484, 451, 539, 509, 611, 532, 628,
  ];
  const series = Array.from({ length: count * 2 }, (_, i) => {
    const j = i % count,
      old = i < count;
    const v =
      days === 1
        ? Math.round(
            22 + 13 * Math.cos(j / 4) + 9 * Math.sin(j * 2) + (old ? 0 : 10),
          )
        : Math.round(
            (old ? prior : current)[(j + 30 - (count % 30)) % 30] *
              (days === 90 ? 0.68 + (0.32 * j) / count : 1),
          );
    return [
      v,
      Math.round(v * (2.45 + 0.42 * Math.sin(i * 1.7))),
      +(43 + 7 * Math.cos(i * 1.2) + 3 * Math.sin(i) + (old ? 4 : 0)).toFixed(
        1,
      ),
      Math.round(
        164 + 33 * Math.sin(i) + 21 * Math.cos(i * 2) + (old ? 0 : 14),
      ),
    ];
  });
  // Generate the same sessions for every drilldown in a reporting window.
  const now = Date.now();
  function* simulate() {
    let seed = 82,
      seq = 0;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function pick(values, weights) {
      let r = random() * 100;
      return values.find((_, i) => (r -= weights[i]) < 0) || values.at(-1);
    }
    for (const [i, [visitors, , bounce, duration]] of series.entries()) {
      const slot = start + (i - count) * step;
      for (let j = 0; j < visitors; j++) {
        const source = pick(
          [
            "google.com",
            "Direct",
            "x.com",
            "github.com",
            "reddit.com",
            "bing.com",
            "duckduckgo.com",
          ],
          [36, 25, 12, 10, 7, 6, 4],
        );
        const search = ["google.com", "bing.com", "duckduckgo.com"].includes(
          source,
        );
        const referrers =
          source === "Direct"
            ? source
            : "https://" +
              source +
              ({
                "github.com": "/acme/design",
                "reddit.com": "/r/web_design",
                "bing.com": "/search",
              }[source] || "");
        const queries = !search
          ? "Non-search"
          : source === "google.com"
            ? "Not provided"
            : pick(
                [
                  "acme design",
                  "free design templates",
                  "acme pricing",
                  "design resources",
                ],
                [45, 28, 15, 12],
              );
        const visitor = i + "-" + j;
        const ips =
          ["192.0.2.", "198.51.100.", "203.0.113."][j % 3] +
          (1 + Math.floor(random() * 245));
        const devices = pick(["Desktop", "Mobile", "Tablet"], [62, 34, 4]);
        const browsers = pick(
          ["Chrome", "Safari", "Firefox", "Edge"],
          [55, 26, 13, 6],
        );
        const countries = pick(
          ["US", "GB", "DE", "CA", "FR", "AU", "IN"],
          [41, 15, 12, 10, 9, 7, 6],
        );
        const n = random() * 100 < bounce ? 1 : 2 + Math.floor(random() * 4);
        const span = Math.round((duration * random() * 2000) / n);
        const online = i === count * 2 - 1 && j < 18;
        const endTime = Math.max(
          slot,
          online
            ? now - j * 14000
            : slot +
                Math.floor(
                  random() * Math.max(0, Math.min(now - 300001 - slot, step)),
                ),
        );
        for (let p = 0; p < n; p++) {
          const pages = pick(
            ["/", "/blog", "/pricing", "/docs", "/about", "/contact", "/login"],
            [33, 23, 16, 12, 8, 5, 3],
          );
          const time = Math.max(slot, endTime - (n - p) * span);
          yield {
            seq: seq++,
            time,
            last: Math.max(slot, endTime - (n - p - 1) * span),
            visitor,
            pages,
            sources: source,
            referrers,
            queries,
            ips,
            devices,
            browsers,
            countries,
          };
        }
      }
    }
  }
  return aggregate(simulate(), days, now, filters, offset, choices, interval);
}
