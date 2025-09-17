# Firebase Setup Guide for RahaPremium

## 🚀 Quick Setup

### 1. Firebase Project Setup
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select the project `rahapremiums` or create a new one
3. Enable Firestore Database:
   - Go to Firestore Database
   - Click "Create database"
   - Start in **test mode** (for development)
   - Choose your preferred location

### 2. Configure Firestore Security Rules
1. In Firebase Console, go to Firestore Database > Rules
2. Replace the default rules with:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents for development
    // In production, restrict these rules based on authentication
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```
3. Click "Publish"

### 3. Run the Application
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Initialize Database
1. Open your browser and go to `http://localhost:3000/setup`
2. Test the connection by clicking "Test Connection"
3. If connection is successful, click "Initialize Database"
4. Wait for the setup to complete

## 🔧 Troubleshooting

### Connection Issues
If you see "Connection failed" errors:

1. **Check Internet Connection**: Ensure you have a stable internet connection
2. **Verify Firebase Project**: 
   - Go to [Firebase Console](https://console.firebase.google.com/project/rahapremiums)
   - Ensure the project exists and is active
3. **Firestore Database**: 
   - Ensure Firestore database is created (not Realtime Database)
   - Check that it's in the correct region
4. **Browser Issues**:
   - Clear browser cache and cookies
   - Disable ad blockers or privacy extensions
   - Try in incognito/private mode
   - Check if third-party cookies are blocked
5. **Network/Firewall**: 
   - Check if your network blocks Firebase domains
   - Try from a different network

### Common Error Messages

#### "Failed to get document because the client is offline"
- This indicates Firestore can't connect to the server
- Check your internet connection
- Try refreshing the page
- Verify Firebase project configuration

#### "Permission denied"
- Check Firestore security rules
- Ensure rules allow read/write access
- Verify project configuration

#### Service Worker Errors
- These are usually harmless and related to caching
- Clear browser cache if persistent
- The app should work despite these warnings

## 🔐 Production Setup

### Security Rules (Production)
For production, replace the permissive rules with:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Admin access
    match /admins/{adminId} {
      allow read, write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    // Public content (read-only for authenticated users)
    match /movies/{movieId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    match /series/{seriesId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    match /stories/{storyId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
  }
}
```

### Environment Variables
Create a `.env.local` file for sensitive configuration:
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
# ... other Firebase config
```

## 📊 Database Structure

The setup creates the following collections:

### `admins`
- Admin user accounts
- Fields: uid, email, displayName, role, permissions, createdAt, etc.

### `users`
- Regular user accounts
- Fields: uid, phoneNumber, displayName, subscription, etc.

### `movies`
- Movie content
- Fields: title, description, googleDriveUrl, genre, etc.

### `series`
- TV series content
- Fields: title, description, totalSeasons, episodes, etc.

### `stories`
- Written stories/articles
- Fields: title, content, author, estimatedReadTime, etc.

## 🚀 Deployment

### Firebase Hosting
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase (if not done)
firebase init

# Build and deploy
npm run build
firebase deploy
```

### Manual Deployment Steps
1. Build the application: `npm run build`
2. Deploy to Firebase Hosting: `firebase deploy --only hosting`
3. Deploy Firestore rules: `firebase deploy --only firestore:rules`

## 📞 Support

If you continue to experience issues:
1. Check the browser console for detailed error messages
2. Verify your Firebase project configuration
3. Ensure your network allows Firebase connections
4. Try the setup from a different device/network

The application includes comprehensive error handling and retry logic to handle temporary connection issues automatically.
