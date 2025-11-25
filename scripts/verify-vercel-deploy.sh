#!/bin/bash

# Vercel Auto-Deploy Verification Script
# This script helps verify that Vercel is set up for automatic deployments

echo "🔍 Verifying Vercel Auto-Deploy Setup..."
echo ""

# Check if git is configured
if [ ! -d ".git" ]; then
    echo "❌ Not a git repository"
    exit 1
fi

# Get repository info
REPO_URL=$(git config --get remote.origin.url)
BRANCH=$(git branch --show-current)

echo "📦 Repository: $REPO_URL"
echo "🌿 Current Branch: $BRANCH"
echo ""

# Check if Vercel CLI is installed
if command -v vercel &> /dev/null; then
    echo "✅ Vercel CLI is installed"
    
    # Check if logged in
    if vercel whoami &> /dev/null; then
        echo "✅ Logged into Vercel"
        echo ""
        
        # Check project link
        if [ -f ".vercel/project.json" ]; then
            echo "✅ Project is linked to Vercel"
            cat .vercel/project.json
        else
            echo "⚠️  Project not linked. Run: vercel link"
        fi
    else
        echo "⚠️  Not logged into Vercel. Run: vercel login"
    fi
else
    echo "⚠️  Vercel CLI not installed. Install with: npm i -g vercel"
fi

echo ""
echo "📋 Next Steps:"
echo "1. Push to GitHub: git push origin $BRANCH"
echo "2. Check Vercel Dashboard: https://vercel.com/dashboard"
echo "3. Verify deployment appears within 30 seconds"
echo ""
echo "🔗 Vercel Dashboard: https://vercel.com/dashboard"
echo "🔗 GitHub Repository: $REPO_URL"

