# Vercel Auto-Deploy Setup & Verification Guide

## ✅ How Vercel Auto-Deployment Works

Vercel automatically deploys your app when you push to GitHub **IF**:
1. ✅ Your Vercel project is connected to your GitHub repository
2. ✅ GitHub integration is authorized in Vercel
3. ✅ Production branch is set (usually `master` or `main`)
4. ✅ Webhook is properly configured (automatic when connected)

---

## 🔍 Verify Your Setup

### Step 1: Check Vercel Dashboard

1. Go to [https://vercel.com/dashboard](https://vercel.com/dashboard)
2. Select your project
3. Go to **Settings** → **Git**
4. Verify:
   - ✅ **Repository**: Should show `akothstan/DramaHots`
   - ✅ **Production Branch**: Should be `master` (or `main`)
   - ✅ **Deploy Hooks**: Should show GitHub webhook URL

### Step 2: Check GitHub Webhooks

1. Go to your GitHub repository: `https://github.com/akothstan/DramaHots`
2. Click **Settings** → **Webhooks**
3. Look for a webhook from Vercel (should have `vercel.com` in the URL)
4. Verify it's **Active** (green checkmark)

### Step 3: Test Auto-Deployment

1. Make a small change (e.g., add a comment)
2. Commit and push:
   ```bash
   git add .
   git commit -m "test: verify auto-deploy"
   git push origin master
   ```
3. **Within 30 seconds**, check Vercel dashboard:
   - Go to **Deployments** tab
   - You should see a new deployment starting automatically
   - Status should show "Building..." then "Ready"

---

## 🚀 Ensure Auto-Deploy is Enabled

### Option 1: Via Vercel Dashboard

1. Go to **Project Settings** → **Git**
2. Ensure **"Automatically deploy from GitHub"** is enabled
3. Ensure **Production Branch** is set to `master`

### Option 2: Via Vercel CLI

```bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Login to Vercel
vercel login

# Link your project (if not already linked)
vercel link

# Verify connection
vercel inspect
```

---

## 🔧 Troubleshooting Auto-Deploy

### Issue: Pushes don't trigger deployment

**Solution 1: Reconnect GitHub Integration**
1. Go to Vercel Dashboard → Project Settings → Git
2. Click **"Disconnect"** then **"Connect Git Repository"**
3. Select your repository again
4. Re-authorize GitHub permissions

**Solution 2: Check GitHub Webhook**
1. Go to GitHub → Repository → Settings → Webhooks
2. If Vercel webhook is missing or inactive:
   - Go to Vercel Dashboard → Project Settings → Git
   - Click **"Disconnect"** then reconnect
   - This will recreate the webhook

**Solution 3: Manual Trigger**
```bash
# Push to trigger deployment
git push origin master

# Or use Vercel CLI to deploy manually
vercel --prod
```

### Issue: Deployments are slow or not starting

**Check:**
1. Vercel Status: [https://vercel-status.com](https://vercel-status.com)
2. GitHub Status: [https://www.githubstatus.com](https://www.githubstatus.com)
3. Check Vercel dashboard for error messages

---

## 📋 Quick Verification Checklist

After pushing to GitHub, verify:

- [ ] **Within 30 seconds**: New deployment appears in Vercel dashboard
- [ ] **Deployment status**: Shows "Building..." then "Ready"
- [ ] **Build logs**: No errors in build logs
- [ ] **Live URL**: Updated with your changes

---

## 🎯 Best Practices

1. **Always check Vercel dashboard** after pushing to verify deployment started
2. **Monitor build logs** for any errors
3. **Use preview deployments** for testing (push to feature branches)
4. **Set up notifications** in Vercel to get email/Slack alerts for deployments

---

## 📱 Vercel Mobile App

Download the Vercel mobile app to monitor deployments on the go:
- **iOS**: [App Store](https://apps.apple.com/app/vercel/id1553933334)
- **Android**: [Google Play](https://play.google.com/store/apps/details?id=com.vercel.app)

---

## 🔔 Enable Deployment Notifications

1. Go to Vercel Dashboard → Project Settings → Notifications
2. Enable:
   - ✅ Email notifications for deployments
   - ✅ Slack notifications (if you use Slack)
   - ✅ GitHub commit status checks

---

## 📝 Current Project Status

- **Repository**: `akothstan/DramaHots`
- **Branch**: `master`
- **Expected Behavior**: Every push to `master` should trigger production deployment

---

## 🆘 Still Not Working?

If auto-deploy still doesn't work:

1. **Check Vercel Support**: [https://vercel.com/support](https://vercel.com/support)
2. **Check GitHub Integration**: Ensure Vercel has proper GitHub permissions
3. **Manual Deploy**: Use `vercel --prod` as a workaround
4. **Check Logs**: Review Vercel deployment logs for errors

---

## ✅ Verification Script

Run this after pushing to verify deployment:

```bash
# After pushing to GitHub
git push origin master

# Wait 30 seconds, then check Vercel dashboard
# Or use Vercel CLI to check status
vercel ls
```

---

**Remember**: Vercel auto-deployment is **automatic** once properly configured. You don't need to do anything special - just push to GitHub and Vercel will handle the rest! 🚀

