# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Test Settings"""

import os

# Guarantee automated tests never export telemetry or crash reports externally,
# even when local developer `.env` files define these variables.
os.environ["OTLP_ENDPOINT"] = ""
os.environ["SENTRY_DSN"] = ""

from .common import *  # noqa

DEBUG = True

# Send it in a dummy outbox
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

INSTALLED_APPS.append(  # noqa
    "plane.tests"
)
