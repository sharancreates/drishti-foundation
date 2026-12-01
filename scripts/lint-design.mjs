import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, "src");

const RULES = [
  { name: "pure-black-hex", pattern: /#000\b|#000000\b|#0b0b0b\b|#111\b/gi },
  { name: "gradient", pattern: /\b(linear|radial|conic)-gradient\s*\(/gi },
  { name: "box-shadow", pattern: /\bbox-shadow\s*:/gi, allowComment: "design-lint-allow: tooltip" },
  { name: "uppercase-transform", pattern: /text-transform\s*:\s*uppercase/gi },
  { name: "letter-spacing", pattern: /\bletter-spacing\s*:/gi },
  { name: "arrow-char", pattern: /→/g },
  { name: "banned-font", pattern: /["'](Inter|Roboto|Poppins|Space Grotesk)["']/g },
  {
    name: "banned-copy",
    pattern: /\b(seamless|effortless|supercharge|revolutionize|cutting-edge|state-of-the-art|AI-powered)\b/gi,
  },
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(ts|tsx|css|json)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

const hits = [];
for (const file of walk(SRC_DIR)) {
  const content = readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    for (const rule of RULES) {
      if (rule.allowComment && line.includes(rule.allowComment)) {
        continue;
      }
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) {
        hits.push(`${relative(ROOT, file)}:${idx + 1} [${rule.name}] ${line.trim()}`);
      }
    }
  });
}

if (hits.length > 0) {
  console.error("Design lint failed with the following hits:");
  for (const hit of hits) {
    console.error("  " + hit);
  }
  process.exit(1);
}

console.log("Design lint passed: 0 banned-pattern hits.");
