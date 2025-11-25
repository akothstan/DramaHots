/**
 * Seed Firestore Data Script
 * This script can be used to seed initial data into Firestore
 * Usage: node scripts/seed-firestore-data.js
 */

const { initializeApp } = require('firebase/app');
const { getFirestore, collection, doc, setDoc, Timestamp } = require('firebase/firestore');

// Firebase configuration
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

// Sample data to seed
const sampleData = {
  admins: [
    {
      uid: 'admin_rahapremium_001',
      email: 'admin@rahapremium.com',
      displayName: 'Administrator',
      role: 'admin',
      permissions: ['manage_content', 'manage_users', 'view_analytics', 'manage_subscriptions'],
      createdAt: Timestamp.now(),
      lastLoginAt: Timestamp.now(),
      isActive: true
    }
  ],
  users: [
    {
      uid: 'user_test_001',
      phoneNumber: '+255712345678',
      displayName: 'Test User',
      username: 'testuser',
      isBlocked: false,
      isAdult: false,
      createdAt: Timestamp.now(),
      lastLoginAt: Timestamp.now(),
      subscription: null,
      subscriptionHistory: [],
      paymentHistory: []
    }
  ],
  movies: [
    {
      title: 'Sample Movie',
      description: 'This is a sample movie for testing',
      googleDriveUrl: '',
      thumbnailUrl: '',
      duration: 120,
      releaseDate: Timestamp.now(),
      genre: ['Drama'],
      language: 'sw',
      quality: ['HD'],
      requiredPackages: ['ALMASI'],
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      views: 0,
      isActive: true,
      isAdult: false,
      rating: 0,
      cast: [],
      director: ''
    }
  ]
};

async function seedData() {
  try {
    console.log('🌱 Starting Firestore data seeding...\n');

    // Seed admins
    console.log('Seeding admins...');
    for (const admin of sampleData.admins) {
      await setDoc(doc(db, 'admins', admin.uid), admin);
      console.log(`  ✅ Created admin: ${admin.email}`);
    }

    // Seed users
    console.log('\nSeeding users...');
    for (const user of sampleData.users) {
      await setDoc(doc(db, 'users', user.uid), user);
      console.log(`  ✅ Created user: ${user.username}`);
    }

    // Seed movies
    console.log('\nSeeding movies...');
    for (const movie of sampleData.movies) {
      const movieRef = doc(collection(db, 'movies'));
      await setDoc(movieRef, { ...movie, id: movieRef.id });
      console.log(`  ✅ Created movie: ${movie.title}`);
    }

    console.log('\n✅ Data seeding completed successfully!');
    console.log('\nNote: This script only seeds sample data.');
    console.log('For production data, use Firebase export/import commands.');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

// Run the seeding
seedData().then(() => {
  console.log('\n✨ Done!');
  process.exit(0);
}).catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

