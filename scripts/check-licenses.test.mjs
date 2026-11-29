// Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
// SPDX-License-Identifier: AGPL-3.0-only
// See the LICENSE.txt file for details.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  checkNpmLicenses,
  checkPythonLockfile,
  isAllowedPythonSource,
  isLicenseExpressionCompatible,
} from "./check-licenses.mjs";

test("accepts OSI and AGPL-3.0-only compatible licenses and compound expressions", () => {
  assert.equal(isLicenseExpressionCompatible("MIT"), true);
  assert.equal(isLicenseExpressionCompatible("Apache-2.0"), true);
  assert.equal(isLicenseExpressionCompatible("AGPL-3.0-only"), true);
  assert.equal(isLicenseExpressionCompatible("LGPL-3.0-or-later"), true);
  assert.equal(isLicenseExpressionCompatible("MPL-2.0"), true);
  assert.equal(isLicenseExpressionCompatible("OFL-1.1"), true);
  assert.equal(isLicenseExpressionCompatible("(BSD-3-Clause AND Apache-2.0)"), true);
  assert.equal(isLicenseExpressionCompatible("(WTFPL OR MIT)"), true);
});

test("rejects incompatible, proprietary, and unspecified licenses", () => {
  assert.equal(isLicenseExpressionCompatible("GPL-2.0-only"), false);
  assert.equal(isLicenseExpressionCompatible("SSPL-1.0"), false);
  assert.equal(isLicenseExpressionCompatible("UNLICENSED"), false);
  assert.equal(isLicenseExpressionCompatible("UNSPECIFIED"), false);
  assert.equal(isLicenseExpressionCompatible("SEE LICENSE IN LICENSE"), false);
  assert.equal(isLicenseExpressionCompatible("(MIT AND GPL-2.0-only)"), false);
});

test("blocks dev-only non-OSI exceptions in prodOnly mode while allowing them in dev mode", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "license-test-"));
  try {
    writeFileSync(path.join(dir, "LICENSE"), "Modified MIT License\nCopyright (c) 2026 Million Software, Inc.\n");
    const packages = [{ name: "react-doctor", version: "0.9.22", license: "SEE LICENSE IN LICENSE", dir }];
    const allowlist = [
      {
        name: "react-doctor",
        version: "0.9.22",
        devOnly: true,
        declaredLicense: "SEE LICENSE IN LICENSE",
        licenseFile: "LICENSE",
        licenseFileMustContain: "Modified MIT License",
      },
    ];

    assert.equal(checkNpmLicenses({ packages, allowlist, prodOnly: false }).length, 0);
    const prodViolations = checkNpmLicenses({ packages, allowlist, prodOnly: true });
    assert.equal(prodViolations.length, 1);
    assert.match(prodViolations[0].reason, /leaked into production/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("verifies LICENSE file contents for allowlisted metadata-bug packages", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "license-test-"));
  try {
    writeFileSync(path.join(dir, "LICENSE.md"), "The MIT License (MIT)\nCopyright (c) 2015 Mike Marcacci\n");
    const packages = [{ name: "@sesamecare-oss/redlock", version: "1.4.0", license: "UNLICENSED", dir }];
    const allowlist = [
      {
        name: "@sesamecare-oss/redlock",
        version: "1.4.0",
        devOnly: false,
        declaredLicense: "UNLICENSED",
        licenseFile: "LICENSE.md",
        licenseFileMustContain: "The MIT License (MIT)",
      },
    ];

    assert.equal(checkNpmLicenses({ packages, allowlist, prodOnly: true }).length, 0);

    // If LICENSE.md changes to proprietary, verification must fail
    writeFileSync(path.join(dir, "LICENSE.md"), "All rights reserved.\n");
    const violations = checkNpmLicenses({ packages, allowlist, prodOnly: true });
    assert.equal(violations.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("flags forbidden proprietary-agent Python packages and non-PyPI sources in uv.lock", () => {
  const badLock = `
[[package]]
name = "scout-apm"
version = "3.5.3"
source = { registry = "https://pypi.org/simple" }

[[package]]
name = "sketchy-pkg"
version = "1.0.0"
source = { git = "https://example.com/sketchy.git" }

[[package]]
name = "spoofed-subdomain"
version = "1.0.0"
source = { registry = "https://pypi.org.evil.example/simple" }

[[package]]
name = "spoofed-path"
version = "1.0.0"
source = { registry = "https://evil.example/pypi.org/simple" }

[[package]]
name = "insecure-http"
version = "1.0.0"
source = { registry = "http://pypi.org/simple" }

[[package]]
name = "non-registry-pypi-host"
version = "1.0.0"
source = { git = "https://pypi.org/repo.git" }
`;
  const { violations } = checkPythonLockfile(badLock);
  assert.equal(violations.length, 6);
  assert.equal(violations[0].pkg, "scout-apm==3.5.3");
  assert.equal(violations[1].pkg, "sketchy-pkg==1.0.0");
  assert.equal(violations[2].pkg, "spoofed-subdomain==1.0.0");
  assert.equal(violations[3].pkg, "spoofed-path==1.0.0");
  assert.equal(violations[4].pkg, "insecure-http==1.0.0");
  assert.equal(violations[5].pkg, "non-registry-pypi-host==1.0.0");
});

test("validates Python lockfile sources strictly by parsed HTTPS PyPI host", () => {
  assert.equal(isAllowedPythonSource('virtual = "."'), true);
  assert.equal(isAllowedPythonSource('registry = "https://pypi.org/simple"'), true);
  assert.equal(isAllowedPythonSource('registry = "https://pypi.org.evil.example/simple"'), false);
  assert.equal(isAllowedPythonSource('registry = "https://evil.example/pypi.org/simple"'), false);
  assert.equal(isAllowedPythonSource('registry = "https://pypi.org:8443/simple"'), false);
  assert.equal(isAllowedPythonSource('registry = "http://pypi.org/simple"'), false);
  assert.equal(isAllowedPythonSource('git = "https://pypi.org/pkg.git"'), false);
});
