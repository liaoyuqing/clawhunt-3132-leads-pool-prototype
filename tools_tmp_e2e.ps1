$ErrorActionPreference="Continue"
$root="E:\Temp\a0-3132\clawhunt-3132-leads-pool-prototype-main"
Set-Location $root
"== npm ci =="
npm ci --no-audit --no-fund 2>&1 | Select-Object -Last 3
"NPM_EXIT=$LASTEXITCODE"
"== playwright test =="
npx playwright test --workers=1 2>&1 | Select-Object -Last 15
"PW_EXIT=$LASTEXITCODE"