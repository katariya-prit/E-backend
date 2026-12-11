import { spawnSync } from "node:child_process";
import { getDatabaseUrl } from "../src/config/database.ts";

const argv = process.argv.slice(2);
const hasTarget = argv[0] === "online" || argv[0] === "local";
const isOnline = hasTarget && argv[0] === "online";
const args = hasTarget ? argv.slice(1) : argv;

const result = spawnSync("npx", ["prisma", ...args], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DATABASE_URL: getDatabaseUrl(isOnline) },
});

process.exit(result.status ?? 1);