# Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE.txt file for details.

"""Unit tests for Valkey/Redis Celery broker settings."""

import importlib
import logging
import ssl

import pytest

from plane.settings import common

CA_BUNDLE = "/etc/plane/redis-ca.pem"

_BROKER_ENV_VARS = (
    "REDIS_URL",
    "REDIS_SSL_CERT_REQS",
    "REDIS_SSL_CA_CERTS",
    "CELERY_BROKER_URL",
    "CELERY_BROKER_REDIS_DB",
    "CELERY_VISIBILITY_TIMEOUT",
)


@pytest.fixture
def broker_env(monkeypatch):
    """Clear broker-related env vars before each test."""
    for name in _BROKER_ENV_VARS:
        monkeypatch.delenv(name, raising=False)
    return monkeypatch


@pytest.fixture
def reload_common(broker_env):
    """Reload ``plane.settings.common`` with the supplied env overrides, then restore."""

    def _reload(env):
        for name in _BROKER_ENV_VARS:
            broker_env.delenv(name, raising=False)
        for name, value in env.items():
            if value is not None:
                broker_env.setenv(name, value)
        return importlib.reload(common)

    yield _reload
    broker_env.undo()
    importlib.reload(common)


@pytest.mark.unit
class TestParseRedisDb:
    @pytest.mark.parametrize(
        ("url", "expected"),
        [
            (None, 0),
            ("", 0),
            ("redis://plane-redis:6379", 0),
            ("redis://plane-redis:6379/", 0),
            ("redis://plane-redis:6379/0", 0),
            ("redis://plane-redis:6379/4", 4),
            ("redis://plane-redis:6379/4?db=5", 5),
            ("rediss://user:pass@cache.example:6380/2?socket_timeout=2", 2),
            ("redis://plane-redis:6379/invalid", 0),
        ],
    )
    def test_extracts_logical_db_matching_redis_py(self, url, expected):
        assert common._parse_redis_db(url) == expected


@pytest.mark.unit
class TestDeriveCeleryBrokerUrl:
    def test_preserves_credentials_host_port_and_non_db_query_params(self):
        url = "rediss://plane%2Buser:p%40ss%2Fword%3F%23@cache.example:6380/4?db=5&socket_timeout=2"
        derived = common._derive_celery_broker_url(url, broker_db=1)
        assert derived == "rediss://plane%2Buser:p%40ss%2Fword%3F%23@cache.example:6380/1?socket_timeout=2"

    @pytest.mark.parametrize(
        ("redis_url", "expected"),
        [
            (None, "redis://localhost:6379/1"),
            ("", "redis://localhost:6379/1"),
            ("redis://plane-redis:6379", "redis://plane-redis:6379/1"),
            ("redis://plane-redis:6379/", "redis://plane-redis:6379/1"),
            ("redis://plane-redis:6379/0", "redis://plane-redis:6379/1"),
            ("redis://:secret@plane-redis:6379/0", "redis://:secret@plane-redis:6379/1"),
        ],
    )
    def test_derives_broker_db_from_redis_url(self, redis_url, expected):
        assert common._derive_celery_broker_url(redis_url, broker_db=1) == expected


@pytest.mark.unit
class TestResolveCeleryBrokerUrl:
    def test_defaults_to_db_1_when_cache_uses_db_0(self):
        resolved = common._resolve_celery_broker_url("redis://plane-redis:6379/")
        assert resolved == "redis://plane-redis:6379/1"

    def test_auto_avoids_collision_when_redis_url_selects_db_1(self):
        assert common._resolve_celery_broker_url("redis://plane-redis:6379/1") == "redis://plane-redis:6379/2"
        assert common._resolve_celery_broker_url("redis://plane-redis:6379/0?db=1") == "redis://plane-redis:6379/2"

    def test_explicit_broker_db_override(self):
        resolved = common._resolve_celery_broker_url("redis://plane-redis:6379/0", explicit_broker_db="3")
        assert resolved == "redis://plane-redis:6379/3"

    def test_invalid_broker_db_falls_back_to_db_1_with_warning(self, caplog):
        with caplog.at_level(logging.WARNING, logger="plane"):
            resolved = common._resolve_celery_broker_url("redis://plane-redis:6379/0", explicit_broker_db="abc")
        assert resolved == "redis://plane-redis:6379/1"
        assert "CELERY_BROKER_REDIS_DB" in caplog.text

    def test_explicit_broker_url_wins_over_redis_url_and_broker_db(self):
        resolved = common._resolve_celery_broker_url(
            "redis://cache.internal:6379/0",
            explicit_broker_url="redis://broker.internal:6379/4",
            explicit_broker_db="2",
        )
        assert resolved == "redis://broker.internal:6379/4"

    def test_logs_warning_when_explicit_config_shares_cache_db(self, caplog):
        with caplog.at_level(logging.WARNING, logger="plane"):
            resolved = common._resolve_celery_broker_url(
                "redis://plane-redis:6379/0",
                explicit_broker_url="redis://plane-redis:6379/0",
            )
        assert resolved == "redis://plane-redis:6379/0"
        assert "clear_cache" in caplog.text


