#Requires -Version 5.1
<#
.SYNOPSIS
  Sync apps/cms/.env -> Cloud Run (calsiter-cms) + Secret Manager (Windows).
  Run from repo root: powershell -ExecutionPolicy Bypass -File scripts\cloud-run-sync-env.ps1

  Google docs followed:
  - run/docs/configuring/services/environment-variables (--update-env-vars is
    non-destructive; never set PORT or GOOGLE_APPLICATION_CREDENTIALS;
    max 1000 vars / 32 KiB each; any change creates a new revision.)
  - run/docs/configuring/services/secrets (--update-secrets ENV=SECRET:VERSION;
    runtime SA needs roles/secretmanager.secretAccessor.)
  - run/docs/configuring/services/build-environment-variables (Dockerfile builds
    do NOT see service env vars; NEXT_PUBLIC_CALSITER_* are inlined at build time, so
    changing them requires a rebuild.)

  NEVER prints secret values. Reads apps/cms/.env locally and uploads via gcloud.
#>
$ErrorActionPreference = 'Stop'
$Service = if ([string]::IsNullOrWhiteSpace($env:CALSITER_CLOUD_RUN_SERVICE)) { 'calsiter-cms' } else { $env:CALSITER_CLOUD_RUN_SERVICE }
$Region = $env:CALSITER_GCP_REGION
$Project = $env:CALSITER_GCP_PROJECT_ID
if ([string]::IsNullOrWhiteSpace($Region)) { throw 'Set CALSITER_GCP_REGION to the independent Calsiter region.' }
if ([string]::IsNullOrWhiteSpace($Project)) { throw 'Set CALSITER_GCP_PROJECT_ID to the independent Calsiter project.' }
$EnvFile = 'apps/cms/.env'
$TemplateFile = 'apps/cms/.env.example'

$Secrets = [ordered]@{
  'DATABASE_URI' = 'calsiter-database-uri'
  'CALSITER_PAYLOAD_SECRET' = 'calsiter-payload-secret'
  'CALSITER_PAYLOAD_API_KEY' = 'calsiter-payload-api-key'
  'CALSITER_PAYLOAD_JOBS_RUN_SECRET' = 'calsiter-payload-jobs-run-secret'
  'CALSITER_UPSTASH_REDIS_REST_TOKEN' = 'calsiter-upstash-redis-rest-token'
  'CALSITER_LOGGING_WEBHOOK_URL' = 'calsiter-logging-webhook-url'
  'CALSITER_SUPABASE_SERVICE_ROLE_KEY' = 'calsiter-supabase-service-role-key'
  'CLOUDINARY_API_KEY' = 'calsiter-cloudinary-api-key'
  'CLOUDINARY_API_SECRET' = 'calsiter-cloudinary-api-secret'
  'CALSITER_GOOGLE_MAPS_API_KEY' = 'calsiter-google-maps-api-key'
  'CALSITER_GOOGLE_MAPS_SERVER_API_KEY' = 'calsiter-google-maps-server-api-key'
  'CALSITER_LOGGING_API_KEY' = 'calsiter-logging-api-key'
  'CALSITER_RESEND_API_KEY' = 'calsiter-resend-api-key'
  'CALSITER_PAYMONGO_SECRET_KEY_LIVE' = 'calsiter-paymongo-secret-key-live'
  'CALSITER_PAYMONGO_SANDBOX_API_KEY' = 'calsiter-paymongo-sandbox-api-key'
  'CALSITER_PAYMONGO_WEBHOOK_SECRET' = 'calsiter-paymongo-webhook-secret'
  'CALSITER_PAYMONGO_SANDBOX_WEBHOOK_SECRET' = 'calsiter-paymongo-sandbox-webhook-secret'
  'CALSITER_LALAMOVE_API_KEY' = 'calsiter-lalamove-api-key'
  'CALSITER_LALAMOVE_API_SECRET' = 'calsiter-lalamove-api-secret'
  'CALSITER_LALAMOVE_WEBHOOK_SECRET' = 'calsiter-lalamove-webhook-secret'
  'CALSITER_LALAMOVE_SANDBOX_API_KEY' = 'calsiter-lalamove-sandbox-api-key'
  'CALSITER_LALAMOVE_SANDBOX_API_SECRET' = 'calsiter-lalamove-sandbox-api-secret'
}
$SkipKeys = @('PORT', 'GOOGLE_APPLICATION_CREDENTIALS')

if (-not (Test-Path -LiteralPath $EnvFile)) { throw "$EnvFile not found. Run from repo root." }
if (-not (Test-Path -LiteralPath $TemplateFile)) { throw "$TemplateFile not found; refusing to sync without the Calsiter allowlist." }

$AllowedKeys = @{}
Get-Content -LiteralPath $TemplateFile | ForEach-Object {
  $line = $_.Trim()
  if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith('#')) { return }
  $idx = $line.IndexOf('=')
  if ($idx -lt 0) { return }
  $key = $line.Substring(0, $idx).Trim()
  if (-not [string]::IsNullOrWhiteSpace($key)) { $AllowedKeys[$key] = $true }
}

