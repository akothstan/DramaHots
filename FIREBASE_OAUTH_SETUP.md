# Firebase OAuth Domain Setup

## Issue
You're seeing this warning in the console:
```
The current domain is not authorized for OAuth operations. 
Add your domain (drama-hots.vercel.app) to the OAuth redirect domains list 
in the Firebase console -> Authentication -> Settings -> Authorized domains tab.
```

## Solution

### Step 1: Go to Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`hotstreami`)

### Step 2: Navigate to Authentication Settings
1. Click on **Authentication** in the left sidebar
2. Click on the **Settings** tab
3. Scroll down to **Authorized domains**

### Step 3: Add Your Domain
1. Click **Add domain**
2. Enter your Vercel domain: `drama-hots.vercel.app`
3. Click **Add**

### Step 4: Verify
After adding the domain, the OAuth warning should disappear on the next page load.

## Additional Domains to Add (if needed)
- `localhost` (should already be there for development)
- Your custom domain (if you have one)
- Any other domains where the app is deployed

## Note
This is required for Firebase Authentication features like:
- `signInWithPopup`
- `signInWithRedirect`
- `linkWithPopup`
- `linkWithRedirect`

These features won't work until the domain is authorized.

