const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, Timestamp } = require('firebase/firestore');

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

async function addAdminUser() {
  try {
    const adminUser = {
      uid: 'admin_rahapremium_001',
      email: 'admin@rahapremium.com',
      displayName: 'HotStream Administrator',
      role: 'admin',
      permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
      createdAt: Timestamp.now(),
      lastLoginAt: Timestamp.now(),
      isActive: true
    };

    // Add to admin_users collection
    const docRef = await addDoc(collection(db, 'admin_users'), adminUser);
    console.log('Admin user added with ID: ', docRef.id);
    
    console.log('✅ Admin user successfully added to Firebase!');
    console.log('Email: admin@rahapremium.com');
    console.log('You can now login to the admin panel.');
    
  } catch (error) {
    console.error('❌ Error adding admin user:', error);
  }
}

addAdminUser();
