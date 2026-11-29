// Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
// SPDX-License-Identifier: AGPL-3.0-only
// See the LICENSE.txt file for details.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// OSI-approved and AGPL-3.0-only compatible licenses (plus OFL-1.1 for font assets
// and CC-BY-4.0 for non-software browser data such as caniuse-lite).
export const ALLOWED_LICENSES = new Set([
  "0BSD",
  "AGPL-3.0-only",
  "AGPL-3.0-or-later",
  "Apache-2.0",
  "BlueOak-1.0.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "CC-BY-3.0",
  "CC-BY-4.0",
  "CC0-1.0",
  "GPL-3.0-only",
  "GPL-3.0-or-later",
  "ISC",
  "LGPL-3.0-only",
  "LGPL-3.0-or-later",
  "MIT",
  "MIT-0",
  "MPL-2.0",
  "OFL-1.1",
  "Python-2.0",
  "Unlicense",
  "Zlib",
]);

export const FORBIDDEN_PYTHON_PACKAGES = new Set(["scout-apm"]);

const ALLOWED_PYPI_HOSTS = new Set(["pypi.org"]);

const RUNTIME_NODE_DOCKERFILES = ["apps/live/Dockerfile.live", "apps/space/Dockerfile.space"];

/**
 * Evaluate simple SPDX expressions (single IDs, `A OR B`, `A AND B`, parenthesized).
 * - `OR`: compatible if at least one branch is allowed.
 * - `AND`: compatible only if all branches are allowed.
 */
export function isLicenseExpressionCompatible(rawLicense) {
  if (!rawLicense || typeof rawLicense !== "string") return false;
  const expr = rawLicense
    .trim()
    .replace(/^\((.+)\)$/, "$1")
    .trim();
  if (!expr) return false;
  if (ALLOWED_LICENSES.has(expr)) return true;

  if (/\s+OR\s+/i.test(expr)) {
    return expr.split(/\s+OR\s+/i).some((part) => isLicenseExpressionCompatible(part));
  }
  if (/\s+AND\s+/i.test(expr)) {
    return expr.split(/\s+AND\s+/i).every((part) => isLicenseExpressionCompatible(part));
  }
  return false;
}

export function normalizeDeclaredLicense(pkg) {
  let lic = pkg.license;
  if (typeof lic === "object" && lic !== null) {
    lic = lic.type || JSON.stringify(lic);
  }
  if (!lic && Array.isArray(pkg.licenses)) {
    lic = pkg.licenses.map((l) => l.type || l).join(" OR ");
  }
  return lic ? String(lic).trim() : "UNSPECIFIED";
}

function scanPackageDir(dir, seen) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith(".")) continue;
    const fullPath = path.join(dir, entry);
    if (entry.startsWith("@")) {
      if (statSync(fullPath).isDirectory()) scanPackageDir(fullPath, seen);
      continue;
    }
    const pkgJsonPath = path.join(fullPath, "package.json");
    if (!existsSync(pkgJsonPath)) continue;
    try {
      const pkg = JSON.parse(readFileSync(pkgJsonPath, "utf8"));
      if (!pkg.name || !pkg.version) continue;
      const key = `${pkg.name}@${pkg.version}`;
      if (seen.has(key)) continue;
      seen.set(key, {
        name: pkg.name,
        version: pkg.version,
        license: normalizeDeclaredLicense(pkg),
        dir: fullPath,
      });
    } catch {
      // Ignore malformed package directories
    }
  }
}

export function collectInstalledNpmPackages(cwd = process.cwd()) {
  const seen = new Map();
  const pnpmDir = path.join(cwd, "node_modules", ".pnpm");
  if (!existsSync(pnpmDir)) return [];

  for (const entry of readdirSync(pnpmDir)) {
    const nm = path.join(pnpmDir, entry, "node_modules");
    if (existsSync(nm)) scanPackageDir(nm, seen);
  }
  return [...seen.values()].toSorted((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

export function checkNpmLicenses({ packages, allowlist, prodOnly = false }) {
  const violations = [];

  for (const pkg of packages) {
    if (isLicenseExpressionCompatible(pkg.license)) continue;

    const exception = allowlist.find(
      (entry) =>
        entry.name === pkg.name &&
        (!entry.version || entry.version === pkg.version) &&
        (!entry.declaredLicense || entry.declaredLicense === pkg.license)
    );

    if (!exception) {
      violations.push({
        scope: "npm",
        pkg: `${pkg.name}@${pkg.version}`,
        license: pkg.license,
        reason: "License is not in the AGPL-3.0-only compatible allowlist",
      });
      continue;
    }

    if (prodOnly && exception.devOnly) {
      violations.push({
        scope: "npm",
        pkg: `${pkg.name}@${pkg.version}`,
        license: pkg.license,
        reason: "Dev/CI-only non-OSI package leaked into production dependency set",
      });
      continue;
    }

    if (exception.licenseFile && exception.licenseFileMustContain && pkg.dir) {
      const licPath = path.join(pkg.dir, exception.licenseFile);
      if (!existsSync(licPath)) {
        violations.push({
          scope: "npm",
          pkg: `${pkg.name}@${pkg.version}`,
          license: pkg.license,
          reason: `Expected license file ${exception.licenseFile} is missing`,
        });
        continue;
      }
      const licContent = readFileSync(licPath, "utf8");
      if (!licContent.includes(exception.licenseFileMustContain)) {
        violations.push({
          scope: "npm",
          pkg: `${pkg.name}@${pkg.version}`,
          license: pkg.license,
          reason: `License file ${exception.licenseFile} does not contain expected text "${exception.licenseFileMustContain}"`,
        });
      }
    }
  }

  return violations;
}

export function isAllowedPythonSource(source) {
  if (!source || typeof source !== "string") return false;
  const trimmed = source.trim();
  if (trimmed === 'virtual = "."') return true;

  const registryMatch = /^registry\s*=\s*"([^"]+)"$/.exec(trimmed);
  if (!registryMatch) return false;

  try {
    const parsed = new URL(registryMatch[1]);
    return parsed.protocol === "https:" && ALLOWED_PYPI_HOSTS.has(parsed.host);
  } catch {
    return false;
  }
}

export function checkPythonLockfile(uvLockContent) {
  const violations = [];
  const pkgs = [];
  const matches = uvLockContent.matchAll(
    /\[\[package\]\]\nname = "([^"]+)"\nversion = "([^"]+)"\nsource = \{ ([^}]+) \}/g
  );

  for (const [, name, version, source] of matches) {
    pkgs.push({ name, version, source });
    if (FORBIDDEN_PYTHON_PACKAGES.has(name)) {
      violations.push({
        scope: "python",
        pkg: `${name}==${version}`,
        license: "proprietary-agent",
        reason: `Forbidden package "${name}" found in apps/api/uv.lock`,
      });
    }
    if (!isAllowedPythonSource(source)) {
      violations.push({
        scope: "python",
        pkg: `${name}==${version}`,
        license: "unknown-source",
        reason: `Non-PyPI package source in apps/api/uv.lock: ${source}`,
      });
    }
  }

  return { packages: pkgs, violations };
}

