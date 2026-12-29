import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { createApp } from "./app.js";
const {
  PORT = 3000,
  HOST = "127.0.0.1",
  TRAFUCHET_PASSWORD,
  TRUST_COUNTRY,
} = process.env;
if (HOST !== "127.0.0.1" && !TRAFUCHET_PASSWORD)
  throw Error("Set TRAFUCHET_PASSWORD before listening outside loopback");
mkdirSync("data", { recursive: true });
createServer(
  createApp(
    "data/trafuchet.db",
    TRAFUCHET_PASSWORD,
    TRUST_COUNTRY === "1",
    process.env.TRUST_PROXY === "1",
  ),
).listen(Number(PORT), HOST, () =>
  console.log(`Trafuchet running at http://${HOST}:${PORT}`),
);
