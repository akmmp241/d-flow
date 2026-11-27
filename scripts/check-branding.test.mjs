// Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
// SPDX-License-Identifier: AGPL-3.0-only
// See the LICENSE.txt file for details.

import assert from "node:assert/strict";
import test from "node:test";
import { findViolationsInText, isScannableFile } from "./check-branding.mjs";

test("flags disallowed Plane domains, emails, repo links, and twitter handles", () => {
  const sample = [
    "Visit https://plane.so/pricing for details",
    "Contact support@plane.so",
    "Clone https://github.com/makeplane/plane",
    "Follow @planepowers",
  ].join("\n");

  const violations = findViolationsInText("apps/web/app/root.tsx", sample, []);
  const rules = new Set(violations.map((v) => v.rule));

  assert.ok(rules.has("plane-domain"));
  assert.ok(rules.has("plane-email"));
  assert.ok(rules.has("upstream-repository"));
  assert.ok(rules.has("twitter-handle"));
});

test("allows factual upstream repository reference when allowlisted", () => {
  const allowlist = [
    {
      pathPattern: "^README\\.md$",
      rules: ["upstream-repository"],
    },
  ];

  const violations = findViolationsInText("README.md", "Forked from https://github.com/makeplane/plane\n", allowlist);
  assert.equal(violations.length, 0);

  const emailViolations = findViolationsInText("README.md", "Email support@plane.so\n", allowlist);
  assert.ok(emailViolations.some((v) => v.rule === "plane-email"));
});

test("scans Dockerfile variants, env examples, and config files while skipping lockfiles and binaries", () => {
  assert.equal(isScannableFile("apps/api/Dockerfile.dev"), true);
  assert.equal(isScannableFile("apps/api/Dockerfile.api"), true);
  assert.equal(isScannableFile("apps/api/.env.example"), true);
  assert.equal(isScannableFile("apps/api/pytest.ini"), true);
  assert.equal(isScannableFile("pnpm-lock.yaml"), false);
  assert.equal(isScannableFile("apps/api/uv.lock"), false);
  assert.equal(isScannableFile("docs/brand/logo.png"), false);
});
