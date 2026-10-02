# Deploys the Ndini preview: Convex functions first, then the Vercel site pointed at them.
# Native commands run through cmd so their progress messages on stderr are not treated as errors.
Set-Location $PSScriptRoot

function Run($label, $command) {
  Write-Host "`n$label" -ForegroundColor Cyan
  $output = cmd /c "$command 2>&1"
  $output | ForEach-Object { Write-Host $_ }
  if ($LASTEXITCODE -ne 0) { Write-Host "`nStopped: '$command' failed (exit $LASTEXITCODE). Send the lines above to Claude." -ForegroundColor Red; exit 1 }
  return ($output | Out-String)
}

$out = Run "[1/4] Deploying Convex functions to production..." "npx convex deploy -y"
$match = [regex]::Match($out, "https://[a-z0-9-]+\.convex\.cloud")
if (-not $match.Success) { Write-Host "Could not find the Convex production URL above. Send these lines to Claude." -ForegroundColor Red; exit 1 }
$convexUrl = $match.Value
Write-Host "Convex URL: $convexUrl" -ForegroundColor Green

Run "[2/4] Linking the Vercel project ndini-demo..." "npx vercel link --yes --project ndini-demo" | Out-Null

Write-Host "`n[3/4] Setting the site settings on Vercel..." -ForegroundColor Cyan
cmd /c "npx vercel env rm NEXT_PUBLIC_CONVEX_URL production -y 2>&1" | Out-Null
cmd /c "npx vercel env rm NEXT_PUBLIC_NDINI_PREVIEW production -y 2>&1" | Out-Null
Run "  NEXT_PUBLIC_CONVEX_URL" "echo $convexUrl| npx vercel env add NEXT_PUBLIC_CONVEX_URL production" | Out-Null
Run "  NEXT_PUBLIC_NDINI_PREVIEW" "echo true| npx vercel env add NEXT_PUBLIC_NDINI_PREVIEW production" | Out-Null

Run "[4/4] Deploying the site to production (takes a few minutes)..." "npx vercel deploy --prod --yes" | Out-Null

Write-Host "`nDone. Open https://ndini-demo.vercel.app and try Create free account." -ForegroundColor Green
