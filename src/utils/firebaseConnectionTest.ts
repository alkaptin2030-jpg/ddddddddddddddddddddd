import { db, auth } from '../firebase';
import { collection, getDocs, doc, getDoc, addDoc } from 'firebase/firestore';

export const testFirebaseConnection = async () => {
  console.log('🔧 بدء اختبار الاتصال بـ Firebase...');
  
  try {
    // اختبار 1: فحص تكوين Firebase
    console.log('📋 تكوين Firebase:');
    console.log('- Project ID:', import.meta.env.VITE_FIREBASE_PROJECT_ID);
    console.log('- Auth Domain:', import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
    console.log('- Use Emulators:', import.meta.env.VITE_USE_EMULATORS);
    console.log('- Database instance:', db.app.options.projectId);
    
    // اختبار 2: فحص حالة المصادقة
    console.log('🔐 فحص حالة المصادقة...');
    console.log('- Current User:', auth.currentUser?.uid || 'غير مسجل دخول');
    
    // اختبار 3: محاولة قراءة بسيطة مع timeout
    console.log('📚 محاولة الاتصال بـ Firestore مع timeout...');
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('انتهت مهلة الاتصال (10 ثوانٍ)')), 10000);
    });
    
    const firestorePromise = (async () => {
      // محاولة قراءة مجموعة المستخدمين مع limit
      console.log('📊 محاولة قراءة مجموعة المستخدمين...');
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      return usersSnapshot;
    })();
    
    const usersSnapshot = await Promise.race([firestorePromise, timeoutPromise]) as any;
    
    console.log('✅ نجح الاتصال بـ Firestore');
    console.log(`📊 عدد المستخدمين: ${usersSnapshot.size}`);
    
    // عرض بعض بيانات المستخدمين
    if (usersSnapshot.size > 0) {
      console.log('👥 أول 3 مستخدمين:');
      let count = 0;
      usersSnapshot.forEach((doc: any) => {
        if (count < 3) {
          console.log(`- ${doc.id}:`, doc.data());
          count++;
        }
      });
    }
    
    return {
      success: true,
      usersCount: usersSnapshot.size
    };
    
  } catch (error: any) {
    console.error('❌ خطأ في الاتصال بـ Firebase:', error);
    console.error('📝 تفاصيل الخطأ:', {
      name: error.name,
      code: error.code,
      message: error.message,
      stack: error.stack?.substring(0, 500) + '...'
    });
    
    // فحص نوع الخطأ
    if (error.code === 'permission-denied') {
      console.error('🚫 خطأ في الصلاحيات - تحقق من قواعد Firestore');
    } else if (error.code === 'unavailable') {
      console.error('🌐 خطأ في الشبكة - تحقق من الاتصال بالإنترنت');
    } else if (error.message.includes('timeout')) {
      console.error('⏰ انتهت مهلة الاتصال - قد تكون هناك مشكلة في الشبكة');
    }
    
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }
};

// اختبار سريع للمصادقة
export const testAuth = async () => {
  console.log('🔐 اختبار المصادقة...');
  
  try {
    // فحص حالة المصادقة الحالية
    const user = auth.currentUser;
    if (user) {
      console.log('✅ المستخدم مسجل دخول:', user.uid);
      console.log('📧 البريد الإلكتروني:', user.email);
      return { authenticated: true, userId: user.uid, email: user.email };
    } else {
      console.log('⚠️ المستخدم غير مسجل دخول');
      console.log('💡 نصيحة: قم بتسجيل الدخول أولاً لاختبار إرسال الإشعارات');
      return { authenticated: false };
    }
  } catch (error: any) {
    console.error('❌ خطأ في فحص المصادقة:', error);
    return { authenticated: false, error: error.message };
  }
};

// اختبار شبكة بسيط
export const testNetworkConnection = async () => {
  console.log('🌐 اختبار الاتصال بالشبكة...');
  
  try {
    const response = await fetch('https://www.google.com', { 
      method: 'HEAD',
      mode: 'no-cors'
    });
    console.log('✅ الاتصال بالإنترنت يعمل');
    return { networkOk: true };
  } catch (error) {
    console.error('❌ مشكلة في الاتصال بالإنترنت:', error);
    return { networkOk: false, error };
  }
};