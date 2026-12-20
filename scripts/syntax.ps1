$j = curl.exe -sS --max-time 30 "https://trustapkversion5433.site/assets/index-DZMP3Z8u.js" 2>&1 | Out-String
$probes = @{ 'nullish ??' = '\?\?'; 'optional ?.' = '\?\.'; 'catch{' = 'catch\{'; 'structuredClone' = 'structuredClone'; 'replaceAll' = 'replaceAll'; 'Array.at' = '\.at\('; 'class fields' = '\bstatic\s+#' }
foreach ($k in $probes.Keys) {
  $found = [regex]::IsMatch($j, $probes[$k])
  Write-Output ("$k -> $found")
}
