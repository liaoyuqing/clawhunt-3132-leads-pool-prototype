import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SHOT_DIR = "docs/screenshots";
const OUT = "docs/evidence/screenshots.sha256";
const files = fs.readdirSync(SHOT_DIR).filter((name) => name.endsWith(".png")).sort();
const lines = files.map((name) => {
  const bytes = fs.readFileSync(path.join(SHOT_DIR, name));
  return createHash("sha256").update(bytes).digest("hex") + "  " + name;
});
fs.writeFileSync(OUT, lines.join("\n") + "\n", "utf8");
console.log("hashed " + files.length + " screenshots -> " + OUT);