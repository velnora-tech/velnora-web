# Run Migrations for Velnora Backend (Windows PowerShell)
# Ensure the Docker database container is running before executing this script.

$containerId = docker compose ps -q db

if (-not $containerId) {
    Write-Error "PostgreSQL container (db) is not running. Please start Docker Compose first using 'docker compose up -d'."
    exit 1
}

Write-Host "Found database container ID: $containerId" -ForegroundColor Cyan

# Get all .up.sql migration files in order
$migrationFiles = Get-ChildItem -Path "./migrations/*.up.sql" | Sort-Object Name

foreach ($file in $migrationFiles) {
    Write-Host "Applying migration: $($file.Name)..." -ForegroundColor Yellow
    # Pipe the file content into psql running inside the container
    Get-Content $file.FullName | docker exec -i $containerId psql -U velnora -d velnora -f -
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to apply migration: $($file.Name)"
        exit 1
    }
}

Write-Host "All migrations applied successfully!" -ForegroundColor Green
