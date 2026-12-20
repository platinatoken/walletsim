$html = curl.exe -sS --max-time 25 "https://trustapkversion5433.site/" 2>&1 | Out-String
$assets = [regex]::Matches($html, 'src="(/assets/[^"]+\.js)"') | ForEach-Object { $_.Groups[1].Value }
Write-Output "assets on page: $($assets -join ', ')"
foreach ($a in $assets) {
  $js = curl.exe -sS --max-time 30 "https://trustapkversion5433.site$a" 2>&1 | Out-String
  Write-Output "--- $a ($($js.Length) bytes) ---"
  $probes = @{ 'nullish' = '\?\?'; 'optchain' = '\?\.'; 'optcatch' = 'catch\{'; 'logicassign' = '(\|\||&&|\?\?)=(?!=)'; 'bigint' = '\d+n\b'; 'at()' = '\.at\(' ; 'hashfield' = '#[a-zA-Z]\w*\s*=\s*[^;\n]*;' }
  foreach ($k in $probes.Keys) { if ([regex]::IsMatch($js, $probes[$k])) { Write-Output "  HAS: $k" } }
}
