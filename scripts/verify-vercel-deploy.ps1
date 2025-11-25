# Vercel Auto-Deploy Verification Script (PowerShell)
# This script helps verify that Vercel is set up for automatic deployments

Write-Host "🔍 Verifying Vercel Auto-Deploy Setup..." -ForegroundColor Cyan
Write-Host ""

# Check if git is configured
if (-not (Test-Path ".git")) {
    Write-Host "❌ Not a git repository" -ForegroundColor Red
    exit 1
}

# Get repository info
$repoUrl = git config --get remote.origin.url
$branch = git branch --show-current

Write-Host "📦 Repository: $repoUrl" -ForegroundColor Green
Write-Host "🌿 Current Branch: $branch" -ForegroundColor Green
Write-Host ""

# Check if Vercel CLI is installed
$vercelInstalled = Get-Command vercel -ErrorAction SilentlyContinue
if ($vercelInstalled) {
    Write-Host "✅ Vercel CLI is installed" -ForegroundColor Green
    
    # Check if logged in
    try {
        $whoami = vercel whoami 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Logged into Vercel" -ForegroundColor Green
            Write-Host ""
            
            # Check project link
            if (Test-Path ".vercel/project.json") {
                Write-Host "✅ Project is linked to Vercel" -ForegroundColor Green
                Get-Content .vercel/project.json | Write-Host
            } else {
                Write-Host "⚠️  Project not linked. Run: vercel link" -ForegroundColor Yellow
            }
        } else {
            Write-Host "⚠️  Not logged into Vercel. Run: vercel login" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "⚠️  Could not verify Vercel login status" -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠️  Vercel CLI not installed. Install with: npm i -g vercel" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "1. Push to GitHub: git push origin $branch"
Write-Host "2. Check Vercel Dashboard: https://vercel.com/dashboard"
Write-Host "3. Verify deployment appears within 30 seconds"
Write-Host ""
Write-Host "🔗 Vercel Dashboard: https://vercel.com/dashboard" -ForegroundColor Blue
Write-Host "🔗 GitHub Repository: $repoUrl" -ForegroundColor Blue
Write-Host ""
Write-Host "💡 Tip: After pushing, check Vercel dashboard Deployments tab to see if new deployment starts automatically" -ForegroundColor Yellow

