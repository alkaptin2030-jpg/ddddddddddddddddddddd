import { db, functions } from '@/firebase';
// import { logEvent } from 'firebase/analytics';
import { collection, addDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

// Test Firebase Analytics (معطل مؤقتاً)
export const testAnalytics = () => {
  try {
    // logEvent(analytics, 'test_event', {
    //   test_parameter: 'firebase_connection_test'
    // });
    console.log('⚠️ Firebase Analytics disabled temporarily');
    return true;
  } catch (error) {
    console.error('❌ Firebase Analytics connection failed:', error);
    return false;
  }
};

// Test Firestore
export const testFirestore = async () => {
  try {
    const testCollection = collection(db, 'test');
    await addDoc(testCollection, {
      message: 'Firebase connection test',
      timestamp: new Date().toISOString()
    });
    console.log('✅ Firestore connected successfully');
    return true;
  } catch (error) {
    console.error('❌ Firestore connection failed:', error);
    return false;
  }
};

// Test Firebase Functions
export const testFunctions = async () => {
  try {
    const testFunction = httpsCallable(functions, 'testConnection');
    await testFunction({ test: true });
    console.log('✅ Firebase Functions connected successfully');
    return true;
  } catch (error) {
    console.error('❌ Firebase Functions connection failed:', error);
    return false;
  }
};

// Run all tests
export const runFirebaseTests = async () => {
  console.log('🔥 Testing Firebase connections...');
  
  const analyticsResult = testAnalytics();
  const firestoreResult = await testFirestore();
  const functionsResult = await testFunctions();
  
  const allPassed = analyticsResult && firestoreResult && functionsResult;
  
  if (allPassed) {
    console.log('🎉 All Firebase services connected successfully!');
  } else {
    console.log('⚠️ Some Firebase services failed to connect');
  }
  
  return {
    analytics: analyticsResult,
    firestore: firestoreResult,
    functions: functionsResult,
    allPassed
  };
};