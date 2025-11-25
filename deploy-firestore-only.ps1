# Deploy Firestore Indexes and Rules Only
# This script deploys Firestore indexes and rules without affecting hosting or other services

Write-Host "🔥 Deploying Firestore Configuration Only..." -ForegroundColor Cyan
Write-Host "This will deploy:" -ForegroundColor Yellow
Write-Host "  - Firestore indexes" -ForegroundColor White
Write-Host "  - Firestore security rules" -ForegroundColor White
Write-Host ""

# Check if Firebase CLI is installed
try {
    $firebaseVersion = firebase --version
    Write-Host "✅ Firebase CLI found: $firebaseVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Firebase CLI not found. Please install it first:" -ForegroundColor Red
    Write-Host "   npm install -g firebase-tools" -ForegroundColor Yellow
    exit 1
}

# Check if user is logged in
Write-Host "Checking Firebase login status..." -ForegroundColor Yellow
$loginCheck = firebase projects:list 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Not logged in to Firebase. Please login first:" -ForegroundColor Red
    Write-Host "   firebase login" -ForegroundColor Yellow
    exit 1
}

# Check required files
$missingFiles = @()
if (-not (Test-Path "firestore.indexes.json")) {
    $missingFiles += "firestore.indexes.json"
}
if (-not (Test-Path "firestore.rules")) {
    $missingFiles += "firestore.rules"
}

if ($missingFiles.Count -gt 0) {
    Write-Host "❌ Missing required files:" -ForegroundColor Red
    foreach ($file in $missingFiles) {
        Write-Host "   - $file" -ForegroundColor Yellow
    }
    exit 1
}

Write-Host "✅ All required files found" -ForegroundColor Green
Write-Host ""

# Deploy Firestore indexes and rules
Write-Host "Deploying Firestore indexes and rules..." -ForegroundColor Yellow
firebase deploy --only firestore:indexes,firestore:rules

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Firestore configuration deployed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Deployed:" -ForegroundColor Cyan
    Write-Host "  ✅ Firestore indexes" -ForegroundColor Green
    Write-Host "  ✅ Firestore security rules" -ForegroundColor Green
    Write-Host ""
    Write-Host "Note: Index creation may take a few minutes to complete." -ForegroundColor Yellow
    Write-Host "Monitor progress: https://console.firebase.google.com/project/_/firestore/indexes" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "❌ Failed to deploy Firestore configuration" -ForegroundColor Red
    exit 1
}

