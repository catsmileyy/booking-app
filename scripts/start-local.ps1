param(
  [string]$ScanBaseUrl
)

$repositoryRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repositoryRoot

if ([string]::IsNullOrWhiteSpace($ScanBaseUrl)) {
  $route = Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' |
    Sort-Object RouteMetric, InterfaceMetric |
    Select-Object -First 1

  if (-not $route) {
    throw 'No active IPv4 default route was found. Connect to a network or pass -ScanBaseUrl.'
  }

  $address = Get-NetIPAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4 |
    Where-Object {
      $_.AddressState -eq 'Preferred' -and
      $_.IPAddress -notlike '127.*' -and
      $_.IPAddress -notlike '169.254.*'
    } |
    Select-Object -First 1

  if (-not $address) {
    throw 'The active network interface has no usable IPv4 address. Pass -ScanBaseUrl to set one manually.'
  }

  $frontendPort = 5173
  if (-not [string]::IsNullOrWhiteSpace($env:FRONTEND_PORT)) {
    $frontendPort = [int]$env:FRONTEND_PORT
  }
  else {
    $envFile = Join-Path $repositoryRoot '.env'
    if (Test-Path -LiteralPath $envFile) {
      $portSetting = Get-Content -LiteralPath $envFile |
        Where-Object { $_ -match '^\s*FRONTEND_PORT\s*=\s*\d+\s*$' } |
        Select-Object -Last 1

      if ($portSetting -match '=\s*(\d+)\s*$') {
        $frontendPort = [int]$Matches[1]
      }
    }
  }

  if ($frontendPort -lt 1 -or $frontendPort -gt 65535) {
    throw "FRONTEND_PORT must be between 1 and 65535; got $frontendPort."
  }

  $ScanBaseUrl = "http://$($address.IPAddress):$frontendPort"
}

$previousScanBaseUrl = $env:VITE_CHECKOUT_SCAN_BASE_URL
$env:VITE_CHECKOUT_SCAN_BASE_URL = $ScanBaseUrl.TrimEnd('/')

try {
  Write-Host "QR scan base URL: $env:VITE_CHECKOUT_SCAN_BASE_URL"
  & docker compose up --build -d

  if ($LASTEXITCODE -ne 0) {
    throw "docker compose up failed with exit code $LASTEXITCODE."
  }
}
finally {
  if ($null -eq $previousScanBaseUrl) {
    Remove-Item Env:VITE_CHECKOUT_SCAN_BASE_URL -ErrorAction SilentlyContinue
  }
  else {
    $env:VITE_CHECKOUT_SCAN_BASE_URL = $previousScanBaseUrl
  }
}
