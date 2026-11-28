# Hook PreToolUse (Write|Edit) : bloque les fichiers qu'on ne doit jamais modifier à la main.
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
try { $data = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }
$path = $data.tool_input.file_path
if (-not $path) { exit 0 }
$p = $path -replace '\\', '/'

if ($p -match '\.(jks|keystore)$') {
  [Console]::Error.WriteLine("Bloqué : $path est une clé de signature Android. Elle ne doit jamais être créée ni modifiée par Claude (elle vit dans les secrets GitHub).")
  exit 2
}
if ($p -match '(^|/)web/version\.json$') {
  [Console]::Error.WriteLine("Bloqué : web/version.json est réécrit par la CI (GitHub Actions) à chaque build. Ne pas le modifier à la main.")
  exit 2
}
exit 0
