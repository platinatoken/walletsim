$c = Get-Content -Raw "dist\public\assets\index-DbURuhti.js"
if ($c -match 'base:"([^"]*)"') { Write-Output ("base literal: [" + $Matches[1] + "]") } else { Write-Output "no base literal" }
if ($c -match 'base:([A-Za-z_$][\w$]*)') { Write-Output ("base variable: " + $Matches[1]) }
$i = $c.IndexOf('BASE_URL')
if ($i -ge 0) { Write-Output "BASE_URL present at $i" } else { Write-Output "BASE_URL absent from bundle" }
