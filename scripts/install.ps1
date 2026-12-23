# Installs the standalone Priozar executable on Windows, without npm.
#   irm https://github.com/cojacklabs/priozar/releases/latest/download/install.ps1 | iex
# $env:PRIOZAR_VERSION = '0.4.0' picks a version. $env:PRIOZAR_INSTALL_DIR picks
# the folder. The download is checked against SHA256SUMS first.

# A script block, so that a failure does not close the caller's shell.
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'

  $releases = 'https://github.com/cojacklabs/priozar/releases'
  $base = if ($env:PRIOZAR_DOWNLOAD_BASE) { $env:PRIOZAR_DOWNLOAD_BASE }
    elseif ($env:PRIOZAR_VERSION) { "$releases/download/v$($env:PRIOZAR_VERSION.TrimStart('v'))" }
    else { "$releases/latest/download" }
  # Windows on ARM runs the x64 executable through emulation.
  $name = 'priozar-windows-x64.exe'
  $dir = if ($env:PRIOZAR_INSTALL_DIR) { $env:PRIOZAR_INSTALL_DIR }
    else { Join-Path $env:LOCALAPPDATA 'Programs\priozar' }

  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $tmp = Join-Path $dir ".priozar-install-$([guid]::NewGuid())"
  New-Item -ItemType Directory -Path $tmp | Out-Null
  try {
    $sums = Join-Path $tmp 'SHA256SUMS'
    try { Invoke-WebRequest -UseBasicParsing -Uri "$base/SHA256SUMS" -OutFile $sums }
    catch { throw "Priozar install: no downloads found at $base. Downloads start with 0.4.0" }
    $want = Get-Content $sums | ForEach-Object {
      $hash, $file = $_ -split '\s+', 2
      if ($file -eq $name) { $hash }
    }
    if (-not $want) { throw "Priozar install: SHA256SUMS does not list $name" }

    $download = Join-Path $tmp 'priozar.exe'
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$name" -OutFile $download
    $got = (Get-FileHash -Algorithm SHA256 $download).Hash
    if ($got -ne $want) { throw "Priozar install: checksum mismatch for $name. Nothing was installed" }

    $target = Join-Path $dir 'priozar.exe'
    try { Move-Item -Force $download $target }
    catch { throw "Priozar install: could not replace $target. Close running Priozar processes and retry" }
    Write-Host "Installed $target"
    & $target version
    if (($env:Path -split ';') -notcontains $dir) {
      Write-Host "Add $dir to your PATH to run it as 'priozar'."
    }
  }
  finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  }
}
