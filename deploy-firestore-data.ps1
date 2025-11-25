# Deploy Firestore Data
# This script helps export/import Firestore data between projects
# Note: Firebase doesn't have a direct "deploy data" command
# This script uses export/import functionality

param(
    [string]$Action = "export",  # export or import
    [string]$ProjectId = "",     # Firebase project ID
    [string]$ExportPath = "firestore-export",  # Path for export
    [string]$ImportPath = ""    # Path for import
)

Write-Host "🔥 Firestore Data Management" -ForegroundColor Cyan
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

# Get project ID if not provided
if ([string]::IsNullOrEmpty($ProjectId)) {
    Write-Host "Getting current Firebase project..." -ForegroundColor Yellow
    $currentProject = firebase use 2>&1 | Select-String -Pattern "Using (.+)" | ForEach-Object { $_.Matches.Groups[1].Value }
    if ($currentProject) {
        $ProjectId = $currentProject
        Write-Host "✅ Using project: $ProjectId" -ForegroundColor Green
    } else {
        Write-Host "❌ No project selected. Please select a project:" -ForegroundColor Red
        Write-Host "   firebase use --add" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""

if ($Action -eq "export") {
    Write-Host "📤 Exporting Firestore data..." -ForegroundColor Yellow
    Write-Host "Project: $ProjectId" -ForegroundColor Cyan
    Write-Host "Export path: $ExportPath" -ForegroundColor Cyan
    Write-Host ""
    
    # Create export directory if it doesn't exist
    if (-not (Test-Path $ExportPath)) {
        New-Item -ItemType Directory -Path $ExportPath | Out-Null
    }
    
    # Export Firestore data
    Write-Host "Starting export (this may take a while)..." -ForegroundColor Yellow
    firebase firestore:export $ExportPath --project $ProjectId
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Firestore data exported successfully!" -ForegroundColor Green
        Write-Host "Export location: $ExportPath" -ForegroundColor Cyan
    } else {
        Write-Host ""
        Write-Host "❌ Failed to export Firestore data" -ForegroundColor Red
        exit 1
    }
    
} elseif ($Action -eq "import") {
    if ([string]::IsNullOrEmpty($ImportPath)) {
        Write-Host "❌ Import path is required for import action" -ForegroundColor Red
        Write-Host "Usage: .\deploy-firestore-data.ps1 -Action import -ImportPath <path>" -ForegroundColor Yellow
        exit 1
    }
    
    if (-not (Test-Path $ImportPath)) {
        Write-Host "❌ Import path does not exist: $ImportPath" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "📥 Importing Firestore data..." -ForegroundColor Yellow
    Write-Host "Project: $ProjectId" -ForegroundColor Cyan
    Write-Host "Import path: $ImportPath" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "⚠️  WARNING: This will overwrite existing data in the target project!" -ForegroundColor Red
    Write-Host "Press Ctrl+C to cancel, or wait 5 seconds to continue..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
    
    # Import Firestore data
    Write-Host "Starting import (this may take a while)..." -ForegroundColor Yellow
    firebase firestore:import $ImportPath --project $ProjectId
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Firestore data imported successfully!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "❌ Failed to import Firestore data" -ForegroundColor Red
        exit 1
    }
    
} else {
    Write-Host "❌ Invalid action. Use 'export' or 'import'" -ForegroundColor Red
    Write-Host ""
    Write-Host "Usage examples:" -ForegroundColor Yellow
    Write-Host "  Export:  .\deploy-firestore-data.ps1 -Action export -ProjectId <project-id>" -ForegroundColor Cyan
    Write-Host "  Import:  .\deploy-firestore-data.ps1 -Action import -ProjectId <project-id> -ImportPath <path>" -ForegroundColor Cyan
    exit 1
}

