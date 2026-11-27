// Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
// SPDX-License-Identifier: AGPL-3.0-only
// See the LICENSE.txt file for details.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const RULES = [
  { name: "plane-domain", pattern: /(?:[\w.-]+\.)?plane\.so\b/gi },
  { name: "plane-email", pattern: /[\w.+-]+@plane\.so\b/gi },
  { name: "upstream-repository", pattern: /github\.com\/makeplane(?:\/|\b)/gi },
  { name: "twitter-handle", pattern: /@planepowers\b/gi },
];

const TEXT_FILE =
  /(?:^|\/)(?:[^/.]+|Dockerfile\.[^/]+|.*\.(?:cfg|cjs|conf|css|env|example|html|ini|js|json|jsx|md|mjs|py|sh|svg|toml|ts|tsx|txt|yaml|yml))$/i;

export function isScannableFile(file) {
  return TEXT_FILE.test(file) && file !== "pnpm-lock.yaml" && !file.endsWith("uv.lock");
}

function isAllowed(allowlist, file, line, rule) {
  return allowlist.some((entry) => {
    if (!entry.rules.includes(rule)) return false;
    if (!new RegExp(entry.pathPattern).test(file)) return false;
    return !entry.linePattern || new RegExp(entry.linePattern).test(line);
  });
}

export function findViolationsInText(file, content, allowlist = []) {
  const violations = [];

  for (const [index, line] of content.split(/\r?\n/).entries()) {
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line) && !isAllowed(allowlist, file, line, rule.name)) {
        violations.push({ file, line: index + 1, rule: rule.name, text: line.trim() });
      }
    }
  }

  return violations;
}

export function checkBranding({ cwd = process.cwd(), files = [], allowlist } = {}) {
  const resolvedAllowlist =
    allowlist ?? JSON.parse(readFileSync(new URL("./branding-allowlist.json", import.meta.url), "utf8"));
  return files
    .filter((file) => isScannableFile(file))
    .flatMap((file) => {
      try {
        return findViolationsInText(file, readFileSync(`${cwd}/${file}`, "utf8"), resolvedAllowlist);
      } catch {
        return [];
      }
    });
}

function defaultGitFiles(cwd) {
  return execFileSync("git", ["ls-files", "--cached"], { cwd, encoding: "utf8" }).split("\n").filter(Boolean);
}

const invokedPath = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invokedPath) {
  const args = process.argv.slice(2);
  let files;
  if (args.includes("--stdin")) {
    files = readFileSync(0, "utf8").split("\n").filter(Boolean);
  } else if (args.length > 0) {
    files = args;
  } else {
    files = defaultGitFiles(process.cwd());
  }

  const violations = checkBranding({ files });
  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.text}`);
    }
    console.error(`Found ${violations.length} disallowed upstream branding reference(s).`);
    process.exitCode = 1;
  } else {
    console.log("Branding check passed.");
  }
}
