// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, connectAuthEmulator, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, enableNetwork, disableNetwork } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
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

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Configure authentication persistence BEFORE any auth operations
if (typeof window !== 'undefined') {
  // Set persistence to LOCAL to maintain auth state across browser sessions
  setPersistence(auth, browserLocalPersistence).then(() => {
    console.log('✅ Firebase auth persistence set to LOCAL');
  }).catch((error) => {
    console.error('❌ Failed to set auth persistence:', error);
  });
}

// Enable offline persistence for Firestore
if (typeof window !== 'undefined') {
  // Enable offline persistence
  try {
    // This helps with connection issues
    enableNetwork(db).catch((error) => {
      console.warn('Failed to enable network:', error);
    });
  } catch (error) {
    console.warn('Error setting up Firestore persistence:', error);
  }
}

// Initialize Analytics only if supported (for client-side)
let analytics;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  }).catch((error) => {
    console.warn('Analytics not supported:', error);
  });
}

// Connection status helpers
export const enableFirestoreNetwork = () => enableNetwork(db);
export const disableFirestoreNetwork = () => disableNetwork(db);

export { analytics };
export default app;
