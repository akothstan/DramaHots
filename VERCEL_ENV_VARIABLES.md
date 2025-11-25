# 🔐 Vercel Environment Variables - Complete List

## 📋 All Environment Variables for Vercel Deployment

Add these environment variables in your Vercel dashboard:
**Settings → Environment Variables → Add New**

---

## 🔥 Firebase Configuration (Client-Side - REQUIRED)

These are **public** variables (prefixed with `NEXT_PUBLIC_`) and will be exposed to the browser.

**Note**: Currently hardcoded in `src/lib/firebase.ts`, but should be moved to env vars for better security.

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAC8DOazWtrPisjIyHNw668G6bPNFwFShA
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=hotstreami.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=hotstreami
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=hotstreami.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=744927468540
NEXT_PUBLIC_FIREBASE_APP_ID=1:744927468540:web:a95decaa8907d70328b079
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-RBMRDD4GCX
```

**Environment**: ✅ Production, ✅ Preview, ✅ Development

---

## 💳 Payment Gateway - ZenoPay (Server-Side - REQUIRED)

These are **server-side** variables (NOT prefixed with `NEXT_PUBLIC_`).

```
ZENOPAY_API_KEY=D52N2EYmbYKwYxZedRZBiAoWC1JwjTzJ4NIGMILPY14l_3itgqoVRIMLb6lC8eN2yRijjFjdnddFTclRLeLm4A
ZENOPAY_ACCOUNT_ID=zp72205349
WEBHOOK_URL=https://your-app-name.vercel.app/api/webhook/zenopay
```

**Important**: 
- Replace `your-app-name` in `WEBHOOK_URL` with your actual Vercel app URL **after first deployment**
- Example: `https://drama-hots-abc123.vercel.app/api/webhook/zenopay`

**Environment**: ✅ Production, ✅ Preview (skip Development for security)

---

## 🔐 Google OAuth - NextAuth (Server-Side - OPTIONAL)

These are **server-side** variables for Google authentication (if using Google login).

```
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

**How to get these:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project or select existing
3. Enable Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Add authorized redirect URI: `https://your-app-name.vercel.app/api/auth/callback/google`

**Environment**: ✅ Production, ✅ Preview (skip Development if not needed)

---

## 🌐 NextAuth Configuration (Server-Side - OPTIONAL)

Only needed if using NextAuth.js for authentication.

```
NEXTAUTH_URL=https://your-app-name.vercel.app
NEXTAUTH_SECRET=your_random_secret_string
```

**To generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

**Environment**: ✅ Production, ✅ Preview

---

## 📝 Step-by-Step Instructions

### 1. Add Variables in Vercel Dashboard

1. Go to your Vercel project dashboard: https://vercel.com/dashboard
2. Select your project: **DramaHots** (or your project name)
3. Click **"Settings"** tab
4. Click **"Environment Variables"** in the left sidebar
5. Click **"Add New"** button

### 2. For Each Variable:

