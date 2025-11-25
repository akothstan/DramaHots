# Deploy Firestore Indexes Only
# This script deploys only Firestore indexes without affecting the app or other Firebase services

Write-Host "🔥 Deploying Firestore Indexes..." -ForegroundColor Cyan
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

# Check if firestore.indexes.json exists
if (-not (Test-Path "firestore.indexes.json")) {
    Write-Host "❌ firestore.indexes.json not found!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ firestore.indexes.json found" -ForegroundColor Green
Write-Host ""

# Deploy only Firestore indexes
Write-Host "Deploying Firestore indexes..." -ForegroundColor Yellow
firebase deploy --only firestore:indexes

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Firestore indexes deployed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Note: Index creation may take a few minutes to complete." -ForegroundColor Yellow
    Write-Host "You can monitor the progress in Firebase Console:" -ForegroundColor Yellow
    Write-Host "https://console.firebase.google.com/project/_/firestore/indexes" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "❌ Failed to deploy Firestore indexes" -ForegroundColor Red
    exit 1
}

