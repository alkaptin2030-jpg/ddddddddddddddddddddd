// إنشاء مستخدم مدير جديد
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBRYf_nDTQC-wzWZWjFyWjUKKWc5UHOe-I",
  authDomain: "voda-45a7f.firebaseapp.com",
  projectId: "voda-45a7f",
  storageBucket: "voda-45a7f.firebasestorage.app",
  messagingSenderId: "522881129909",
  appId: "1:522881129909:web:19e0984be3f2e73533cdfc"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function createNewAdmin() {
  console.log('👨‍💼 إنشاء مستخدم مدير جديد...');
  
  const adminEmail = 'admin@test.com';
  const adminPassword = 'admin123456';
  
  try {
    // إنشاء المستخدم
    const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
    const user = userCredential.user;
    
    console.log('✅ تم إنشاء المستخدم بنجاح:', user.uid);
    
    // إنشاء profile للمدير
    await setDoc(doc(db, 'profiles', user.uid), {
      userId: user.uid,
      email: adminEmail,
      role: 'admin',
      fullName: 'مدير النظام',
      phone: '123456789',
      shopId: 'admin-shop',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('✅ تم إنشاء profile المدير');
    
    // إنشاء shop للمدير
    await setDoc(doc(db, 'shops', 'admin-shop'), {
      id: 'admin-shop',
      name: 'متجر الإدارة',
      ownerId: user.uid,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('✅ تم إنشاء متجر المدير');
    
    console.log('🎉 تم إنشاء المدير بنجاح!');
    console.log('📧 البريد الإلكتروني:', adminEmail);
    console.log('🔑 كلمة المرور:', adminPassword);
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء المدير:', error);
    
    if (error.code === 'auth/email-already-in-use') {
      console.log('ℹ️ المستخدم موجود بالفعل');
      console.log('📧 البريد الإلكتروني:', adminEmail);
      console.log('🔑 كلمة المرور:', adminPassword);
    }
  }
}

createNewAdmin();