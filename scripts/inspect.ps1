$j = (Get-ChildItem "dist\public\assets\index-*.js" | Select-Object -First 1).FullName
$c = Get-Content -Raw $j
$m = [regex]::Matches($c, '.{40}/walletsim.{25}')
$i = 0
foreach ($x in $m) {
  Write-Output ("[" + $i + "] " + $x.Value)
  $i++
  if ($i -ge 6) { break }
}
