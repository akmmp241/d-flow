#!/bin/bash
set -e

python manage.py wait_for_db
# Wait for migrations
python manage.py wait_for_migrations
# Run the processes
if [ "${CELERY_EMBED_BEAT:-0}" = "1" ]; then
    exec celery -A plane worker -B -l info
else
    exec celery -A plane worker -l info
fi