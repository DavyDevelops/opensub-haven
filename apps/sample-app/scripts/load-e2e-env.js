import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const generated = path.resolve(dir, "../.env.e2e.generated");
const fallback = path.resolve(dir, "../.env.e2e.example");

if (fs.existsSync(generated)) {
  const lines = fs.readFileSync(generated, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    if (!process.env[key]) process.env[key] = value;
  }
  console.log("Loaded E2E env from .env.e2e.generated");
} else if (fs.existsSync(fallback)) {
  console.warn("Run npm run db:seed:e2e from repo root to generate .env.e2e.generated");
}