@pytest.mark.unit
class TestCeleryBrokerSslKwargs:
    @pytest.mark.parametrize(
        "url",
        [
            None,
            "",
            "redis://plane-redis:6379/1",
            "redis://rediss:password@plane-redis:6379/1",
        ],
    )
    def test_non_tls_urls_return_none(self, broker_env, url):
        assert common._celery_broker_ssl_kwargs(url) is None

    @pytest.mark.parametrize(
        ("env", "url", "expected"),
        [
            (
                {},
                "rediss://cache.example:6380/1",
                {"ssl_cert_reqs": ssl.CERT_REQUIRED, "ssl_check_hostname": True},
            ),
            (
                {"REDIS_SSL_CERT_REQS": "optional"},
                "rediss://cache.example:6380/1",
                {"ssl_cert_reqs": ssl.CERT_OPTIONAL, "ssl_check_hostname": True},
            ),
            (
                {"REDIS_SSL_CERT_REQS": "none"},
                "rediss://cache.example:6380/1",
                {"ssl_cert_reqs": ssl.CERT_NONE, "ssl_check_hostname": False},
            ),
            (
                {"REDIS_SSL_CA_CERTS": CA_BUNDLE},
                "rediss://cache.example:6380/1",
                {"ssl_cert_reqs": ssl.CERT_REQUIRED, "ssl_check_hostname": True, "ssl_ca_certs": CA_BUNDLE},
            ),
            (
                {"REDIS_SSL_CERT_REQS": "required"},
                "rediss://cache.example:6380/1?ssl_cert_reqs=CERT_NONE",
                {"ssl_cert_reqs": ssl.CERT_NONE, "ssl_check_hostname": False},
            ),
        ],
    )
    def test_maps_tls_settings_to_ssl_constants(self, broker_env, env, url, expected):
        for name, value in env.items():
            broker_env.setenv(name, value)
        assert common._celery_broker_ssl_kwargs(url) == expected


@pytest.mark.unit
class TestCelerySettingsModuleReload:
    def test_common_settings_removes_rabbitmq_and_configures_valkey_broker(self, reload_common):
        mod = reload_common({"REDIS_URL": "redis://plane-redis:6379/"})

        assert not hasattr(mod, "RABBITMQ_HOST")
        assert not hasattr(mod, "AMQP_URL")
        assert mod.CELERY_BROKER_URL == "redis://plane-redis:6379/1"
        assert mod.CELERY_BROKER_USE_SSL is None
        assert mod.CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP is True
        assert mod.CELERY_BROKER_TRANSPORT_OPTIONS == {
            "visibility_timeout": 3600,
            "health_check_interval": 30,
            "socket_keepalive": True,
        }

    def test_common_settings_applies_tls_and_custom_visibility_timeout(self, reload_common):
        mod = reload_common(
            {
                "REDIS_URL": "rediss://cache.example:6380/0",
                "REDIS_SSL_CA_CERTS": CA_BUNDLE,
                "CELERY_VISIBILITY_TIMEOUT": "7200",
            }
        )

        assert mod.CELERY_BROKER_URL == "rediss://cache.example:6380/1"
        assert mod.CELERY_BROKER_USE_SSL == {
            "ssl_cert_reqs": ssl.CERT_REQUIRED,
            "ssl_check_hostname": True,
            "ssl_ca_certs": CA_BUNDLE,
        }
        assert mod.CELERY_BROKER_TRANSPORT_OPTIONS["visibility_timeout"] == 7200

    @pytest.mark.parametrize("bad_value", ["0", "-10", "invalid"])
    def test_invalid_visibility_timeout_falls_back_to_default(self, reload_common, bad_value):
        mod = reload_common({"REDIS_URL": "redis://plane-redis:6379/", "CELERY_VISIBILITY_TIMEOUT": bad_value})
        assert mod.CELERY_BROKER_TRANSPORT_OPTIONS["visibility_timeout"] == 3600
