# رفع تطبيق راسخ على GitHub Pages (أول مرة بيعمل كل حاجة، وبعد كده بيرفع التعديلات بس)
# التشغيل:  powershell -ExecutionPolicy Bypass -File "C:\Users\Surface Go2\Rasikh_Unify\تطبيق_راسخ_GitHub\نشر_التطبيق.ps1"
$ErrorActionPreference = "Stop"
$org = "rasekh-academy"                 # منظمة الأكاديمية على GitHub
$repo = "$org.github.io"                 # الاسم ده بيخلي الرابط قصير: https://rasekh-academy.github.io/
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $dir
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Need($cmd, $wingetId, $label) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "⏳ بنزّل $label ..." -ForegroundColor Yellow
    winget install --id $wingetId -e --accept-source-agreements --accept-package-agreements
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { Write-Host "❌ اتنزّل $label بس محتاج تقفل PowerShell وتفتحه تاني وتشغّل الأمر تاني." -ForegroundColor Red; exit 1 }
  }
}
Need "git" "Git.Git" "Git"
Need "gh" "GitHub.cli" "GitHub CLI"

# تسجيل الدخول على GitHub (أول مرة بس: هيفتح المتصفح)
$ErrorActionPreference = "Continue"
gh auth status 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "🔑 هيفتحلك المتصفح عشان تسجّل دخول GitHub. انسخ الكود اللي هيظهر هنا والصقه في المتصفح." -ForegroundColor Cyan
  gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { Write-Host "❌ تسجيل الدخول ما كملش." -ForegroundColor Red; exit 1 }
}
gh auth setup-git | Out-Null
$me = (gh api user --jq .login).Trim()
$owner = $org
Write-Host "👤 حساب GitHub: $me — الرفع على منظمة $org" -ForegroundColor Green

# git المحلي
if (-not (Test-Path ".git")) { git init -b main | Out-Null }
if (-not (git config user.name)) { git config user.name $me }
if (-not (git config user.email)) { git config user.email "$me@users.noreply.github.com" }
git add -A
git commit -m ("تحديث " + (Get-Date -Format "yyyy-MM-dd HH:mm")) 2>$null | Out-Null

# المستودع على GitHub
gh repo view "$owner/$repo" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "📦 بنعمل المستودع $repo ..." -ForegroundColor Yellow
  gh repo create "$owner/$repo" --public --description "تطبيق أكاديمية راسخ" | Out-Null
  if ($LASTEXITCODE -ne 0) { Write-Host "❌ مقدرتش أعمل المستودع في منظمة $org. اتأكد إن المنظمة اتعملت بنفس الاسم." -ForegroundColor Red; exit 1 }
}
git remote remove origin 2>$null
git remote add origin "https://github.com/$owner/$repo.git"
git push -u origin main --force
if ($LASTEXITCODE -ne 0) { Write-Host "❌ الرفع فشل." -ForegroundColor Red; exit 1 }

# تشغيل GitHub Pages (أول مرة)
gh api "repos/$owner/$repo/pages" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
  gh api -X POST "repos/$owner/$repo/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null
}
$url = "https://$($org.ToLower()).github.io/"
Write-Host ""
Write-Host "✅ اترفع. رابط التطبيق (بيشتغل خلال دقيقة أو اتنين أول مرة):" -ForegroundColor Green
Write-Host $url -ForegroundColor Cyan
try { Set-Clipboard -Value $url -ErrorAction Stop; Write-Host "(الرابط اتنسخ، تقدر تلصقه على طول)" } catch { }
