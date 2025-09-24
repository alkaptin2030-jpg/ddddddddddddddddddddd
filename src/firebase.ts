import { initializeApp, getApps } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "dummy-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "dummy-project.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "dummy-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "dummy-project.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:dummy",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-DUMMY"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Debug: Log Firebase initialization
console.log('🔥 Firebase initialized with config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain
});

// Add error handling for Firestore
import { enableNetwork, disableNetwork } from "firebase/firestore";

// Handle Firestore connection errors
const handleFirestoreError = (error: any) => {
  console.error('🔥 Firestore connection error:', error);
  if (error.code === 'unavailable' || error.message?.includes('ERR_ABORTED')) {
    console.log('🔥 Attempting to reconnect to Firestore...');
    // Try to reconnect
    disableNetwork(db).then(() => {
      return enableNetwork(db);
    }).catch(reconnectError => {
      console.error('🔥 Failed to reconnect:', reconnectError);
    });
  }
};

// Listen for Firestore errors
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason?.message?.includes('firestore') || event.reason?.message?.includes('ERR_ABORTED')) {
    handleFirestoreError(event.reason);
    event.preventDefault(); // Prevent the error from being logged to console
  }
});
// غيّر الريجون لو غير us-central1
export const functions = getFunctions(app, "us-central1");
// Initialize Analytics (معطل مؤقتاً لتجنب أخطاء الشبكة)
// export const analytics = getAnalytics(app);
export const analytics = null;

// Connect to Firebase Emulators in development
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
  try {
    // Connect Auth emulator
    if (import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL) {
      connectAuthEmulator(auth, import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL);
    }
    
    // Connect Firestore emulator
    if (import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_HOST) {
      const [host, port] = import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_HOST.split(':');
      connectFirestoreEmulator(db, host, parseInt(port));
    }
    
    // Connect Functions emulator
    if (import.meta.env.VITE_FIREBASE_FUNCTIONS_EMULATOR_HOST) {
      const [host, port] = import.meta.env.VITE_FIREBASE_FUNCTIONS_EMULATOR_HOST.split(':');
      connectFunctionsEmulator(functions, host, parseInt(port));
    }
    
    console.log('Connected to Firebase Emulators successfully');
  } catch (error) {
    console.log('Firebase Emulators connection error (this is normal if already connected):', error);
  }
} else {
  console.log('Using Firebase Production Environment');
}

export default app;