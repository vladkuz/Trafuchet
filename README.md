# Trafuchet

Self-hosted web analytics for your own websites, with no runtime dependencies. Trafuchet is a small Node.js service that stores visits in SQLite and shows them in a private dashboard.

![Trafuchet dashboard with simulated data](docs/screenshot.png)

- Track several websites from one dashboard
- See visitors, pageviews, bounce rate, duration and live activity
- Break traffic down by page, source, referrer, search query, country, device, browser and IP address
- Click any row to filter by it, or exclude it
- Export metrics as CSV, and switch between light and dark themes

Trafuchet stores full IP addresses and a random visitor ID in the browser's localStorage. Read [Counting and privacy](#counting-and-privacy) before using it on a public site.

## Quick start

You need Node.js 22.16 or later. There is nothing to install.

```sh
git clone https://github.com/vladkuz/Trafuchet.git
cd Trafuchet
npm start
```

## Try it

Open http://127.0.0.1:3000 and choose **Settings → Add website**. The first dashboard shows simulated data for acme.design. The site menu switches between that demo and your real sites. Opening `public/index.html` directly also works for the demo only.

For a local test, add `localhost`, copy the script into an HTML page and serve that page from a separate directory with `python3 -m http.server 8080 --bind 127.0.0.1`. Visit http://localhost:8080, then click the online count in Trafuchet. The tracker sends an event when the page is visible. The hostname must match the registered site. Ports and a leading www are ignored. Register other subdomains separately.

## Collect visits from public websites

1. Run Trafuchet on a server with persistent storage. Set a long, unique `TRAFUCHET_PASSWORD` in the service environment. Sign in as `admin` with that password. The default listener is `127.0.0.1:3000`. Override `PORT` or `HOST` as needed. Non-loopback binds require a password.
2. Serve the app at the root of a dedicated HTTPS hostname through a reverse proxy. Keep the Node port private. Preserve the Host, Authorization, Origin and User-Agent headers and forward the request body. The collector accepts 300 events per minute per address. Apply stricter rate and request-size limits at the proxy if needed. Only `/t.js` and `/event` are public. Never expose a passwordless instance via the proxy.
3. Open Trafuchet through the HTTPS hostname, select the website and copy the script from Settings into the head of your pages. The generated URL uses the dashboard's current origin. If your site uses a content security policy, allow this origin for both script-src and connect-src.

```html
<script async src="https://analytics.example.org/t.js" data-site="YOUR_SITE_ID"></script>
```

Optional country reporting requires a proxy that sets X-Country to a two-letter uppercase country code from a trusted location lookup. Strip any client-provided value first and set `TRUST_COUNTRY=1`. Otherwise countries appear as Unknown.

### Railway

Attach a volume at `/app/data` and set `HOST=0.0.0.0`, `TRAFUCHET_PASSWORD` and `TRUST_PROXY=1`. Deploy with `railway up`. If DNS is on Cloudflare, keep the record as DNS only, otherwise visitor addresses will be Cloudflare's.

## Appearance

Trafuchet follows your system theme on first use. Click the moon or sun in the header to switch themes. Your choice is stored in this browser and applies across websites.

## Explore visits

Click a row in any report to filter the whole dashboard. For example, choose a referring site, then select a page and an IP address. Open **Pageview log** to inspect matching views in time order, or click a chart point to inspect that interval. In the log and live view, select a detail to use it as another filter.

Hover over a report row or a log or live entry to reveal **Include (+)** and **Exclude (−)**. Include drills into that value and keeps filters from other categories. Exclude hides its traffic. Keyboard focus also reveals both buttons, and they stay visible on touchscreens. Exclusions stack across reports, comparison periods and exports. Click an excluded value above the chart to restore it. Exclusions last until you remove them, clear filters, switch sites or reload. They leave stored visits and collection unchanged.

**Filters** lets you search and select several values within a category. Apply one category at a time. Values within one category match with OR, categories combine with AND. Click a filter chip to remove it. Filters apply to both comparison periods, live visitors, and CSV metrics. Session metrics use only matching pageviews. Live filters apply to the latest activity per visitor.

**Referrers** shows the external origin and path available to the browser. **Traffic sources** groups by domain. Internal navigation inherits the latest acquisition source for up to 30 minutes of inactivity. **Search queries** shows available terms for recognized engines including Google, Bing, DuckDuckGo, Yahoo, Yandex, Baidu, Ecosia and Brave. The tracker reads only the engine's search parameter. It drops other query parameters and fragments. “Not provided” means the engine was recognized but no term was available. “Non-search” covers other sources. For aggregate Google queries, see [Search Console](https://support.google.com/webmasters/answer/17010961). Trafuchet cannot associate those aggregate terms with individual visitors.

**IP addresses** uses the HTTP connection address by default. Behind a reverse proxy, this will usually be the proxy address. Enable `TRUST_PROXY=1` only when the server is reachable exclusively through a trusted proxy that overwrites `X-Real-IP` with a single validated client address. Missing or invalid headers then produce Unknown. An IP may represent several visitors or change over time.

Existing databases upgrade on startup. Older views retain the source hostname with Unknown for missing IPs and queries. Existing script tags work unchanged. A cached tracker may take an hour to update.

## Counting and privacy

- The asynchronous script makes a small keepalive POST without waiting for the response. It checks for changed paths every 1.5 seconds, sends a heartbeat every 30 seconds while visible and reports when hidden. Fast route transitions and hash-only navigation may be missed.
- Visitors are browser profiles identified by a random first-party localStorage value. With storage disabled the ID lasts for the page. The script skips browsers signaling Do Not Track or Global Privacy Control. Account for this storage in your consent and privacy setup.
- The database stores IDs, timestamps, pathnames, full IP addresses, referring origins and paths, available search terms and coarse device, browser and country categories. Raw user agents are discarded. IP addresses, paths and search terms may contain personal information. Restrict access to the dashboard and backups, review your privacy notice and decide how long to retain data. Review proxy logs separately. Data stays in `data/trafuchet.db` until you remove it. Stop the service before copying the entire data directory for backup.
- Live visitors have activity within five minutes. Live data refreshes every ten seconds and the overview every minute. Sessions expire after 30 minutes of inactivity. A bounce is a single-page session. Duration estimates elapsed time to the last recorded activity. Session metrics are calculated within each UTC reporting window or chart bucket. The current bucket is partial. Trend percentages are relative to the preceding period.
- Pages count views. Other breakdowns count distinct visitors per category, so shares may add up to more than 100%. Use View all to search a breakdown. Export downloads the current period's base hourly or daily metrics.
- Known bots are filtered by user-agent patterns per site. The filter can miss disguised bots and exclude some legitimate tools. Origin checks reduce accidental submissions. Public site IDs and HTTP headers can be copied or spoofed.
- This is intended for modest personal traffic. SQLite reporting scans events in the two selected periods on the Node process. Run `npm test` to check the collector and dashboard API.

## Contributing

Issues and pull requests are welcome. Run `npm test` before submitting a change.

## License

Trafuchet is released under the [MIT License](LICENSE). The bundled fonts are under the SIL Open Font License: Inter in `public/LICENSE`, Bricolage Grotesque and IBM Plex Mono in `public/files/`.
