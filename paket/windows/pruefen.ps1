# Der fertige Installer: installieren, starten, Fenster da, App läuft weiter, entfernen. Nur auf dem GitHub-Rechner.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Nur auf dem GitHub-Rechner.' }
$setup = (Get-ChildItem paket/windows/src-tauri/target/release/bundle/nsis -Filter '*-setup.exe' | Select-Object -First 1).FullName
$ordner = Join-Path $env:LOCALAPPDATA 'Notizblock'; $exe = Join-Path $ordner 'notizblock.exe'
function Lauf($pfad) { $p = Start-Process -FilePath $pfad -ArgumentList '/S' -PassThru; if (!$p.WaitForExit(180000)) { $p | Stop-Process -Force; throw 'Installer hängt.' }; if ($p.ExitCode -ne 0) { throw 'Installer fehlgeschlagen.' } }
Lauf $setup
$app = Start-Process -FilePath $exe -PassThru
try {
  for ($i = 0; $i -lt 60; $i++) { Start-Sleep -Milliseconds 500; $app.Refresh(); if ($app.HasExited) { throw 'Die App beendete sich beim Start.' }; if ($app.MainWindowHandle -ne 0) { break } }
  if ($app.MainWindowHandle -eq 0) { throw 'Kein Fenster.' }
  if ($app.MainWindowTitle -ne 'Notizblock') { throw "Falscher Titel: $($app.MainWindowTitle)" }
  Start-Sleep -Seconds 8; $app.Refresh(); if ($app.HasExited) { throw 'Die App lief nicht weiter.' }
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $bild = New-Object System.Drawing.Bitmap $b.Width, $b.Height; [System.Drawing.Graphics]::FromImage($bild).CopyFromScreen(0, 0, 0, 0, $bild.Size); New-Item -ItemType Directory -Force ausgabe | Out-Null; $bild.Save((Join-Path (Get-Location) 'ausgabe/fenster.png'))
  # Hat die Seite ihren Speicher angelegt? Dann ist sie wirklich gelaufen, nicht nur das Fenster.
  $ort = Join-Path $env:LOCALAPPDATA 'de.familyprojekt.notizblock'; for ($i = 0; $i -lt 20; $i++) { $db = Get-ChildItem $ort -Recurse -Force -Directory -Filter '*tauri.localhost*.indexeddb.leveldb' -ErrorAction SilentlyContinue; if ($db) { break }; Start-Sleep -Seconds 1 }
  if (!$db) { Get-ChildItem $env:LOCALAPPDATA -Force | Select-Object Name | Out-Host; Get-ChildItem $ort -Recurse -Force -Directory -Depth 4 -ErrorAction SilentlyContinue | Select-Object FullName | Out-Host; throw 'Die Seite hat keinen Speicher angelegt.' }
  # Das Update: dasselbe Setup noch einmal so, wie die App es startet (main.rs). Es muss von selbst durchlaufen und die App wieder öffnen; ihr Speicher bleibt.
  Get-Process notizblock -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep -Seconds 2; $u = Start-Process -FilePath $setup -ArgumentList '/P', '/R', '/UPDATE' -PassThru
  if (!$u.WaitForExit(180000)) { $u | Stop-Process -Force; throw 'Das Update blieb hängen.' }; if ($u.ExitCode -ne 0) { throw 'Das Update schlug fehl.' }
  for ($i = 0; $i -lt 40; $i++) { $neu = Get-Process notizblock -ErrorAction SilentlyContinue; if ($neu) { break }; Start-Sleep -Milliseconds 500 }; if (!$neu) { throw 'Nach dem Update kam die App nicht wieder.' }
  if (!(Test-Path $db.FullName)) { throw 'Das Update nahm den Speicher mit.' }; Start-Sleep -Seconds 3
} finally { Get-Process notizblock -ErrorAction SilentlyContinue | Stop-Process -Force }
Start-Sleep -Seconds 2; Lauf (Join-Path $ordner 'uninstall.exe')
Write-Output 'Installieren, starten, darüber erneuern, entfernen: in Ordnung'
