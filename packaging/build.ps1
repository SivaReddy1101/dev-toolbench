<#
  Builds the Dev Toolbench Store/MSIX package.
#>
param(
  [string]$Name = 'DevToolbench.LocalTest',
  [string]$Publisher = 'CN=Dev Toolbench Local Test',
  [string]$PublisherDisplayName = 'Dev Toolbench (local test)',
  [string]$Version = '1.0.0.0',
  [switch]$Register,
  [switch]$Pack
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$build = Join-Path $PSScriptRoot 'build'
$venv = Join-Path $PSScriptRoot '.venv-build'
$py = Join-Path $venv 'Scripts\python.exe'
Set-Location $root

if ($Version -notmatch '^\d+\.\d+\.\d+\.0$') { throw 'Version must look like 1.2.3.0.' }

Write-Host '[1/6] Build environment'
if (-not (Test-Path $py)) { python -m venv $venv }
& $py -m pip install --quiet --upgrade pip
& $py -m pip install --quiet -r backend\requirements.txt -r packaging\requirements-build.txt

Write-Host '[2/6] Frontend'
if (-not (Test-Path frontend\node_modules)) { npm --prefix frontend install }
& $py -X utf8 packaging\collect_licences.py
npm --prefix frontend run build
if ($LASTEXITCODE) { throw 'Frontend build failed.' }

Write-Host '[3/6] Icons and tiles'
if (Test-Path "$build\layout") { Remove-Item -Recurse -Force "$build\layout" }
& $py packaging\make_assets.py

Write-Host '[4/6] DevToolbench.exe'
& $py -m PyInstaller packaging\dev-toolbench.spec --noconfirm --distpath "$build\dist" --workpath "$build\work"
if ($LASTEXITCODE) { throw 'PyInstaller failed.' }

Write-Host '[5/6] Package folder'
Copy-Item -Recurse "$build\dist\DevToolbench" "$build\layout\DevToolbench"
$manifest = Get-Content -Raw packaging\AppxManifest.xml
$manifest = $manifest.Replace('__NAME__', $Name).Replace('__PUBLISHER__', [Security.SecurityElement]::Escape($Publisher))
$manifest = $manifest.Replace('__PUBLISHER_DISPLAY_NAME__', [Security.SecurityElement]::Escape($PublisherDisplayName)).Replace('__VERSION__', $Version)
Set-Content -Encoding utf8 "$build\layout\AppxManifest.xml" $manifest

if ($Register) {
  Write-Host '[6/6] Registering local package'
  Get-AppxPackage -Name $Name | Remove-AppxPackage
  Add-AppxPackage -Register "$build\layout\AppxManifest.xml"
}
if ($Pack) {
  Write-Host '[6/6] MSIX'
  $makeappx = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\*\x64\makeappx.exe' -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if (-not $makeappx) { throw 'makeappx.exe not found: install the Windows SDK.' }
  $out = Join-Path $build "DevToolbench_$($Version)_x64.msix"
  & $makeappx.FullName pack /o /d "$build\layout" /p $out
}
