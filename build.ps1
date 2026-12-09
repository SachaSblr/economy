# Rebuild js\bundle.js from ES modules (config -> events -> economy -> state -> ui -> main).
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$jsDir = Join-Path $root 'js'
$bundlePath = Join-Path $jsDir 'bundle.js'
$utf8 = New-Object System.Text.UTF8Encoding($false)

$modules = @('config.js', 'events.js', 'economy.js', 'state.js', 'ui.js', 'main.js')
$parts = @()

foreach($m in $modules){
  $path = Join-Path $jsDir $m
  if(-not (Test-Path -LiteralPath $path)){ throw "Missing module: $path" }
  $body = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
  $lines = $body -split "`r?`n"
  $clean = foreach($ln in $lines){
    if($ln -match '^\s*import\s'){ continue }
    ($ln -replace '^\s*export\s+', '')
  }
  $parts += ("// ===== js/$m =====`n" + (($clean -join "`n").TrimEnd()))
}

$out = "`"use strict`";`n(() => {`n`n" + ($parts -join "`n`n") + "`n`n})();`n"
[System.IO.File]::WriteAllText($bundlePath, $out, $utf8)
Write-Output ("Bundle rebuilt: " + $bundlePath + " (" + $out.Length + " chars)")
