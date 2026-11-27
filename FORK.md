# d-flow — fork maintenance guide

## Project origins & independence

d-flow is an independent, community-driven fork of
[makeplane/plane](https://github.com/makeplane/plane) (`AGPL-3.0-only`), originally
developed by Plane Software, Inc. and its contributors. It has been modified and
independently maintained by **Doscom (Dinus Open Source Community)** since November 2026. We acknowledge and appreciate the work of the original Plane developers and
contributors.

d-flow is not affiliated with, endorsed by, or officially supported by Plane Software,
Inc. "Plane" and the Plane logo are trademarks of Plane Software, Inc.

## Fork vision & architectural principles

d-flow is tailored for small-to-medium organizations and communities (such as teams of
under ~50 members) that prioritize operational simplicity and maintainability over
enterprise complexity:

- **Simplicity over feature completeness:** focus on core workflows and remove
  unnecessary complexity.
- **Fewer infrastructure dependencies:** prefer consolidating services (for example,
  evaluating broker consolidation and optional services) to keep self-hosting lightweight.
- **Prefer existing technologies & modular monolith:** retain Django and React,
  organizing responsibilities through modules rather than unnecessary new services.
- **Self-hosting first & operational simplicity:** installation, upgrades, backups, and
  restores should remain straightforward.
- **Avoid premature scaling & unnecessary abstractions:** design for real operational
  needs and measure before optimizing.
- **Security & privacy by default:** simplification must never weaken security, and
  vendor telemetry should be controllable / disabled by default.

## Fork isolation strategy

To keep upstream synchronizations low-friction and auditable, isolate fork-specific code
wherever practical:

- **Backend extensions** should live in dedicated extension modules (for example,
  `apps/api/plane/ext/` with isolated models, migrations, serializers, views, and URLs)
  rather than invasive edits to upstream Django apps.
- **Frontend extensions** should prefer the community-edition overlay (`apps/web/ce/`)
  and existing extension points before modifying upstream core components.
- **Core edits** to upstream-owned files should remain minimal, append-only where
  possible, and recorded in the core-touch ledger below.

## Syncing with upstream

Upstream provenance is recorded in [`UPSTREAM_BASE.json`](UPSTREAM_BASE.json).

```sh
git remote add upstream https://github.com/makeplane/plane.git   # once
git fetch upstream
git merge upstream/preview       # merge, never rebase — fork history is published
```

After every upstream sync:

1. Update `revision`, `package_version`, and `synced_at` in `UPSTREAM_BASE.json`.
2. Walk the core-touch ledger below and verify every fork touchpoint still applies.
3. Confirm that no upstream branding, support links, or Plane-owned contacts crept back
   into fork-owned public documents (`README.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`,
   `CONTRIBUTING.md`, `CODEOWNERS`, `.github/ISSUE_TEMPLATE/`, `package.json`, `setup.sh`).
4. Run repository checks (`pnpm check`, backend lint/tests) before merging.

## Commit conventions

Use Conventional Commits (`type(scope): message`). Keep commit history clean and
auditable for both upstream syncs and fork-specific changes.

## Licensing & copyright headers

The whole work is licensed under the **GNU Affero General Public License v3.0 only**
(`AGPL-3.0-only`). See [`LICENSE.txt`](LICENSE.txt) for the complete license text, which
must remain verbatim.

Follow these two copyright-header rules across the repository (see also
[`COPYRIGHT_CHECK.md`](COPYRIGHT_CHECK.md)):

- **Upstream files (including ones modified by d-flow):** keep the original
  `Copyright (c) 2023-present Plane Software, Inc. and contributors` notice from
  [`COPYRIGHT.txt`](COPYRIGHT.txt) intact — AGPL-3.0 requires preserving existing
  copyright and license notices, and removing them would violate the license.
- **Fork-authored files (new files created specifically for d-flow):** use the Doscom
  copyright header with the same `SPDX-License-Identifier: AGPL-3.0-only` tag:

  ```text
  Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
  SPDX-License-Identifier: AGPL-3.0-only
  See the LICENSE.txt file for details.
  ```

"Plane" appearing in retained copyright notices, license files, historical upstream
references, and internal module paths (`apps/api/plane/...`, `@plane/*`) is factual
attribution or internal technical naming, not trademark use. Public product branding,
documentation, support routing, and user-facing surfaces must clearly identify the
product as **d-flow** by **Doscom** and avoid implying endorsement by or affiliation
with Plane Software, Inc.

## Core-touch ledger

Every fork edit to an upstream-owned file is listed here so upstream merges can be
reviewed systematically.

| #   | File                                                                                                                                                                                                                                                                                                      | Phase         | Nature                                                                                                                                                                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `README.md`                                                                                                                                                                                                                                                                                               | Fork setup    | Replace upstream Plane marketing README with d-flow identity, Doscom attribution, non-affiliation/trademark notice, and fork documentation                                                                                                                                                                                                            |
| 2   | `SECURITY.md`                                                                                                                                                                                                                                                                                             | Fork setup    | Replace Plane security contact with d-flow GitHub Private Vulnerability Reporting and upstream Plane separation notice                                                                                                                                                                                                                                |
| 3   | `CODE_OF_CONDUCT.md`                                                                                                                                                                                                                                                                                      | Fork setup    | Scope Code of Conduct to d-flow and replace upstream enforcement email (`squawk@plane.so`) with d-flow maintainer contact via GitHub Issues                                                                                                                                                                                                           |
| 4   | `CONTRIBUTING.md`                                                                                                                                                                                                                                                                                         | Fork setup    | Route issues, PRs, and clone URLs to `akmmp241/d-flow`; document dual copyright-header policy and upstream Plane issue routing                                                                                                                                                                                                                        |
| 5   | `COPYRIGHT_CHECK.md`                                                                                                                                                                                                                                                                                      | Fork setup    | Document dual copyright-header rules (preserve upstream `COPYRIGHT.txt` on upstream files; use Doscom header on new fork-authored files)                                                                                                                                                                                                              |
| 6   | `CODEOWNERS`                                                                                                                                                                                                                                                                                              | Fork setup    | Replace upstream Plane team owners with d-flow maintainer (`@akmmp241`)                                                                                                                                                                                                                                                                               |
| 7   | `.github/ISSUE_TEMPLATE/config.yaml`, `.github/ISSUE_TEMPLATE/--bug-report.yaml`, `.github/ISSUE_TEMPLATE/--feature-request.yaml`                                                                                                                                                                         | Fork setup    | Remove upstream Plane support links, assignees, and Cloud/Commercial options; route security advisories to d-flow and upstream bugs to Plane                                                                                                                                                                                                          |
| 8   | `package.json`                                                                                                                                                                                                                                                                                            | Fork setup    | Update root `name`, `description`, and `repository` to d-flow while preserving `license: "AGPL-3.0"` and upstream `version`                                                                                                                                                                                                                           |
| 9   | `setup.sh`                                                                                                                                                                                                                                                                                                | Fork setup    | Replace Plane banner and upstream repository help link with d-flow development setup branding and `akmmp241/d-flow` issues link                                                                                                                                                                                                                       |
| 10  | `apps/api/plane/utils/otlp_endpoints.py`                                                                                                                                                                                                                                                                  | Legal/privacy | Remove default `https://telemetry.plane.so` vendor endpoint; return empty endpoint when `OTLP_ENDPOINT` is unset                                                                                                                                                                                                                                      |
| 11  | `apps/api/plane/license/bgtasks/telemetry_metrics.py`                                                                                                                                                                                                                                                     | Legal/privacy | Skip metrics export whenever `OTLP_ENDPOINT` is unset; change default `SERVICE_NAME` to `d-flow-api`                                                                                                                                                                                                                                                  |
| 12  | `apps/api/plane/license/api/views/admin.py`                                                                                                                                                                                                                                                               | Legal/privacy | Default `is_telemetry_enabled` to `False` on admin instance setup and parse boolean POST values explicitly                                                                                                                                                                                                                                            |
| 13  | `apps/api/plane/license/management/commands/register_instance.py`                                                                                                                                                                                                                                         | Legal/privacy | Default registered instances to `is_telemetry_enabled=False`, name `d-flow Community Edition`, and check `akmmp241/d-flow` releases                                                                                                                                                                                                                   |
| 14  | `apps/admin/components/instance/setup-form.tsx`, `apps/admin/app/(all)/(dashboard)/general/form.tsx`                                                                                                                                                                                                      | Legal/privacy | Default telemetry toggle to `false`, remove `developers.plane.so` telemetry links, and clarify opt-in self-hosted OTLP export                                                                                                                                                                                                                         |
| 15  | `apps/web/components/account/terms-and-conditions.tsx`, `apps/space/components/account/terms-and-conditions.tsx`                                                                                                                                                                                          | Legal/AGPL    | Remove Plane Software, Inc. Terms/Privacy links (`plane.so/legals/*`) and display self-hosted d-flow AGPL-3.0 license & source links                                                                                                                                                                                                                  |
| 16  | `apps/web/components/license/modal/upgrade-modal.tsx`                                                                                                                                                                                                                                                     | Legal/AGPL    | Replace Plane paid upgrade modal with d-flow Open-Source Edition About & AGPL-3.0 §5(d)/§13 Appropriate Legal Notices and source code dialog                                                                                                                                                                                                          |
| 17  | `apps/web/app/(all)/[workspaceSlug]/(projects)/star-us-link.tsx`, `apps/web/components/workspace/sidebar/help-section/root.tsx`, `apps/web/components/global/product-updates/footer.tsx`                                                                                                                  | Legal/AGPL    | Point Web UI repository, help menu, and updates footer to `akmmp241/d-flow` source, AGPL-3.0 license, docs, and issues instead of Plane URLs                                                                                                                                                                                                          |
| 18  | `apps/admin/app/(all)/(dashboard)/sidebar-help-section.tsx`, `apps/space/components/common/powered-by.tsx`                                                                                                                                                                                                | Legal/AGPL    | Point Admin sidebar help links and Space powered-by badge to `akmmp241/d-flow` AGPL-3.0 source & license and remove Plane branding/logo                                                                                                                                                                                                               |
| 19  | `apps/api/plane/license/utils/instance_value.py`                                                                                                                                                                                                                                                          | Rebranding    | Replace default `EMAIL_FROM` (`Team Plane <team@mailer.plane.so>`) with `d-flow <no-reply@localhost>`                                                                                                                                                                                                                                                 |
| 20  | `packages/constants/src/endpoints.ts`, `packages/constants/src/metadata.ts`                                                                                                                                                                                                                               | Rebranding    | Replace default Plane URLs, support email, and Web/Space site metadata constants with d-flow defaults                                                                                                                                                                                                                                                 |
| 21  | `apps/web/app/root.tsx`, `apps/web/components/core/page-title.tsx`, `apps/web/app/error/prod.tsx`, `apps/web/components/instance/maintenance-message.tsx`, `apps/web/app/(all)/workspace-invitations/page.tsx`, `apps/web/components/power-k/config/help-commands.ts`                                     | Rebranding    | Replace Plane titles, OG/Twitter metadata, error/maintenance support contacts, and Power-K help URLs with d-flow                                                                                                                                                                                                                                      |
| 22  | `apps/admin/app/root.tsx`, `apps/admin/Dockerfile.admin`, `apps/admin/app/(all)/(dashboard)/ai/form.tsx`                                                                                                                                                                                                  | Rebranding    | Replace Admin root title/OG metadata, Dockerfile default URL/email build args, and AI vendor contact link with d-flow                                                                                                                                                                                                                                 |
| 23  | `apps/space/app/root.tsx`, `apps/space/app/error.tsx`, `apps/space/Dockerfile.space`, `apps/space/README.md`                                                                                                                                                                                              | Rebranding    | Replace Space title/OG metadata, error support links, Dockerfile default URL/email build args, and README with d-flow Space                                                                                                                                                                                                                           |
| 24  | `package.json`, `apps/api/pyproject.toml`, `.gitignore`                                                                                                                                                                                                                                                   | Legal/meta    | Use exact SPDX `AGPL-3.0-only` license identifier, update API `pyproject.toml` identity, add `check:branding`/`test:branding`, ignore `.openidea`                                                                                                                                                                                                     |
| 25  | `apps/api/templates/emails/**` (12 templates)                                                                                                                                                                                                                                                             | Rebranding    | Replace Plane logos, `Plane Software, Inc.` footers, social links (`forum.plane.so`, X/LinkedIn, `makeplane`), and S3 assets with d-flow                                                                                                                                                                                                              |
| 26  | `apps/api/plane/bgtasks/*_task.py` (8 files), `apps/api/plane/db/management/commands/test_email.py`, `apps/api/plane/license/api/views/configuration.py`                                                                                                                                                  | Rebranding    | Update transactional and test email subjects from Plane to d-flow                                                                                                                                                                                                                                                                                     |
| 27  | `packages/i18n/src/locales/*/*.json` (22 locales, 375 files)                                                                                                                                                                                                                                              | Rebranding    | Rebrand user-facing Plane product strings and `plane.so`/`plane.town` placeholder values to d-flow / `example.org` while preserving all keys and ICU placeholders                                                                                                                                                                                     |
| 28  | `.github/workflows/feature-deployment.yml` (removed), `.github/workflows/build-branch.yml`, `.github/workflows/branding-check.yml`                                                                                                                                                                        | CI/CD legal   | Remove dead upstream Plane K8s preview workflow; refactor image build/release to GHCR (`d-flow-*`) with official Docker actions, least-privilege permissions, and AGPL-3.0-only OCI labels; add branding guard CI workflow and tighten `.github/workflows/` in `branding-allowlist.json`                                                              |
| 29  | `.github/workflows/copyright-check.yml`, `.github/workflows/pull-request-build-lint-api.yml`, `.github/workflows/pull-request-build-lint-web-apps.yml`, `.github/workflows/i18n-sync-check.yml`, `.github/workflows/check-version.yml`, `packages/editor/src/extensions/typography/{index,inputRules}.ts` | CI/CD harden  | Enforce least-privilege `permissions` across all workflows, fix `workflow_dispatch`/`ready_for_review` triggers, pin `addlicense@v1.1.1` with `xargs -0` and strict `SPDX-License-Identifier: AGPL-3.0-only` + dual copyright verification, restore missing upstream headers on 2 typography files, and add Docker-backed `pytest -m unit` API CI job |
| 30  | `.github/workflows/codeql.yml`, `.github/workflows/react-doctor.yml`, `apps/api/Dockerfile.api`                                                                                                                                                                                                           | CI/CD harden  | Add weekly schedule, concurrency, timeout, and `persist-credentials: false` to CodeQL; align `actions/checkout@v6` and add timeout to React Doctor; replace Plane changelog URL in `Dockerfile.api` with `akmmp241/d-flow` releases                                                                                                                   |
