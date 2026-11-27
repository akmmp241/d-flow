## Copyright check

The entire repository is licensed under **AGPL-3.0-only** (see [`LICENSE.txt`](./LICENSE.txt)).
Every tracked Python, TypeScript, and TSX file must start with a valid copyright and
SPDX license header. The `copyright-check.yml` workflow enforces this on every pull
request to `preview` using [addlicense](https://github.com/google/addlicense)
(`go install github.com/google/addlicense@latest`).

### Dual copyright header policy (fork compliance)

As documented in [`FORK.md`](./FORK.md#licensing--copyright-headers):

1. **Upstream files (including upstream files modified by d-flow):** preserve the
   original upstream header from [`COPYRIGHT.txt`](./COPYRIGHT.txt):

   ```text
   Copyright (c) 2023-present Plane Software, Inc. and contributors
   SPDX-License-Identifier: AGPL-3.0-only
   See the LICENSE file for details.
   ```

   AGPL-3.0 requires retaining upstream copyright and license notices. Never strip or
   replace them on upstream files.

2. **New fork-authored files (created specifically for d-flow):** use the Doscom
   copyright header:

   ```text
   Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
   SPDX-License-Identifier: AGPL-3.0-only
   See the LICENSE.txt file for details.
   ```

### Running the check locally

Run the same checks as CI from the repository root:

```bash
# Python (migrations are skipped)
addlicense -check -f COPYRIGHT.txt -ignore "**/migrations/**" $(git ls-files '*.py')

# TypeScript (config and declaration files are skipped)
addlicense -check -f COPYRIGHT.txt -ignore "**/*.config.ts" -ignore "**/*.d.ts" $(git ls-files '*.ts' '*.tsx')
```

### Applying headers to new fork-authored files

For new files authored specifically for d-flow, add the Doscom header with `addlicense`
using `-c` and `-l` (or insert the header block above directly):

```bash
addlicense -v \
  -c "Doscom (Dinus Open Source Community) and contributors" \
  -y "2026-present" \
  -s=only \
  -l agpl-3.0 \
  <path-to-new-fork-file>
```

### Applying headers to upstream files

Only use `-f COPYRIGHT.txt` when restoring missing upstream headers on upstream-derived
files:

```bash
# Python files
addlicense -v -f COPYRIGHT.txt -ignore "**/migrations/**" $(git ls-files '*.py')

# TypeScript / TSX files in a specific app or package
addlicense -v -f COPYRIGHT.txt \
  -ignore "**/*.config.ts" \
  -ignore "**/*.d.ts" \
  $(git ls-files 'packages/*.ts' 'packages/*.tsx')
```

Note: run the TypeScript command on one folder at a time (for example
`'apps/web/*.ts' 'apps/web/*.tsx'`); running it across the whole monorepo at once can
exhaust OS process limits.

### Other options

- **`-check`**: runs in check-only mode and fails if any file is missing a copyright/license header.
- **`-f COPYRIGHT.txt`**: uses the contents of `COPYRIGHT.txt` as the header template.
- **`-ignore <glob>`**: skips matching files.
- **`$(git ls-files '*.py')`**: restricts the run to files tracked in git.
