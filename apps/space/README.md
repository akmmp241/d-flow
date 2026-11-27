# d-flow Space

Public project views for **d-flow**, a simplicity-first, self-hosted project management
platform by **Doscom (Dinus Open Source Community)**.

d-flow Space serves the optional public view of a d-flow instance at `/spaces`: work
items of projects published to the web (`/issues/:anchor`). It is a
[React Router](https://reactrouter.com/) app that talks to the d-flow API.

## Development

From the repo root, after running `./setup.sh` (which copies `apps/space/.env.example`
to `apps/space/.env`) and starting the API (see [CONTRIBUTING.md](../../CONTRIBUTING.md)):

```bash
pnpm dev                                # all apps; space runs on http://localhost:3002
pnpm turbo run dev --filter=space       # only space and its workspace dependencies
```

Other scripts: `pnpm --filter=space build`, `pnpm --filter=space start` (serves the
build on port 3002).

## Configuration

`apps/space/.env` sets the URLs of the other services (`VITE_API_BASE_URL`,
`VITE_WEB_BASE_URL`, `VITE_ADMIN_BASE_URL`, `VITE_LIVE_BASE_URL`) and the base paths.
`VITE_SPACE_BASE_PATH` (default `/spaces`) is used as the router basename.