$EnvValues = [ordered]@{}
Get-Content -LiteralPath $EnvFile | ForEach-Object {
  $line = $_.Trim()
  if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith('#')) { return }
  $idx = $line.IndexOf('=')
  if ($idx -lt 0) { return }
  $key = $line.Substring(0, $idx).Trim()
  $val = $line.Substring($idx + 1)
  if ($val.Length -ge 2) {
    $f = $val[0]; $l = $val[$val.Length - 1]
    if (($f -eq '"' -and $l -eq '"') -or ($f -eq "'" -and $l -eq "'")) { $val = $val.Substring(1, $val.Length - 2) }
  }
  if ([string]::IsNullOrEmpty($key) -or $key.Contains('=') -or $key.StartsWith('X_GOOGLE_')) { Write-Output "WARN: skipping invalid key '$key'"; return }
  if ($SkipKeys -contains $key) { Write-Output "WARN: skipping reserved key $key"; return }
  $isCloudinaryKey = @('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET') -contains $key
  if ($key -ne 'NODE_ENV' -and -not $key.StartsWith('CALSITER_') -and -not $key.StartsWith('NEXT_PUBLIC_CALSITER_') -and -not $key.StartsWith('EXPO_PUBLIC_CALSITER_') -and -not $isCloudinaryKey) {
    throw "Refusing to sync non-Calsiter environment key '$key'."
  }
  if (-not $AllowedKeys.ContainsKey($key)) {
    throw "Refusing to sync environment key '$key' not defined in $TemplateFile."
  }
  $EnvValues[$key] = $val
}
$EnvValues['NODE_ENV'] = 'production'
$EnvValues['CALSITER_PAYLOAD_JOBS_AUTO_RUN'] = 'false'
Write-Output "Parsed $($EnvValues.Count) keys from $EnvFile (values never echoed)."

& gcloud config set project $Project | Out-Null
& gcloud services enable run.googleapis.com secretmanager.googleapis.com | Out-Null
$ProjectNumber = (& gcloud projects describe $Project --format='value(projectNumber)').Trim()
$RuntimeSa = "$ProjectNumber-compute@developer.gserviceaccount.com"
Write-Output "Project: $Project ($ProjectNumber)"
Write-Output "Service: $Service ($Region), runtime SA: $RuntimeSa"

foreach ($key in $Secrets.Keys) {
  $secret = $Secrets[$key]
  if (-not $EnvValues.Contains($key) -or [string]::IsNullOrEmpty($EnvValues[$key])) { Write-Output "SKIP secret ${key}: not present/empty"; continue }
  $val = $EnvValues[$key]
  if ($val.Length -gt 32768) { throw "Secret $key exceeds 32 KiB limit" }
  & gcloud secrets describe $secret --project=$Project 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    $val | & gcloud secrets create $secret --project=$Project --data-file=- | Out-Null
    Write-Output "Created secret $secret for $key"
  } else {
    $current = (& gcloud secrets versions access latest --secret=$secret --project=$Project 2>$null | Out-String)
    if ($null -ne $current) { $current = $current.TrimEnd("`r", "`n") }
    if ($current -ceq $val) { Write-Output "Secret $secret ($key) unchanged, skipping" }
    else { $val | & gcloud secrets versions add $secret --project=$Project --data-file=- | Out-Null; Write-Output "Added new version to $secret ($key changed)" }
  }
  & gcloud secrets add-iam-policy-binding $secret --project=$Project --member="serviceAccount:$RuntimeSa" --role='roles/secretmanager.secretAccessor' | Out-Null
}

$plainPairs = New-Object System.Collections.Generic.List[string]
$secretPairs = New-Object System.Collections.Generic.List[string]
$needsRebuild = $false
foreach ($key in $EnvValues.Keys) {
  if ($Secrets.Contains($key)) { $secretPairs.Add("$key=$($Secrets[$key]):latest") }
  else {
    if ($EnvValues[$key].Length -gt 32768) { throw "Var $key exceeds 32 KiB" }
    $plainPairs.Add("$key=$($EnvValues[$key])")
  }
  if ($key.StartsWith('NEXT_PUBLIC_CALSITER_')) { $needsRebuild = $true }
}
$joinedPlain = ($plainPairs -join ',')
if ($joinedPlain.Contains(',')) {
  # Values contain commas in this run? Our current .env has none, but per docs
  # use ^@^ delimiter when needed. Rebuild with @ delimiter if any VALUE has comma.
  $hasCommaValue = $false
  foreach ($p in $plainPairs) { $v = $p.Substring($p.IndexOf('=') + 1); if ($v.Contains(',')) { $hasCommaValue = $true; break } }
  if ($hasCommaValue) { $joinedPlain = '^@^' + ($plainPairs -join '@') }
}
$joinedSecrets = ($secretPairs -join ',')
Write-Output "Updating $($plainPairs.Count) plain vars + $($secretPairs.Count) secret refs (non-destructive)..."
& gcloud run services update $Service --project=$Project --region=$Region --update-env-vars $joinedPlain --update-secrets $joinedSecrets
if ($LASTEXITCODE -ne 0) { throw 'gcloud run services update failed' }
Write-Output 'Done. New revision created.'
if ($needsRebuild) {
  Write-Output 'NOTE: NEXT_PUBLIC_CALSITER_* uploaded as runtime vars, but Next.js inlines them at BUILD time.'
  Write-Output 'Trigger a rebuild (git push / redeploy) for browser bundles to pick them up.'
}
Write-Output "Verify: `$url = gcloud run services describe $Service --project=$Project --region=$Region --format='value(status.url)'; curl `"$url/api/health`""
