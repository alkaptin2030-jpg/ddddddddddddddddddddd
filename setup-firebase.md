# إعداد Firebase السريع

## 🚀 **الطريقة الأسرع (5 دقائق):**

### 1. **اذهب إلى Firebase Console:**
https://console.firebase.google.com

### 2. **اختر مشروعك:**
- اختر مشروع `voda-45a7f`

### 3. **اذهب إلى Firestore Database:**
- اضغط على "Firestore Database" في القائمة الجانبية

### 4. **اذهب إلى Rules:**
- اضغط على تبويب "Rules"

### 5. **استبدل القواعد الحالية بهذا:**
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

### 6. **اضغط "Publish":**
- اضغط على زر "Publish" لحفظ القواعد

### 7. **اذهب إلى Authentication:**
- اضغط على "Authentication" في القائمة الجانبية

### 8. **اذهب إلى Sign-in method:**
- اضغط على تبويب "Sign-in method"

### 9. **فعّل Email/Password:**
- اضغط على "Email/Password"
- فعّل "Enable"
- اضغط "Save"

## ✅ **الآن جرب التطبيق:**
1. اذهب إلى: http://localhost:8082/
2. اضغط "تسجيل تاجر جديد"
3. أنشئ حساب جديد
4. سجل دخول

## 🎯 **إذا لم يعمل:**
1. تأكد من أنك نشرت القواعد
2. تأكد من تفعيل Email/Password
3. أعد تشغيل التطبيق

## ⚠️ **تحذير:**
هذه القواعد غير آمنة للإنتاج! استخدمها فقط للتطوير.

