$ErrorActionPreference="Continue"
$root="E:\Temp\a0-3132\clawhunt-3132-leads-pool-prototype-main"
Set-Location $root
"== npm install =="
npm install --no-audit --no-fund 2>&1 | Select-Object -Last 5
"NPM_EXIT=$LASTEXITCODE"
"== playwright test =="
npx playwright test --workers=1 2>&1 | Select-Object -Last 20
"PW_EXIT=$LASTEXITCODE"