// إنشاء مستخدم مدير في Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

// إعدادات Firebase من .env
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

async function createAdminUser() {
  try {
    console.log('إنشاء مستخدم مدير...');
    
    // إنشاء مستخدم في Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(
      auth, 
      'alkaptin7878@mail.ru', 
      'admin123456'
    );
    
    const user = userCredential.user;
    console.log('تم إنشاء المستخدم في Firebase Auth:', user.uid);
    
    // إضافة بيانات المستخدم إلى Firestore باستخدام setDoc
    await setDoc(doc(db, 'users', user.uid), {
      email: user.email,
      displayName: 'المدير الرئيسي',
      phone: null,
      shopName: null,
      isActive: true,
      role: 'admin',
      createdAt: serverTimestamp(),
      lastLogin: null,
      updatedAt: serverTimestamp()
    });
    
    console.log('✅ تم إنشاء المستخدم المدير بنجاح!');
    console.log('البريد الإلكتروني:', user.email);
    console.log('كلمة المرور: admin123456');
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء المستخدم المدير:', error);
    
    // إذا كان المستخدم موجود بالفعل، فقط أضف البيانات إلى Firestore
     if (error.code === 'auth/email-already-in-use') {
       console.log('المستخدم موجود بالفعل، محاولة إضافة البيانات إلى Firestore...');
       try {
         // تسجيل الدخول للحصول على UID
         const userCredential = await signInWithEmailAndPassword(auth, 'alkaptin7878@mail.ru', 'admin123456');
         const user = userCredential.user;
        
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          displayName: 'المدير الرئيسي',
          phone: null,
          shopName: null,
          isActive: true,
          role: 'admin',
          createdAt: serverTimestamp(),
          lastLogin: serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });
        
        console.log('✅ تم تحديث بيانات المستخدم المدير بنجاح!');
      } catch (updateError) {
        console.error('❌ خطأ في تحديث بيانات المستخدم:', updateError);
      }
    }
  }
}

createAdminUser();