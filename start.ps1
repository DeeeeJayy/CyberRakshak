#!/usr/bin/env pwsh

[CmdletBinding()]
param(
    [switch]$NoBuild
)

$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$envFile = Join-Path $projectRoot '.env.local'

if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) {
    Write-Error "Missing .env.local. Create it from .env.example, set POSTGRES_PASSWORD and the required app secrets, then run this script again."
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error 'Docker CLI was not found. Install Docker Desktop and make sure it is on PATH.'
}

Push-Location $projectRoot
try {
    try {
        $dockerCheckOutput = & docker info --format '{{.ServerVersion}}' 2>&1
        $dockerCheckExitCode = $LASTEXITCODE
    }
    catch {
        $dockerCheckExitCode = 1
    }

    if ($dockerCheckExitCode -ne 0) {
        throw 'Docker Desktop is not ready or its Linux engine is stopped. Open Docker Desktop, wait until it says it is running, then run .\start.ps1 again.'
    }

    $upArgs = @('compose', '--env-file', $envFile, '-f', 'docker-compose.yml', '-f', 'docker-compose.local.yml', 'up', '-d')
    if (-not $NoBuild) {
        $upArgs += '--build'
    }

    Write-Host 'Starting PostgreSQL, applying Prisma migrations, and starting CyberRakshak...'
    try {
        & docker @upArgs
        $composeExitCode = $LASTEXITCODE
    }
    catch {
        Write-Host $_.Exception.Message -ForegroundColor Red
        $composeExitCode = 1
    }
    if ($composeExitCode -ne 0) {
        throw 'Docker Compose failed to start the stack. Check the Compose output above, then run: docker compose --env-file .env.local logs postgres migrate app'
    }

    Write-Host ''
    Write-Host 'Current service status:'
    & docker compose --env-file $envFile -f docker-compose.yml -f docker-compose.local.yml ps
    if ($LASTEXITCODE -ne 0) {
        throw 'The services were started, but their status could not be read.'
    }

    Write-Host ''
    Write-Host 'Open http://localhost:3000 when the app is ready.'
    Write-Host 'To follow startup logs: docker compose --env-file .env.local -f docker-compose.yml -f docker-compose.local.yml logs -f postgres migrate app'
}
finally {
    Pop-Location
}
