// ملف اختبار تسجيل الدخول
// انسخ والصق هذا الكود في كونسول المتصفح (F12 > Console)

// بيانات المستخدم
const email = 'alkaptin7878@mail.ru';
const password = '01123456';

console.log('🔍 بدء اختبار تسجيل الدخول...');
console.log('📧 البريد الإلكتروني:', email);
console.log('🔑 كلمة المرور:', password);

// فحص حالة Firebase
console.log('\n=== فحص إعدادات Firebase ===');
try {
  // تحقق من وجود Firebase
  if (typeof firebase !== 'undefined') {
    console.log('✅ Firebase SDK محمل');
    console.log('🔧 إعدادات Firebase:', firebase.app().options);
  } else {
    console.log('❌ Firebase SDK غير محمل');
  }
  
  // فحص Auth
  if (typeof auth !== 'undefined') {
    console.log('✅ Firebase Auth متاح');
    console.log('👤 المستخدم الحالي:', auth.currentUser);
  } else {
    console.log('❌ Firebase Auth غير متاح');
  }
} catch (error) {
  console.error('❌ خطأ في فحص Firebase:', error);
}

// فحص الاتصال بالإنترنت
console.log('\n=== فحص الاتصال ===');
console.log('🌐 حالة الاتصال:', navigator.onLine ? 'متصل' : 'غير متصل');

// اختبار تسجيل الدخول
console.log('\n=== اختبار تسجيل الدخول ===');

// الطريقة الأولى: استخدام Firebase Auth مباشرة
if (typeof signInWithEmailAndPassword !== 'undefined' && typeof auth !== 'undefined') {
  console.log('🔄 محاولة تسجيل الدخول...');
  
  signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      console.log('✅ تم تسجيل الدخول بنجاح!');
      console.log('👤 بيانات المستخدم:', userCredential.user);
      console.log('🆔 UID:', userCredential.user.uid);
      console.log('📧 البريد:', userCredential.user.email);
      console.log('✅ البريد مؤكد:', userCredential.user.emailVerified);
    })
    .catch((error) => {
      console.error('❌ فشل تسجيل الدخول!');
      console.error('🔴 رمز الخطأ:', error.code);
      console.error('📝 رسالة الخطأ:', error.message);
      
      // رسائل خطأ مترجمة
      const errorMessages = {
        'auth/user-not-found': 'المستخدم غير موجود - جرب إنشاء حساب جديد',
        'auth/wrong-password': 'كلمة المرور خاطئة',
        'auth/invalid-email': 'البريد الإلكتروني غير صحيح',
        'auth/too-many-requests': 'محاولات كثيرة - انتظر قليلاً',
        'auth/network-request-failed': 'مشكلة في الشبكة - تحقق من الاتصال',
        'auth/invalid-credential': 'بيانات الدخول غير صحيحة'
      };
      
      const arabicMessage = errorMessages[error.code] || 'خطأ غير معروف';
      console.error('🔍 الترجمة:', arabicMessage);
    });
} else {
  console.error('❌ Firebase Auth غير متاح - تحقق من تحميل المكتبات');
}

// اختبار إنشاء حساب جديد (في حالة عدم وجود المستخدم)
console.log('\n=== اختبار إنشاء حساب جديد ===');
if (typeof createUserWithEmailAndPassword !== 'undefined' && typeof auth !== 'undefined') {
  console.log('ℹ️ لإنشاء حساب جديد، اكتب الكود التالي:');
  console.log(`createUserWithEmailAndPassword(auth, '${email}', '${password}')
    .then(user => console.log('✅ تم إنشاء الحساب:', user))
    .catch(error => console.error('❌ خطأ في إنشاء الحساب:', error));`);
}

// معلومات إضافية للتشخيص
console.log('\n=== معلومات إضافية ===');
console.log('🌍 URL الحالي:', window.location.href);
console.log('🕒 الوقت:', new Date().toLocaleString('ar-EG'));
console.log('🖥️ المتصفح:', navigator.userAgent);

console.log('\n=== تعليمات ===');
console.log('1. إذا ظهر خطأ "user-not-found"، جرب إنشاء حساب جديد');
console.log('2. إذا ظهر خطأ "network-request-failed"، تحقق من إعدادات Firebase');
console.log('3. إذا ظهر خطأ "invalid-credential"، تحقق من البريد وكلمة المرور');
console.log('4. تأكد من أن Firebase Console يحتوي على المستخدم');
console.log('5. تأكد من تفعيل Email/Password في Authentication Methods');

console.log('\n🔧 للمساعدة الإضافية، راجع ملف LOGIN_TROUBLESHOOTING_COMPLETE.md');