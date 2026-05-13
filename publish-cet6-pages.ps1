$ErrorActionPreference = "Stop"

$Git = "C:\Program Files\Git\cmd\git.exe"
$Gh = "C:\Program Files\GitHub CLI\gh.exe"
$env:Path = "C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI;$env:Path"

if (-not (Test-Path $Git)) {
  throw "Git not found at $Git"
}

if (-not (Test-Path $Gh)) {
  throw "GitHub CLI not found at $Gh"
}

Write-Host "Checking GitHub CLI auth..."
& $Gh auth status

Write-Host "Checking repository..."
$repoJson = & $Gh repo view --json nameWithOwner,visibility,url
$repo = $repoJson | ConvertFrom-Json
$nameWithOwner = $repo.nameWithOwner
$repoName = $nameWithOwner.Split("/")[1]
$owner = $nameWithOwner.Split("/")[0]

if ($repo.visibility -ne "PUBLIC") {
  Write-Warning "Repository visibility is $($repo.visibility). GitHub Pages links are easiest to share from a public repository."
}

Write-Host "Checking local changes..."
$status = & $Git status --short
if ($status) {
  & $Git add -- cet6 cet6-package.zip publish-cet6-pages.ps1
  $staged = & $Git diff --cached --name-only
  if ($staged) {
    & $Git commit -m "Add CET6 check-in site"
  } else {
    Write-Host "No publishable changes to commit."
  }
} else {
  Write-Host "No local changes to commit."
}

Write-Host "Pushing main..."
& $Git push origin main

Write-Host "Configuring GitHub Pages..."
$pagesExists = $true
try {
  & $Gh api "/repos/$nameWithOwner/pages" | Out-Null
} catch {
  $pagesExists = $false
}

if ($pagesExists) {
  & $Gh api --method PUT "/repos/$nameWithOwner/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null
} else {
  & $Gh api --method POST "/repos/$nameWithOwner/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null
}

$url = "https://$owner.github.io/$repoName/cet6/"
Write-Host ""
Write-Host "GitHub Pages is configured. It may take 1-3 minutes to deploy."
Write-Host "CET6 share URL:"
Write-Host $url
