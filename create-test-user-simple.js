// إنشاء مستخدم تجريبي بسيط
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

// إعدادات Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBRYf_nDTQC-wzWZWjFyWjUKKWc5UHOe-I",
  authDomain: "voda-45a7f.firebaseapp.com",
  projectId: "voda-45a7f",
  storageBucket: "voda-45a7f.firebasestorage.app",
  messagingSenderId: "522881129909",
  appId: "1:522881129909:web:19e0984be3f2e73533cdfc"
};

// تهيئة Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function createTestUser() {
  try {
    console.log('إنشاء مستخدم تجريبي...');
    
    const testEmail = 'test@example.com';
    const testPassword = 'test123456';
    
    // إنشاء مستخدم في Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      testEmail, 
      testPassword
    );
    
    const user = userCredential.user;
    console.log('تم إنشاء المستخدم في Firebase Auth:', user.uid);
    
    // إضافة بيانات المستخدم إلى Firestore
    await setDoc(doc(db, 'users', user.uid), {
      email: user.email,
      displayName: 'مستخدم تجريبي',
      phone: '+966501234567',
      shopName: 'متجر تجريبي',
      isActive: true,
      role: 'user',
      createdAt: serverTimestamp(),
      lastLogin: null,
      updatedAt: serverTimestamp()
    });
    
    console.log('✅ تم إنشاء المستخدم التجريبي بنجاح!');
    console.log('البريد الإلكتروني:', testEmail);
    console.log('كلمة المرور:', testPassword);
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء المستخدم التجريبي:', error);
    
    if (error.code === 'auth/email-already-in-use') {
      console.log('المستخدم موجود بالفعل!');
    }
  }
}

createTestUser();