# Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE.txt file for details.

import os
import unittest
from unittest import mock

import pytest

from plane.utils.otlp_endpoints import (
    get_otlp_endpoint,
    get_otlp_grpc_endpoint,
    get_otlp_http_metrics_url,
    grpc_endpoint_from_url,
)


@pytest.mark.unit
class OtlpEndpointsPrivacyDefaultTests(unittest.TestCase):
    def test_unset_otlp_endpoint_returns_empty_and_never_defaults_to_plane(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("OTLP_ENDPOINT", None)
            self.assertEqual(get_otlp_endpoint(), "")
            self.assertEqual(get_otlp_grpc_endpoint(), "")
            self.assertEqual(get_otlp_http_metrics_url(), "")

    def test_blank_otlp_endpoint_returns_empty(self):
        with mock.patch.dict(os.environ, {"OTLP_ENDPOINT": "   "}, clear=False):
            self.assertEqual(get_otlp_endpoint(), "")
            self.assertEqual(get_otlp_grpc_endpoint(), "")
            self.assertEqual(get_otlp_http_metrics_url(), "")

    def test_explicit_otlp_endpoint_is_respected(self):
        with mock.patch.dict(os.environ, {"OTLP_ENDPOINT": "https://otel.doscom.org/"}, clear=False):
            self.assertEqual(get_otlp_endpoint(), "https://otel.doscom.org/")
            self.assertEqual(get_otlp_grpc_endpoint(), "otel.doscom.org:443")
            self.assertEqual(get_otlp_http_metrics_url(), "https://otel.doscom.org/v1/metrics")

    def test_grpc_endpoint_from_url_preserves_explicit_port_and_rejects_empty(self):
        self.assertEqual(grpc_endpoint_from_url("otel.internal:4317"), "otel.internal:4317")
        self.assertEqual(grpc_endpoint_from_url("http://otel.internal"), "otel.internal:4317")
        with self.assertRaises(ValueError):
            grpc_endpoint_from_url("")
        with self.assertRaises(ValueError):
            grpc_endpoint_from_url("   ")
