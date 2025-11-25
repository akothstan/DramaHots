const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, Timestamp } = require('firebase/firestore');

// Your Firebase config (replace with your actual config)
const firebaseConfig = {
  apiKey: "AIzaSyAC8DOazWtrPisjIyHNw668G6bPNFwFShA",
  authDomain: "hotstreami.firebaseapp.com",
  projectId: "hotstreami",
  storageBucket: "hotstreami.firebasestorage.app",
  messagingSenderId: "744927468540",
  appId: "1:744927468540:web:a95decaa8907d70328b079",
  measurementId: "G-RBMRDD4GCX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function addAdminToFirestore() {
  try {
    // Replace these with your actual values
    const adminData = {
      uid: 'YOUR_FIREBASE_USER_UID', // Get this from Firebase Console > Authentication > Users
      email: 'your-email@example.com',
      displayName: 'Your Name',
      role: 'admin',
      permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
      createdAt: Timestamp.now(),
      lastLoginAt: Timestamp.now(),
      isActive: true
    };

    // Add to admins collection using the Firebase Auth UID as document ID
    await setDoc(doc(db, 'admins', adminData.uid), adminData);
    
    console.log('✅ Admin user successfully added to Firestore!');
    console.log('Email:', adminData.email);
    console.log('UID:', adminData.uid);
    console.log('You can now login to the admin panel at /admin/login');
    
  } catch (error) {
    console.error('❌ Error adding admin user:', error);
  }
}

addAdminToFirestore();
