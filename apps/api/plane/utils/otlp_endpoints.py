# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""
Shared OTLP endpoint helpers so metrics and traces use the same collector
when both are enabled. One URL (OTLP_ENDPOINT) is enough when an operator
explicitly configures a self-hosted OTLP collector.

d-flow does not ship a default vendor telemetry endpoint; telemetry export is
disabled unless OTLP_ENDPOINT is explicitly configured.
"""

import os
from urllib.parse import urlparse

# When no port in URL: https -> 443 (ingress), http -> 4317 (OTLP gRPC default)
OTLP_GRPC_DEFAULT_PORT = "4317"
HTTPS_DEFAULT_PORT = "443"

_DEFAULT_OTLP_ENDPOINT = ""


def grpc_endpoint_from_url(url: str) -> str:
    """
    Derive gRPC host:port from an explicit OTLP_ENDPOINT URL.
    - https://otel.example.com -> otel.example.com:443
    - http://otel.example.com -> otel.example.com:4317
    - otel.example.com:4317 -> otel.example.com:4317
    - otel.example.com -> otel.example.com:4317
    - Explicit port in URL is always preserved.
    """
    cleaned = (url or "").strip()
    if not cleaned:
        raise ValueError("OTLP_ENDPOINT is not configured")

    # urlparse needs a scheme to correctly populate hostname/netloc.
    # Scheme-less values like "host:port" are misread as scheme="host", path="port".
    if "://" not in cleaned:
        cleaned = "//" + cleaned
    parsed = urlparse(cleaned)
    host = parsed.hostname
    if not host:
        raise ValueError("OTLP_ENDPOINT must include a valid hostname")
    if parsed.port is not None:
        port = str(parsed.port)
    elif parsed.scheme == "https":
        port = HTTPS_DEFAULT_PORT
    else:
        port = OTLP_GRPC_DEFAULT_PORT
    return f"{host}:{port}"


def get_otlp_endpoint() -> str:
    """Return the configured OTLP_ENDPOINT URL, or an empty string if unset."""
    return (os.environ.get("OTLP_ENDPOINT") or _DEFAULT_OTLP_ENDPOINT).strip()


def get_otlp_grpc_endpoint() -> str:
    """
    Return the gRPC endpoint (host:port) for OTLP traces and metrics,
    or an empty string when OTLP_ENDPOINT is not configured.
    """
    base = get_otlp_endpoint()
    if not base:
        return ""
    return grpc_endpoint_from_url(base)


def get_otlp_http_metrics_url() -> str:
    """
    Return the HTTP URL for OTLP metrics (OTLP_ENDPOINT + /v1/metrics),
    or an empty string when OTLP_ENDPOINT is not configured.
    """
    base = get_otlp_endpoint()
    if not base:
        return ""
    return f"{base.rstrip('/')}/v1/metrics"
