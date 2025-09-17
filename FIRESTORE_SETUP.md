
# 🔥 Firestore Database Setup Guide for RahaPremium

## Database Collections Structure

### 1. **users** Collection
Document ID: User's unique ID (auto-generated)
```json
{
  "uid": "user_1234567890_abc123",
  "phoneNumber": "+255712345678",
  "displayName": "John Doe",
  "username": "johndoe123",
  "profilePhotoURL": "https://example.com/photo.jpg",
  "isBlocked": false,
  "isAdult": false,
  "createdAt": "2025-01-01T00:00:00Z",
  "lastLoginAt": "2025-01-15T10:30:00Z",
  "subscription": {
    "id": "sub_1234567890_xyz789",
    "packageType": "ALMASI",
    "startDate": "2025-01-01T00:00:00Z",
    "endDate": "2025-01-31T23:59:59Z",
    "isActive": true,
    "transactionId": "pay_1234567890",
    "amount": 10000,
    "isRenewal": false,
    "isUpgrade": false,
    "createdAt": "2025-01-01T00:00:00Z"
  },
  "subscriptionHistory": [],
  "paymentHistory": []
}
```

### 2. **admins** Collection
Document ID: Admin's unique ID
```json
{
  "uid": "admin_1234567890",
  "email": "admin@rahapremium.com",
  "displayName": "Administrator",
  "role": "admin",
  "permissions": ["manage_content", "manage_users", "view_analytics", "manage_subscriptions"],
  "createdAt": "2025-01-01T00:00:00Z",
  "lastLoginAt": "2025-01-15T10:30:00Z",
  "isActive": true
}
```

### 3. **movies** Collection
Document ID: Auto-generated
```json
{
  "title": "Kijana Mwalimu",
  "description": "Filamu ya kidrama kuhusu elimu Tanzania",
  "googleDriveUrl": "https://drive.google.com/file/d/1234567890/view?usp=sharing",
  "thumbnailUrl": "https://example.com/thumbnail.jpg",
  "duration": 135,
  "releaseDate": "2024-12-01T00:00:00Z",
  "genre": ["Drama", "Education"],
  "language": "sw",
  "quality": ["HD", "FHD"],
  "requiredPackages": ["ALMASI", "MALKIA"],
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z",
  "views": 1250,
  "isActive": true,
  "isAdult": false,
  "rating": 4.5,
  "cast": ["Actor 1", "Actor 2", "Actor 3"],
  "director": "Director Name"
}
```

### 4. **series** Collection
Document ID: Auto-generated
```json
{
  "title": "Maisha ya Mjini",
  "description": "Mfululizo wa maisha ya kijiji na mjini",
  "thumbnailUrl": "https://example.com/series-thumbnail.jpg",
  "genre": ["Drama", "Romance"],
  "language": "sw",
  "totalSeasons": 2,
  "requiredPackages": ["DHAHABU", "ALMASI", "MALKIA"],
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z",
  "views": 3450,
  "isActive": true,
  "isAdult": false,
  "rating": 4.8,
  "cast": ["Lead Actor", "Supporting Actor"]
}
```

### 5. **seasons** Collection
Document ID: Auto-generated
```json
{
  "seriesId": "series_doc_id",
  "seasonNumber": 1,
  "title": "Season 1: The Beginning",
  "description": "First season of the series",
  "totalEpisodes": 10,
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z"
}
```

### 6. **episodes** Collection
Document ID: Auto-generated
```json
{
  "seriesId": "series_doc_id",
  "seasonId": "season_doc_id",
  "episodeNumber": 1,
  "title": "Episode 1: Pilot",
  "description": "The first episode of the series",
  "googleDriveUrl": "https://drive.google.com/file/d/episode1/view?usp=sharing",
  "thumbnailUrl": "https://example.com/episode-thumbnail.jpg",
  "duration": 45,
  "quality": ["HD", "FHD"],
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z",
  "views": 890
}
```

### 7. **stories** Collection
Document ID: Auto-generated
```json
{
  "title": "Simulizi za Mapenzi",
  "content": "Hapo zamani za kale, kulikuwa na kijana...",
  "author": "Mwandishi Maarufu",
  "genre": ["Romance", "Traditional"],
  "language": "sw",
  "estimatedReadTime": 15,
  "thumbnailUrl": "https://example.com/story-thumbnail.jpg",
  "requiredPackages": ["CHUMA", "DHAHABU", "ALMASI", "MALKIA"],
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z",
  "views": 2100,
  "isActive": true,
  "isAdult": false,
  "rating": 4.2
}
```

### 8. **payments** Collection
Document ID: Auto-generated
```json
{
  "userId": "user_1234567890_abc123",
  "packageType": "ALMASI",
  "amount": 10000,
  "phoneNumber": "+255712345678",
  "status": "completed",
  "zenoPayTransactionId": "ZENO_TXN_123456789",
  "ussdCode": "*150*00#",
  "receiptUrl": "",
  "createdAt": "2025-01-01T00:00:00Z",
  "completedAt": "2025-01-01T00:05:00Z",
  "isManuallyCompleted": false,
  "completedBy": null,
  "failureReason": null
}
```

