# تحديث قواعد Firestore للسماح بعمل نظام الإشعارات

## المشكلة الحالية:
```
7 PERMISSION_DENIED: Missing or insufficient permissions.
```

## الحل السريع (5 دقائق):

### 1. اذهب إلى Firebase Console:
https://console.firebase.google.com

### 2. اختر مشروع `voda-45a7f`

### 3. اذهب إلى Firestore Database:
- اضغط على "Firestore Database" في القائمة الجانبية

### 4. اذهب إلى Rules:
- اضغط على تبويب "Rules"

### 5. استبدل القواعد الحالية بهذا:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // قواعد مؤقتة للتطوير - تسمح بالقراءة والكتابة للجميع
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

### 6. اضغط "Publish":
- اضغط على زر "Publish" لحفظ القواعد

## ✅ بعد تحديث القواعد:

1. **اختبر الاتصال:**
```bash
node test-notifications-simple.js
```

2. **افتح التطبيق:**
```
http://localhost:8081/
```

3. **سجل دخول كمدير:**
- البريد: `admin@test.com`
- كلمة المرور: `admin123456`

4. **اذهب إلى إدارة الإشعارات:**
- من القائمة الجانبية اختر "إدارة الإشعارات"

5. **أرسل إشعار تجريبي:**
- املأ النموذج وأرسل إشعار

## ⚠️ تحذير:
هذه القواعد غير آمنة للإنتاج! استخدمها فقط للتطوير والاختبار.

## 🔒 قواعد الإنتاج (للمستقبل):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // المصادقة مطلوبة
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
    
    // قواعد خاصة للإشعارات
    match /notifications/{notificationId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (resource == null || resource.data.sentBy == request.auth.uid);
    }
    
    // قواعد خاصة لإشعارات المستخدمين
    match /userNotifications/{userNotificationId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
    }
    
    // قواعد خاصة للملفات الشخصية
    match /profiles/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (request.auth.uid == userId || 
         get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin');
    }
  }
}
```

---

**بعد تطبيق هذه الخطوات، سيعمل نظام الإشعارات بشكل كامل! 🚀**