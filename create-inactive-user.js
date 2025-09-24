// إنشاء مستخدم غير مفعل لاختبار رسالة التفعيل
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

async function createInactiveUser() {
  try {
    console.log('إنشاء مستخدم غير مفعل...');
    
    const testEmail = 'inactive@example.com';
    const testPassword = 'test123456';
    
    // إنشاء مستخدم في Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      testEmail, 
      testPassword
    );
    
    const user = userCredential.user;
    console.log('تم إنشاء المستخدم في Firebase Auth:', user.uid);
    
    // إضافة بيانات المستخدم إلى Firestore (غير مفعل)
    await setDoc(doc(db, 'users', user.uid), {
      email: user.email,
      displayName: 'مستخدم غير مفعل',
      phone: '+966501234568',
      shopName: 'متجر في انتظار التفعيل',
      isActive: false, // غير مفعل
      role: 'user',
      createdAt: serverTimestamp(),
      lastLogin: null,
      updatedAt: serverTimestamp()
    });
    
    console.log('✅ تم إنشاء المستخدم غير المفعل بنجاح!');
    console.log('📧 البريد الإلكتروني:', testEmail);
    console.log('🔑 كلمة المرور:', testPassword);
    console.log('🚫 حالة التفعيل: غير مفعل');
    
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('المستخدم موجود بالفعل!');
      console.log('📧 البريد الإلكتروني: inactive@example.com');
      console.log('🔑 كلمة المرور: test123456');
    } else {
      console.error('❌ خطأ في إنشاء المستخدم غير المفعل:', error);
    }
  }
}

createInactiveUser();