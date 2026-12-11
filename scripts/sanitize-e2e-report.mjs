import fs from "node:fs";

const FILE = "docs/evidence/e2e-report.json";
const ROOT = process.cwd();
const ROOT_POSIX = ROOT.replace(/\\/g, "/");

function cleanString(value) {
  let text = value.split(ROOT).join("").split(ROOT_POSIX).join("");
  if (/^[A-Za-z]:[\\/]/.test(text)) {
    text = text.split(/[\\/]/).pop() || text;
  }
  return text.replace(/^[\\/]+/, "").replace(/\\/g, "/");
}

function walk(value) {
  if (Array.isArray(value)) return value.map(walk);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) value[key] = walk(value[key]);
    return value;
  }
  return typeof value === "string" ? cleanString(value) : value;
}

const report = JSON.parse(fs.readFileSync(FILE, "utf8"));
fs.writeFileSync(FILE, JSON.stringify(walk(report), null, 2) + "\n", "utf8");
console.log("sanitized absolute paths in " + FILE);