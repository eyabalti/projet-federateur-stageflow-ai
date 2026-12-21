$ErrorActionPreference = "Stop"

Set-Location (Split-Path -Parent $PSScriptRoot)

Get-Content ".env" | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $name, $value = $line.Split("=", 2)
        [Environment]::SetEnvironmentVariable(
            $name.Trim(),
            $value.Trim(),
            [EnvironmentVariableTarget]::Process
        )
    }
}

Set-Location ".\backend"
$env:BACKEND_PORT = "8082"
. .\mvnw.cmd spring-boot:run
