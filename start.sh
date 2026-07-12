#!/bin/sh
echo "Applying database migrations..."
# Sort and run all .up.sql files
for f in $(ls /app/velnora-backend/migrations/*.up.sql | sort); do
    echo "Running migration $f..."
    psql $DATABASE_URL -f "$f"
done

echo "Starting server..."
exec /api
