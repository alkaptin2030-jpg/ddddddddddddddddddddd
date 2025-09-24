import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, collection } from 'firebase/firestore';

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
    
    // بيانات المستخدم التجريبي
    const email = 'testuser@example.com';
    const password = '123456';
    const fullName = 'مستخدم تجريبي';
    const phone = '01234567890';
    
    // إنشاء المستخدم في Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('تم إنشاء المستخدم في Auth:', user.uid);
    
    // إضافة بيانات المستخدم إلى مجموعة users (للوحة الإدارة)
    await setDoc(doc(db, 'users', user.uid), {
      email: email,
      displayName: fullName,
      phone: phone,
      isActive: true, // تفعيل المستخدم مباشرة
      createdAt: new Date(),
      lastLogin: null
    });
    
    console.log('تم إضافة المستخدم إلى مجموعة users');
    
    // إضافة profile المستخدم
    await setDoc(doc(db, 'profiles', user.uid), {
      userId: user.uid,
      shopId: 'default-shop',
      role: 'user',
      fullName: fullName,
      phone: phone,
      shopName: null,
      approved: true, // موافقة مباشرة للاختبار
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    console.log('تم إضافة profile المستخدم');
    
    // إنشاء محفظة افتراضية للمستخدم
    const walletRef = doc(collection(db, 'wallets'));
    await setDoc(walletRef, {
      userId: user.uid,
      name: 'المحفظة الرئيسية',
      balance: 1000, // رصيد ابتدائي للاختبار
      currency: 'EGP',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    console.log('تم إنشاء محفظة افتراضية');
    
    console.log('✅ تم إنشاء المستخدم التجريبي بنجاح!');
    console.log('بيانات الدخول:');
    console.log('البريد الإلكتروني:', email);
    console.log('كلمة المرور:', password);
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء المستخدم:', error);
  }
}

createTestUser();