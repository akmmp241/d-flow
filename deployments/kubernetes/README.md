# Kubernetes Deployment: DFlow

DFlow publishes 4 consolidated multi-architecture container images to GitHub Container Registry (GHCR) under `ghcr.io/akmmp241`:

- `ghcr.io/akmmp241/d-flow-web:latest` — Caddy gateway serving both `web` (`/`) and `admin` (`/god-mode`) static SPAs and reverse-proxying internal services
- `ghcr.io/akmmp241/d-flow-api:latest` — Django ASGI backend, Celery worker/beat, and migrations
- `ghcr.io/akmmp241/d-flow-space:latest` — Public Spaces SSR server (`/spaces`)
- `ghcr.io/akmmp241/d-flow-live:latest` — Realtime collaborative server (`/live`)

An optional single-container image (`ghcr.io/akmmp241/d-flow-aio:latest`) is also published on releases.

> **Note:** DFlow is an independent fork maintained by Doscom and does not use Plane's hosted Helm repository. For multi-replica `api` deployments in Kubernetes, set `RUN_MIGRATIONS=0` on the `api` Deployment and run `python manage.py migrate --noinput` as a dedicated pre-upgrade Job, and run `celery beat` as a single-replica Deployment (`CELERY_EMBED_BEAT=0` on `worker`).

See [deployments/compose/docker-compose.yml](../compose/docker-compose.yml) and [docs/deployment-design.md](../../docs/deployment-design.md) for the simplified environment variable contract (`APP_URL`, `DATABASE_URL`, `REDIS_URL`, `SECRET_KEY`, `LIVE_SERVER_SECRET_KEY`, `STORAGE_MODE`, and `AWS_*`).
