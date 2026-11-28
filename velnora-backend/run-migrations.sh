#!/bin/bash
# Run Migrations for Velnora Backend (macOS/Linux)
# Ensure the Docker database container is running before executing this script.

set -e

container_id=$(docker compose ps -q db)

if [ -z "$container_id" ]; then
    echo "Error: PostgreSQL container (db) is not running. Please start Docker Compose first using 'docker compose up -d'."
    exit 1
fi

echo "Found database container ID: $container_id"

# Apply each migration file in order
for file in $(ls ./migrations/*.up.sql | sort); do
    echo "Applying migration: $(basename "$file")..."
    docker exec -i "$container_id" psql -U velnora -d velnora < "$file"
done

echo "All migrations applied successfully!"
