import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBRYf_nDTQC-wzWZWjFyWjUKKWc5UHOe-I",
  authDomain: "voda-45a7f.firebaseapp.com",
  projectId: "voda-45a7f",
  storageBucket: "voda-45a7f.firebasestorage.app",
  messagingSenderId: "522881129909",
  appId: "1:522881129909:web:19e0984be3f2e73533cdfc",
  measurementId: "G-31XWYDVG3Y"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const adminEmail = 'alkaptin7878@mail.ru';
const passwords = ['123456', 'admin123', 'Admin123456!', 'password', '123456789'];

async function tryLogin() {
  console.log('🔍 محاولة تسجيل الدخول بكلمات مرور مختلفة...');
  
  for (const password of passwords) {
    try {
      console.log(`🔑 محاولة كلمة المرور: ${password}`);
      const userCredential = await signInWithEmailAndPassword(auth, adminEmail, password);
      console.log('✅ نجح تسجيل الدخول!');
      console.log('👤 معرف المستخدم:', userCredential.user.uid);
      console.log('📧 البريد الإلكتروني:', userCredential.user.email);
      console.log('🎯 كلمة المرور الصحيحة:', password);
      return;
    } catch (error) {
      console.log(`❌ فشل مع كلمة المرور: ${password} - ${error.code}`);
    }
  }
  
  console.log('\n🆕 محاولة إنشاء مستخدم جديد...');
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, 'Admin123456!');
    console.log('✅ تم إنشاء المستخدم بنجاح!');
    console.log('👤 معرف المستخدم:', userCredential.user.uid);
    console.log('📧 البريد الإلكتروني:', userCredential.user.email);
    console.log('🔑 كلمة المرور: Admin123456!');
  } catch (error) {
    console.log('❌ فشل في إنشاء المستخدم:', error.code);
    
    if (error.code === 'auth/email-already-in-use') {
      console.log('\n💡 المستخدم موجود بالفعل. جرب كلمات المرور التالية:');
      console.log('- 123456');
      console.log('- admin123');
      console.log('- Admin123456!');
      console.log('- password');
      console.log('- 123456789');
    }
  }
}

tryLogin();