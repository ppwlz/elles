$backendJob = Start-Job -ScriptBlock { Set-Location "C:\яяя\Elles fitness app"; node server-v2.js }
Start-Sleep -Seconds 3
$viteJob = Start-Job -ScriptBlock { Set-Location "C:\���\Elles fitness app\client"; npx vite --host }
Start-Sleep -Seconds 5
Write-Host "Backend job state: $($backendJob.State)"
Write-Host "Vite job state: $($viteJob.State)"
Get-Job | Receive-Job -Keep
