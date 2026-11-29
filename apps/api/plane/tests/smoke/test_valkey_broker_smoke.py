# Copyright (c) 2026-present Doscom (Dinus Open Source Community) and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE.txt file for details.

"""Smoke tests verifying the Valkey Celery broker and cache DB isolation."""

import uuid

import pytest
import redis
from django.conf import settings
from django.core.cache import cache
from django.core.management import call_command
from django.test import override_settings

from plane.celery import app as celery_app
from plane.settings.common import _derive_celery_broker_url, _parse_redis_db


@pytest.mark.smoke
class TestValkeyBrokerSmoke:
    def test_celery_broker_is_isolated_from_cache_db_and_accepts_messages(self):
        cache_db = _parse_redis_db(settings.REDIS_URL)
        broker_db = _parse_redis_db(settings.CELERY_BROKER_URL)
        assert settings.CELERY_BROKER_URL.startswith(("redis://", "rediss://"))
        assert broker_db != cache_db

        queue_name = f"dflow-smoke-{uuid.uuid4().hex}"
        payload = {"probe": uuid.uuid4().hex}

        with celery_app.connection_for_write() as conn:
            conn.ensure_connection(max_retries=2)
            with conn.SimpleQueue(queue_name) as queue:
                try:
                    queue.put(payload)
                    msg = queue.get(block=True, timeout=5)
                    assert msg.payload == payload
                    msg.ack()
                finally:
                    queue.clear()

    def test_clear_cache_flushes_cache_db_without_affecting_broker_db(self):
        # Use dedicated Valkey DBs (14 and 15) so parallel xdist tests using DB 0 are unaffected.
        test_cache_url = _derive_celery_broker_url(settings.REDIS_URL, broker_db=14)
        test_broker_url = _derive_celery_broker_url(settings.REDIS_URL, broker_db=15)

        broker_client = redis.Redis.from_url(test_broker_url)
        broker_sentinel_key = f"dflow:smoke:broker:{uuid.uuid4().hex}"
        cache_sentinel_key = f"dflow:smoke:cache:{uuid.uuid4().hex}"

        isolated_caches = {
            "default": {
                "BACKEND": "django_redis.cache.RedisCache",
                "LOCATION": test_cache_url,
                "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
            }
        }

        try:
            broker_client.set(broker_sentinel_key, "queued-task", ex=60)
            with override_settings(CACHES=isolated_caches):
                cache.set(cache_sentinel_key, "cached-value", timeout=60)
                assert cache.get(cache_sentinel_key) == "cached-value"

                call_command("clear_cache")

                assert cache.get(cache_sentinel_key) is None
                assert broker_client.get(broker_sentinel_key) == b"queued-task"
        finally:
            broker_client.delete(broker_sentinel_key)
            broker_client.close()
