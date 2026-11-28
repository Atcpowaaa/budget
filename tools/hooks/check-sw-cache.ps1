# Hook PostToolUse (Write|Edit) : tout fichier ajouté dans web/ doit figurer dans la liste FILES de web/sw.js,
# sinon il ne sera pas disponible hors ligne sur iPhone.
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
try { $data = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }
$path = $data.tool_input.file_path
if (-not $path) { exit 0 }
$p = $path -replace '\\', '/'

if ($p -notmatch '(^|/)web/(.+)$') { exit 0 }
$rel = $Matches[2]
if ($rel -in @('sw.js', 'version.json')) { exit 0 }
if ($rel -notmatch '\.(html|css|js|json|svg|png|jpg|webp|webmanifest|woff2?)$') { exit 0 }

$root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { (Resolve-Path "$PSScriptRoot\..\..").Path }
$sw = Join-Path $root 'web/sw.js'
if (-not (Test-Path $sw)) { exit 0 }

if ((Get-Content $sw -Raw) -notmatch [regex]::Escape("`"$rel`"")) {
  [Console]::Error.WriteLine("Attention : web/$rel n'est pas dans la liste FILES de web/sw.js. Ajoute `"$rel`" à FILES pour qu'il marche hors ligne sur iPhone.")
  exit 2
}
exit 0
