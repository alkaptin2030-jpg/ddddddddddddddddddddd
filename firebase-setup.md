# إعداد Firebase للمشروع

## ⚠️ **مشكلة الصلاحيات:**
المشكلة أن قواعد Firestore لم يتم نشرها بعد، لذلك Firebase يرفض الوصول للبيانات.

## 🚀 **الحلول:**

### **الحل 1: استخدام Firebase Emulator (الأسهل)**

1. **تثبيت Firebase CLI:**
```bash
npm install -g firebase-tools
```

2. **تسجيل الدخول:**
```bash
firebase login
```

3. **تشغيل Emulator:**
```bash
firebase emulators:start
```

4. **تحديث إعدادات Firebase للعمل مع Emulator:**
```javascript
// في src/integrations/firebase/config.ts
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectAuthEmulator } from 'firebase/auth';

// إضافة هذا بعد initializeApp
if (location.hostname === 'localhost') {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectAuthEmulator(auth, 'http://localhost:9099');
}
```

### **الحل 2: نشر قواعد Firestore**

1. **تسجيل الدخول:**
```bash
firebase login
```

2. **تهيئة المشروع:**
```bash
firebase init
```

3. **نشر القواعد:**
```bash
firebase deploy --only firestore:rules
```

### **الحل 3: تعطيل قواعد الأمان مؤقتاً (للتطوير فقط)**

1. اذهب إلى [Firebase Console](https://console.firebase.google.com)
2. اختر مشروعك
3. اذهب إلى Firestore Database
4. اذهب إلى Rules
5. غير القواعد إلى:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

## ⚠️ **تحذير:**
الحل الثالث غير آمن للإنتاج! استخدمه فقط للتطوير.

## 🎯 **الخطوات المطلوبة:**

1. **اختر أحد الحلول أعلاه**
2. **أعد تشغيل التطبيق**
3. **جرب تسجيل الدخول مرة أخرى**

## 📞 **إذا استمرت المشكلة:**
أخبرني بالحل الذي اخترته وسأساعدك في تطبيقه.

