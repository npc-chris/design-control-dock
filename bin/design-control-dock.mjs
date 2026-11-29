#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startSyncServer } from "../sync-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_DIR = path.resolve(__dirname, "..");

const printHelp = () => {
  console.log(`Design Control Dock CLI

Usage:
  npx design-control-dock [options]

Options:
  -p, --port <port>   Port to bind on 127.0.0.1 (default: 4321 or $DOCK_PORT)
  -d, --dir <path>    Target project directory (default: current working directory)
  -v, --version       Print version
  -h, --help          Show this help message`);
};

const args = process.argv.slice(2);
let port = Number(process.env.DOCK_PORT || 4321);
let cwd = process.cwd();

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-h" || a === "--help") {
    printHelp();
    process.exit(0);
  }
  if (a === "-v" || a === "--version") {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8"));
    console.log(pkg.version);
    process.exit(0);
  }
  if ((a === "-p" || a === "--port") && args[i + 1]) {
    const parsed = Number(args[++i]);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      console.error(`Invalid port: ${args[i]}`);
      process.exit(1);
    }
    port = parsed;
    continue;
  }
  if ((a === "-d" || a === "--dir") && args[i + 1]) {
    cwd = path.resolve(args[++i]);
    continue;
  }
  console.error(`Unknown argument: ${a}`);
  printHelp();
  process.exit(1);
}

startSyncServer({ cwd, port, packageDir: PACKAGE_DIR });
