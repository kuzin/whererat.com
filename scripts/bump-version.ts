/**
 * Bumps the site's version in versions.json and package.json.
 *
 *   yarn version:bump <major|minor|patch>
 */

import fs from "fs";
import path from "path";

const ROOT = path.join(__dirname, "..");
const BUMPS = ["major", "minor", "patch"] as const;
type Bump = (typeof BUMPS)[number];

function bumpSemver(version: string, bump: Bump): string {
  const [major, minor, patch] = version.split(".").map(Number);
  switch (bump) {
    case "major": return `${major + 1}.0.0`;
    case "minor": return `${major}.${minor + 1}.0`;
    case "patch": return `${major}.${minor}.${patch + 1}`;
  }
}

function setJsonKey(file: string, key: string, value: string): void {
  const filePath = path.join(ROOT, file);
  const data = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>;
  data[key] = value;
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
  console.log(`✓ ${file}`);
}

const bump = process.argv[2] as Bump;
if (!BUMPS.includes(bump)) {
  console.error("Usage: yarn version:bump <major|minor|patch>");
  process.exit(1);
}

const { web: current } = JSON.parse(fs.readFileSync(path.join(ROOT, "versions.json"), "utf8")) as { web: string };
const next = bumpSemver(current, bump);
setJsonKey("versions.json", "web", next);
setJsonKey("package.json", "version", next);
console.log(`\n${current} → ${next}`);