export function checkRuntimeDockerfiles(cwd = process.cwd()) {
  const violations = [];
  for (const relPath of RUNTIME_NODE_DOCKERFILES) {
    const absPath = path.join(cwd, relPath);
    if (!existsSync(absPath)) continue;
    const content = readFileSync(absPath, "utf8");
    if (!/pnpm\s+install[^\n]*--prod\b/.test(content)) {
      violations.push({
        scope: "docker",
        pkg: relPath,
        license: "AGPL-3.0-only",
        reason: "Runtime Dockerfile copies node_modules without pruning devDependencies via `pnpm install --prod`",
      });
    }
    if (!content.includes("react-doctor")) {
      violations.push({
        scope: "docker",
        pkg: relPath,
        license: "AGPL-3.0-only",
        reason: "Runtime Dockerfile is missing explicit build-time guard against react-doctor leakage",
      });
    }
  }
  return violations;
}

export function buildThirdPartyNoticesMarkdown({ npmPackages, pythonPackages }) {
  const lines = [
    "# Third-Party Software Notices — DFlow",
    "",
    "This file lists the third-party open-source packages resolved in DFlow.",
    "DFlow itself is licensed under **AGPL-3.0-only** (see `LICENSE.txt`).",
    "",
    `## JavaScript / TypeScript Dependencies (${npmPackages.length} packages)`,
    "",
    "| Package | Version | License |",
    "| :--- | :--- | :--- |",
    ...npmPackages.map((p) => `| \`${p.name}\` | \`${p.version}\` | \`${p.license}\` |`),
    "",
    `## Python Dependencies (${pythonPackages.length} packages)`,
    "",
    "| Package | Version | Source |",
    "| :--- | :--- | :--- |",
    ...pythonPackages
      .filter((p) => !p.source.includes('virtual = "."'))
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((p) => `| \`${p.name}\` | \`${p.version}\` | PyPI |`),
    "",
  ];
  return lines.join("\n");
}

export function runComplianceCheck({ cwd = process.cwd(), prodOnly = false, emitNoticesPath } = {}) {
  const allowlist = JSON.parse(readFileSync(new URL("./license-allowlist.json", import.meta.url), "utf8"));
  const npmPackages = collectInstalledNpmPackages(cwd);
  const npmViolations = checkNpmLicenses({ packages: npmPackages, allowlist, prodOnly });

  const uvLockPath = path.join(cwd, "apps", "api", "uv.lock");
  const pyResult = existsSync(uvLockPath)
    ? checkPythonLockfile(readFileSync(uvLockPath, "utf8"))
    : { packages: [], violations: [] };

  const dockerViolations = checkRuntimeDockerfiles(cwd);
  const violations = [...npmViolations, ...pyResult.violations, ...dockerViolations];

  if (emitNoticesPath) {
    const md = buildThirdPartyNoticesMarkdown({
      npmPackages: npmPackages.filter((p) => !allowlist.some((a) => a.name === p.name && a.devOnly)),
      pythonPackages: pyResult.packages,
    });
    writeFileSync(path.resolve(cwd, emitNoticesPath), md, "utf8");
  }

  return {
    npmCount: npmPackages.length,
    pythonCount: pyResult.packages.length,
    violations,
  };
}

const invokedPath = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invokedPath) {
  const args = process.argv.slice(2);
  const prodOnly = args.includes("--prod");
  const emitIdx = args.indexOf("--emit-notices");
  const emitNoticesPath = emitIdx !== -1 ? args[emitIdx + 1] : undefined;

  const { npmCount, pythonCount, violations } = runComplianceCheck({ prodOnly, emitNoticesPath });

  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`[${v.scope}] ${v.pkg} (${v.license}): ${v.reason}`);
    }
    console.error(`License compliance check failed with ${violations.length} violation(s).`);
    process.exitCode = 1;
  } else {
    console.log(
      `License compliance check passed (${npmCount} npm packages, ${pythonCount} Python packages, runtime Dockerfiles verified${prodOnly ? ", prod-only mode" : ""}).`
    );
  }
}
