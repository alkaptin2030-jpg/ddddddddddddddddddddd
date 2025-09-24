# معلومات تشخيص المستخدم

## بيانات المستخدم الحالي:

**معرف المستخدم (UID):** `qi7bygVqqFOzG3Bg9mSWJvZWQdv2`
**البريد الإلكتروني:** `alkaptin7878@mail.ru`
**كلمة المرور:** `01123456`

## معلومات مهمة للتشخيص:

### 1. التحقق من حالة المصادقة
```javascript
// في كونسول المتصفح (F12)
console.log('Current User UID:', 'qi7bygVqqFOzG3Bg9mSWJvZWQdv2');
```

### 2. فحص بيانات المستخدم في Firebase
- معرف المستخدم: `qi7bygVqqFOzG3Bg9mSWJvZWQdv2`
- يجب أن يظهر هذا المعرف في Firebase Authentication
- يجب أن تكون هناك مجموعة في Firestore باسم `users/qi7bygVqqFOzG3Bg9mSWJvZWQdv2`

### 3. التحقق من صلاحيات قاعدة البيانات
```javascript
// اختبار الوصول لبيانات المستخدم
firestore.collection('users').doc('qi7bygVqqFOzG3Bg9mSWJvZWQdv2').get()
  .then(doc => {
    if (doc.exists) {
      console.log('User data:', doc.data());
    } else {
      console.log('No user document found');
    }
  })
  .catch(error => {
    console.error('Error accessing user data:', error);
  });
```

### 4. فحص المحافظ المرتبطة بالمستخدم
```javascript
// اختبار الوصول لمحافظ المستخدم
firestore.collection('wallets')
  .where('userId', '==', 'qi7bygVqqFOzG3Bg9mSWJvZWQdv2')
  .get()
  .then(querySnapshot => {
    console.log('User wallets count:', querySnapshot.size);
    querySnapshot.forEach(doc => {
      console.log('Wallet:', doc.data());
    });
  })
  .catch(error => {
    console.error('Error accessing wallets:', error);
  });
```

## خطوات التشخيص السريع:

### 1. تسجيل الدخول
- استخدم البيانات المحددة أعلاه
- تأكد من ظهور UID الصحيح في كونسول المتصفح

### 2. اختبار إضافة محفظة
- اذهب لقسم المحافظ في لوحة التحكم
- جرب إضافة محفظة جديدة
- راقب كونسول المتصفح للأخطاء

### 3. فحص شبكة الطلبات
- افتح أدوات المطور (F12)
- اذهب لتبويب Network
- راقب طلبات Firebase أثناء إضافة المحفظة

## الأخطاء الشائعة وحلولها:

### خطأ "Permission denied"
- تحقق من قواعد Firestore
- تأكد من أن المستخدم مسجل الدخول بشكل صحيح
- تحقق من UID في السياق

### خطأ "User not found"
- تأكد من وجود مستند المستخدم في Firestore
- تحقق من صحة UID

### خطأ "Network error"
- تحقق من اتصال الإنترنت
- تأكد من تشغيل Firebase Emulator إذا كنت تستخدمه

## ملاحظات للمطور:

- UID المستخدم: `qi7bygVqqFOzG3Bg9mSWJvZWQdv2`
- تاريخ الإنشاء: تم توفير البيانات في جلسة التشخيص
- حالة الحساب: نشط (يحتاج تأكيد)
- نوع المستخدم: merchant (افتراضي)

## روابط مفيدة:
- لوحة التحكم: http://localhost:8081/
- صفحة المصادقة: http://localhost:8081/auth
- Firebase Console: https://console.firebase.google.com/

---
*تم إنشاء هذا الملف لتسهيل عملية التشخيص وحل المشاكل المتعلقة بحساب المستخدم.*