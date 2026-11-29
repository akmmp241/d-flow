# Kubernetes Deployment: DFlow

DFlow publishes multi-architecture container images to GitHub Container Registry (GHCR) under `ghcr.io/akmmp241`:

- `ghcr.io/akmmp241/d-flow-web:latest`
- `ghcr.io/akmmp241/d-flow-admin:latest`
- `ghcr.io/akmmp241/d-flow-space:latest`
- `ghcr.io/akmmp241/d-flow-live:latest`
- `ghcr.io/akmmp241/d-flow-api:latest`
- `ghcr.io/akmmp241/d-flow-proxy:latest`

> **Note:** DFlow is an independent fork maintained by Doscom and does not use Plane's hosted Helm repository. To deploy on Kubernetes, configure your manifests or Helm values to pull the `ghcr.io/akmmp241/d-flow-*` images above along with PostgreSQL, Valkey/Redis (used for caching, real-time sync, and the Celery broker on DB 1), and S3-compatible object storage.

See the [DFlow repository](https://github.com/akmmp241/d-flow) and root [`docker-compose.yml`](../../../docker-compose.yml) for required environment variables and service wiring.
