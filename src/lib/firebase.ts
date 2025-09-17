// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, connectAuthEmulator, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, enableNetwork, disableNetwork } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAxZPw0NSG5ACY1zT2_p-Q2q2lpL0lVdjg",
  authDomain: "rahapremiums.firebaseapp.com",
  databaseURL: "https://rahapremiums-default-rtdb.firebaseio.com",
  projectId: "rahapremiums",
  storageBucket: "rahapremiums.firebasestorage.app",
  messagingSenderId: "718846096607",
  appId: "1:718846096607:web:139bc91996cfacfe4ea56a",
  measurementId: "G-PPRWRPFT34"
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
