import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, updatePassword, sendPasswordResetEmail } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';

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
const db = getFirestore(app);

const adminEmail = 'alkaptin7878@mail.ru';
const newPassword = 'Admin123456!';

async function resetAdminPassword() {
  try {
    console.log('🔄 إرسال رابط إعادة تعيين كلمة المرور...');
    
    // إرسال رابط إعادة تعيين كلمة المرور
    await sendPasswordResetEmail(auth, adminEmail);
    console.log('✅ تم إرسال رابط إعادة تعيين كلمة المرور إلى:', adminEmail);
    console.log('📧 تحقق من البريد الإلكتروني واتبع الرابط لإعادة تعيين كلمة المرور');
    
    // إنشاء/تحديث بيانات المدير في Firestore
    console.log('📝 تحديث بيانات المدير في قاعدة البيانات...');
    
    const adminDocRef = doc(db, 'users', 'admin-user');
    await setDoc(adminDocRef, {
      email: adminEmail,
      displayName: 'المدير الرئيسي',
      phone: null,
      shopName: null,
      isActive: true,
      role: 'admin',
      createdAt: new Date(),
      lastLogin: new Date(),
      updatedAt: new Date()
    }, { merge: true });
    
    console.log('✅ تم تحديث بيانات المدير في قاعدة البيانات');
    
    console.log('\n🎯 الخطوات التالية:');
    console.log('1. تحقق من البريد الإلكتروني:', adminEmail);
    console.log('2. اضغط على رابط إعادة تعيين كلمة المرور');
    console.log('3. اختر كلمة مرور جديدة قوية');
    console.log('4. سجل دخول بالبيانات الجديدة');
    
  } catch (error) {
    console.error('❌ خطأ في إعادة تعيين كلمة المرور:', error);
    
    if (error.code === 'auth/user-not-found') {
      console.log('المستخدم غير موجود، سيتم إنشاؤه...');
      // يمكن إضافة منطق إنشاء المستخدم هنا
    }
  }
}

resetAdminPassword();