# حل مشكلة خطأ المصادقة - "يرجى تسجيل الدخول أولاً"

## التشخيص السريع

### 1. فحص حالة تسجيل الدخول

**افتح كونسول المتصفح (F12) واكتب:**
```javascript
// فحص المستخدم الحالي
console.log('Current User:', auth.currentUser);
console.log('User ID:', auth.currentUser?.uid);
console.log('User Email:', auth.currentUser?.email);
```

### 2. الحلول السريعة

#### الحل الأول: إعادة تسجيل الدخول
1. اضغط على زر "تسجيل الخروج" إذا كان متاحاً
2. انتقل إلى صفحة تسجيل الدخول: http://localhost:8081/auth
3. استخدم البيانات الافتراضية:
   - **البريد الإلكتروني:** admin@example.com
   - **كلمة المرور:** password123

#### الحل الثاني: مسح بيانات المتصفح
1. اضغط `Ctrl+Shift+Delete`
2. اختر "Cookies and other site data"
3. اختر "Cached images and files"
4. اضغط "Clear data"
5. أعد تحميل الصفحة

#### الحل الثالث: فحص Firebase Emulator
```bash
# في terminal جديد
cd d:\المشاريع\cashy-link-main
npm run firebase:emulators
```

### 3. فحص تفصيلي للمشكلة

#### فحص إعدادات Firebase:
```javascript
// في كونسول المتصفح
import { auth } from './src/firebase';
console.log('Firebase Auth Config:', {
  currentUser: auth.currentUser,
  app: auth.app,
  config: auth.config
});
```

#### فحص حالة الاتصال:
```javascript
// اختبار الاتصال بـ Firebase
import { connectAuthEmulator } from 'firebase/auth';
console.log('Auth Emulator Connected:', auth._delegate._config);
```

### 4. رسائل الخطأ الشائعة وحلولها

| رسالة الخطأ | السبب | الحل |
|-------------|--------|------|
| "المستخدم غير مسجل الدخول" | انتهت جلسة المصادقة | إعادة تسجيل الدخول |
| "permission-denied" | مشكلة في قواعد Firestore | فحص firestore.rules |
| "auth/network-request-failed" | مشكلة في الشبكة | فحص الاتصال بالإنترنت |
| "auth/user-not-found" | المستخدم غير موجود | إنشاء حساب جديد |

### 5. خطوات الطوارئ

إذا لم تنجح الحلول السابقة:

1. **إعادة تشغيل الخادم:**
   ```bash
   # أوقف الخادم بـ Ctrl+C ثم
   npm run dev
   ```

2. **إعادة تشغيل Firebase Emulators:**
   ```bash
   firebase emulators:start
   ```

3. **فحص ملف .env:**
   تأكد من وجود هذه المتغيرات:
   ```
   VITE_FIREBASE_PROJECT_ID=cashy-link
   VITE_FIREBASE_AUTH_DOMAIN=cashy-link.firebaseapp.com
   VITE_USE_FIREBASE_EMULATORS=true
   ```

### 6. اختبار سريع للمصادقة

```javascript
// في كونسول المتصفح - اختبار تسجيل دخول سريع
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from './src/firebase';

signInWithEmailAndPassword(auth, 'admin@example.com', 'password123')
  .then(result => {
    console.log('✅ تسجيل الدخول نجح:', result.user.uid);
  })
  .catch(error => {
    console.error('❌ فشل تسجيل الدخول:', error.message);
  });
```

### 7. معلومات للدعم الفني

عند طلب المساعدة، أرفق:
- رسائل الكونسول الكاملة
- حالة Firebase Emulators
- محتوى ملف .env (بدون كشف المفاتيح السرية)
- خطوات إعادة إنتاج المشكلة

---

**ملاحظة مهمة:** تأكد من تشغيل Firebase Emulators قبل استخدام التطبيق في بيئة التطوير.