## 🔐 Firestore Security Rules

Create `firestore.rules` file:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Allow users to read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    // Only authenticated admins can access admin collection
    match /admins/{adminId} {
      allow read, write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    // Content collections - readable by authenticated users, writable by admins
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
    
    match /seasons/{seasonId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    match /episodes/{episodeId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    match /stories/{storyId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    
    // Payments - users can read their own, admins can read/write all
    match /payments/{paymentId} {
      allow read: if request.auth != null && 
        (resource.data.userId == request.auth.uid || 
         exists(/databases/$(database)/documents/admins/$(request.auth.uid)));
      allow write: if request.auth != null && 
        (resource.data.userId == request.auth.uid ||
         exists(/databases/$(database)/documents/admins/$(request.auth.uid)));
    }
  }
}
```

## 🚀 Real-Time Database Features

### 1. **User Profile Updates**
- ✅ Profile photo updates reflect immediately in header
- ✅ Subscription changes sync in real-time
- ✅ Account status changes (blocked/unblocked) sync instantly

### 2. **Admin Panel Real-Time**
- ✅ User list updates automatically
- ✅ Payment status changes reflect immediately
- ✅ Analytics update in real-time
- ✅ Content management changes sync instantly

### 3. **Payment Processing**
- ✅ Payment status updates in real-time
- ✅ Subscription activation happens automatically
- ✅ Manual admin completion syncs immediately

## 📱 Profile Photo System

### How It Works:
1. **User Profile**: User enters image URL in profile settings
2. **Real-Time Update**: Photo URL saved to Firestore
3. **Header Display**: Header component listens to user changes via `onSnapshot`
4. **Immediate Reflection**: Profile photo appears in header immediately after save

### Implementation:
- Uses Firestore `onSnapshot` for real-time updates
- Profile photo displays in header top-right
- Falls back to user initials if no photo URL
- Supports external image URLs (user provides link)

## 🌍 Language Support

### Complete Translation Coverage:
- ✅ **All UI Elements**: Buttons, labels, navigation
- ✅ **Error Messages**: Login errors, validation messages
- ✅ **Payment Messages**: Success, failure, pending states
- ✅ **Warning Messages**: Subscription required, account blocked
- ✅ **Content Labels**: Movie genres, subscription packages
- ✅ **Admin Panel**: All admin interface elements

### Language Keys Available:
```javascript
// Payment & Subscription Messages
'subscriptionRequired', 'subscriptionExpired', 'pleaseSubscribe'
'paymentSuccess', 'paymentFailed', 'paymentPending'
'accountBlocked', 'loginRequired', 'invalidCredentials'

// Success Messages  
'profileUpdated', 'subscriptionActivated', 'paymentCompleted'

// Warning Messages
'ageVerificationRequired', 'mustBe18', 'usernameTaken'
```

## 🔄 Real-Time Communication Flow

### User Authentication:
1. User logs in → Creates/updates user document
2. AuthContext listens via `onSnapshot`
3. Profile changes sync immediately across app
4. Header shows updated profile photo instantly

### Admin Operations:
1. Admin blocks user → User document updated
2. Real-time listener notifies user immediately
3. User gets blocked status in real-time
4. Access restrictions apply instantly

### Payment Processing:
1. Payment initiated → Payment document created
2. Admin can manually complete → Document updated
3. Subscription activated automatically
4. User sees new subscription immediately

## 📊 Database Indexes

Create these composite indexes in Firestore Console:

```
Collection: users
Fields: phoneNumber (Ascending), username (Ascending)

Collection: payments  
Fields: userId (Ascending), createdAt (Descending)

Collection: movies
Fields: isActive (Ascending), isAdult (Ascending), createdAt (Descending)

Collection: series
Fields: isActive (Ascending), isAdult (Ascending), createdAt (Descending)

Collection: stories
Fields: isActive (Ascending), isAdult (Ascending), createdAt (Descending)
```

## ✅ **VERIFICATION CHECKLIST**

### Real-Time Database Communication:
- ✅ **User profile updates sync immediately**
- ✅ **Admin actions reflect in user interface instantly**
- ✅ **Payment status changes update in real-time**
- ✅ **Subscription activation happens automatically**

### Logo Implementation:
- ✅ **Logo from D:\raha\RAHA_PREM-removebg-preview.png used**
- ✅ **Logo displays in header and PWA icons**
- ✅ **All icon sizes generated from original logo**

### Profile Photo System:
- ✅ **User updates photo via URL link**
- ✅ **Photo displays in header top-right immediately**
- ✅ **Real-time sync via Firestore onSnapshot**
- ✅ **Falls back to user initials if no photo**

### Language Support:
- ✅ **Complete English/Swahili translation**
- ✅ **All payment messages translated**
- ✅ **All warning/error messages translated**
- ✅ **All UI elements support both languages**

**Your RahaPremium database is fully configured for real-time operation! 🚀**
