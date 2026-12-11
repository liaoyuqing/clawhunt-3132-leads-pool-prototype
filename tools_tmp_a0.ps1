$ErrorActionPreference="Continue"
$tmp="$env:TEMP\a0-3132"
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $tmp | Out-Null
$url="https://codeload.github.com/liaoyuqing/clawhunt-3132-leads-pool-prototype/tar.gz/refs/heads/main"
$out=Join-Path $tmp "main.tar.gz"
try {
  $ProgressPreference="SilentlyContinue"
  $wc=New-Object System.Net.WebClient
  $wc.Headers.Add("User-Agent","curl/8.0")
  $wc.DownloadFile($url,$out)
} catch { "DOWNLOAD_FAIL: $($_.Exception.Message)"; exit 1 }
$b=(Get-Item $out).Length
$h=(Get-FileHash $out -Algorithm SHA256).Hash.ToLower()
"BYTES=$b"
"SHA256=$h"
& "C:\Program Files\Git\usr\bin\tar.exe" -xzf $out -C $tmp
$root=(Get-ChildItem $tmp -Directory | Where-Object { $_.Name -like "clawhunt-3132*" } | Select-Object -First 1).FullName
"ROOT=$root"
$files=Get-ChildItem $root -Recurse -File
"FILES=$($files.Count)"
"TOTAL=$(( $files | Measure-Object Length -Sum).Sum)"
"HASGIT=$(Test-Path (Join-Path $root '.git'))"
"HASNM=$(Test-Path (Join-Path $root 'node_modules'))"
$files | ForEach-Object { $_.FullName.Substring($root.Length+1) } | Sort-Object | Out-File "$tmp\filelist.txt" -Encoding UTF8
"LIST_OK"