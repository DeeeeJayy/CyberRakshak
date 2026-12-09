[CmdletBinding()]
param([switch]$RemoveData)

$composeArgs = @(
    'compose', '--env-file', (Join-Path $PSScriptRoot '.env.local'),
    '-f', (Join-Path $PSScriptRoot 'docker-compose.yml'),
    '-f', (Join-Path $PSScriptRoot 'docker-compose.local.yml'),
    'down'
)
if ($RemoveData) { $composeArgs += '-v' }

& docker @composeArgs
exit $LASTEXITCODE