- **Key**: Enter the variable name (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`)
- **Value**: Enter the variable value
- **Environment**: Select which environments to apply:
  - ✅ **Production** (for production deployments)
  - ✅ **Preview** (for preview deployments)
  - ✅ **Development** (for local development - optional)

### 3. Recommended Settings:

| Variable Group | Production | Preview | Development |
|---------------|------------|---------|-------------|
| Firebase (NEXT_PUBLIC_*) | ✅ | ✅ | ✅ |
| Payment (ZenoPay) | ✅ | ✅ | ❌ |
| OAuth (Google) | ✅ | ✅ | ❌ |
| NextAuth | ✅ | ✅ | ❌ |

---

## 🔄 After Adding Variables

1. **Redeploy** your application:
   - Go to **"Deployments"** tab
   - Click **"..."** on latest deployment
   - Click **"Redeploy"**
   - Or push a new commit to trigger automatic deployment

2. **Verify** variables are loaded:
   - Check build logs for any errors
   - Test your application functionality
   - Test payment flow
   - Test authentication

---

## 📋 Quick Copy-Paste for Vercel

Copy and paste these into Vercel environment variables (one at a time):

### 🔥 Firebase (Public - Client Side) - REQUIRED:

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAC8DOazWtrPisjIyHNw668G6bPNFwFShA
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=hotstreami.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=hotstreami
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=hotstreami.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=744927468540
NEXT_PUBLIC_FIREBASE_APP_ID=1:744927468540:web:a95decaa8907d70328b079
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-RBMRDD4GCX
```

### 💳 Payment Gateway (Server Side) - REQUIRED:

```
ZENOPAY_API_KEY=D52N2EYmbYKwYxZedRZBiAoWC1JwjTzJ4NIGMILPY14l_3itgqoVRIMLb6lC8eN2yRijjFjdnddFTclRLeLm4A
ZENOPAY_ACCOUNT_ID=zp72205349
WEBHOOK_URL=https://your-app-name.vercel.app/api/webhook/zenopay
```

**⚠️ IMPORTANT**: Update `WEBHOOK_URL` after first deployment with your actual Vercel URL!

### 🔐 Google OAuth (Server Side) - OPTIONAL:

```
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

### 🌐 NextAuth (Server Side) - OPTIONAL:

```
NEXTAUTH_URL=https://your-app-name.vercel.app
NEXTAUTH_SECRET=your_random_secret_string
```

---

## ✅ Pre-Deployment Checklist

Before deploying to Vercel, ensure:

- [ ] All Firebase variables added (7 variables)
- [ ] Payment variables added (3 variables)
- [ ] OAuth variables added (if using Google login - 2 variables)
- [ ] NextAuth variables added (if using NextAuth - 2 variables)
- [ ] `WEBHOOK_URL` updated with actual Vercel URL **after first deployment**
- [ ] Variables set for correct environments (Production/Preview)
- [ ] Application redeployed after adding variables

---

## ⚠️ Important Notes

### Security Best Practices:

1. **Never commit** `.env.local` file to Git
2. **Use different values** for production vs development if needed
3. **Rotate secrets** periodically
4. **Limit access** to environment variables in Vercel team settings
5. **Firebase API keys are public** - this is normal and expected for client-side Firebase apps

### Current Status:

- ✅ Firebase config is hardcoded (works but should be moved to env vars)
- ✅ Payment variables have fallbacks (will work without env vars, but use env vars for production)
- ⚠️ Google OAuth needs proper configuration if using Google login
- ⚠️ `WEBHOOK_URL` must be updated after first deployment

---

## 🧪 Testing Locally

Create a `.env.local` file in your project root (DO NOT COMMIT THIS FILE):

```bash
# .env.local

# Firebase (Client-Side)
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyAC8DOazWtrPisjIyHNw668G6bPNFwFShA
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=hotstreami.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=hotstreami
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=hotstreami.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=744927468540
NEXT_PUBLIC_FIREBASE_APP_ID=1:744927468540:web:a95decaa8907d70328b079
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-RBMRDD4GCX

# Payment Gateway (Server-Side)
ZENOPAY_API_KEY=D52N2EYmbYKwYxZedRZBiAoWC1JwjTzJ4NIGMILPY14l_3itgqoVRIMLb6lC8eN2yRijjFjdnddFTclRLeLm4A
ZENOPAY_ACCOUNT_ID=zp72205349
WEBHOOK_URL=http://localhost:3000/api/webhook/zenopay

# Google OAuth (Server-Side - Optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# NextAuth (Server-Side - Optional)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_local_secret
```

---

## 🆘 Troubleshooting

### Variables not working?

1. ✅ Check variable names match exactly (case-sensitive)
2. ✅ Ensure variables are set for the correct environment
3. ✅ Redeploy after adding variables (variables are only loaded at build time)
4. ✅ Check build logs for errors
5. ✅ Verify no typos in variable names

### Payment not working?

1. ✅ Verify `WEBHOOK_URL` matches your Vercel deployment URL exactly
2. ✅ Check ZenoPay dashboard for webhook configuration
3. ✅ Ensure API key and account ID are correct
4. ✅ Check Vercel function logs for webhook errors

### Firebase errors?

1. ✅ Verify all Firebase variables are set correctly
2. ✅ Check Firebase project is active
3. ✅ Ensure Firestore rules allow access
4. ✅ Verify Firebase project ID matches (`hotstreami`)

### Authentication not working?

1. ✅ Check Firebase variables are set
2. ✅ Verify Firebase Authentication is enabled in Firebase Console
3. ✅ Check Firestore security rules
4. ✅ Verify OAuth credentials if using Google login

---

## 📊 Summary

### Required Variables (10 total):

1. `NEXT_PUBLIC_FIREBASE_API_KEY` ✅
2. `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` ✅
3. `NEXT_PUBLIC_FIREBASE_PROJECT_ID` ✅
4. `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` ✅
5. `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` ✅
6. `NEXT_PUBLIC_FIREBASE_APP_ID` ✅
7. `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` ✅
8. `ZENOPAY_API_KEY` ✅
9. `ZENOPAY_ACCOUNT_ID` ✅
10. `WEBHOOK_URL` ✅ (update after first deployment)

### Optional Variables (4 total):

11. `GOOGLE_CLIENT_ID` (if using Google OAuth)
12. `GOOGLE_CLIENT_SECRET` (if using Google OAuth)
13. `NEXTAUTH_URL` (if using NextAuth)
14. `NEXTAUTH_SECRET` (if using NextAuth)

---

**Last Updated**: Based on current codebase analysis  
**Project**: DramaHots / HotStream  
**Repository**: https://github.com/akothstan/DramaHots.git  
**Firebase Project**: hotstreami

