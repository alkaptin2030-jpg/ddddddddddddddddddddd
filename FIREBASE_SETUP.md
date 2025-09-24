# إعداد Firebase للمشروع

## تم ربط المشروع بـ Firebase بنجاح! 🎉

### الملفات التي تم إنشاؤها:

#### 1. إعدادات Firebase
- `src/integrations/firebase/config.ts` - إعدادات Firebase الأساسية
- `src/integrations/firebase/types.ts` - أنواع البيانات
- `src/integrations/firebase/services.ts` - خدمات قاعدة البيانات

#### 2. نظام المصادقة
- `src/contexts/FirebaseAuthContext.tsx` - Context للمصادقة
- تم تحديث جميع الصفحات لاستخدام Firebase

#### 3. قواعد قاعدة البيانات
- `firestore.rules` - قواعد الأمان لـ Firestore
- `firestore.indexes.json` - فهارس قاعدة البيانات
- `storage.rules` - قواعد الأمان للتخزين

#### 4. Cloud Functions
- `functions/index.js` - دوال Firebase
- `functions/package.json` - تبعيات الدوال

#### 5. إعدادات المشروع
- `firebase.json` - إعدادات Firebase
- `storage.rules` - قواعد التخزين

## كيفية التطبيق:

### 1. تثبيت Firebase CLI
```bash
npm install -g firebase-tools
```

### 2. تسجيل الدخول إلى Firebase
```bash
firebase login
```

### 3. تهيئة المشروع
```bash
firebase init
```

### 4. نشر القواعد والدوال
```bash
# نشر قواعد Firestore
firebase deploy --only firestore:rules

# نشر قواعد Storage
firebase deploy --only storage

# نشر Cloud Functions
firebase deploy --only functions

# نشر Hosting
firebase deploy --only hosting
```

### 5. تشغيل التطبيق محلياً
```bash
# تشغيل Firebase Emulators
firebase emulators:start

# تشغيل التطبيق
npm run dev
```

## الجداول المُنشأة في Firestore:

### 1. المحلات (shops)
- `id` - معرف المحل
- `name` - اسم المحل
- `logoUrl` - رابط الشعار
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 2. الملفات الشخصية (profiles)
- `userId` - معرف المستخدم
- `shopId` - معرف المحل
- `role` - الدور (admin, staff, merchant)
- `fullName` - الاسم الكامل
- `phone` - رقم الهاتف
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 3. الخطوط (lines)
- `id` - معرف الخط
- `shopId` - معرف المحل
- `provider` - مزود الخدمة
- `msisdn` - رقم الخط
- `label` - التسمية
- `isActive` - نشط
- `dailyLimit` - الحد اليومي
- `monthlyLimit` - الحد الشهري
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 4. محافظ التجار (merchantWallets)
- `id` - معرف المحفظة
- `merchantUserId` - معرف التاجر
- `provider` - مزود الخدمة
- `msisdn` - رقم المحفظة
- `label` - التسمية
- `isActive` - نشط
- `dailyLimit` - الحد اليومي
- `monthlyLimit` - الحد الشهري
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 5. المعاملات (transactions)
- `id` - معرف المعاملة
- `shopId` - معرف المحل
- `lineId` - معرف الخط
- `merchantUserId` - معرف التاجر
- `walletId` - معرف المحفظة
- `provider` - مزود الخدمة
- `txnType` - نوع المعاملة
- `amount` - المبلغ
- `fee` - الرسوم
- `commission` - العمولة
- `reference` - المرجع
- `status` - الحالة
- `createdBy` - منشئ المعاملة
- `createdAt` - تاريخ الإنشاء
- `confirmedAt` - تاريخ التأكيد

### 6. طلبات التحويل (transferRequests)
- `id` - معرف الطلب
- `shopId` - معرف المحل
- `requestedBy` - طالب التحويل
- `provider` - مزود الخدمة
- `walletId` - معرف المحفظة
- `txnType` - نوع المعاملة
- `amount` - المبلغ
- `note` - الملاحظة
- `status` - الحالة
- `approvedBy` - معتمد من
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 7. خطط العمولة (commissionPlans)
- `id` - معرف الخطة
- `shopId` - معرف المحل
- `name` - اسم الخطة
- `isActive` - نشط
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 8. قواعد العمولة (commissionRules)
- `id` - معرف القاعدة
- `planId` - معرف الخطة
- `provider` - مزود الخدمة
- `txnType` - نوع المعاملة
- `rateType` - نوع المعدل
- `rateValue` - قيمة المعدل
- `minCommission` - الحد الأدنى للعمولة
- `maxCommission` - الحد الأقصى للعمولة
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 9. العدادات (usageCounters)
- `id` - معرف العداد
- `scope` - النطاق
- `scopeId` - معرف النطاق
- `bucket` - الحاوية
- `periodDate` - تاريخ الفترة
- `sentTotal` - إجمالي المرسل
- `receivedTotal` - إجمالي المستقبل
- `createdAt` - تاريخ الإنشاء
- `updatedAt` - تاريخ التحديث

### 10. التنبيهات (alerts)
- `id` - معرف التنبيه
- `shopId` - معرف المحل
- `scope` - النطاق
- `scopeId` - معرف النطاق
- `bucket` - الحاوية
- `level` - المستوى
- `message` - الرسالة
- `createdAt` - تاريخ الإنشاء

### 11. سجل التدقيق (auditLogs)
- `id` - معرف السجل
- `actor` - الفاعل
- `action` - الإجراء
- `entity` - الكيان
- `entityId` - معرف الكيان
- `meta` - البيانات الوصفية
- `createdAt` - تاريخ الإنشاء

## الميزات المُضافة:

### 1. المصادقة التلقائية
- إنشاء profile تلقائياً عند تسجيل مستخدم جديد
- إنشاء محل افتراضي إذا لم يكن موجود

### 2. قواعد الأمان
- حماية البيانات حسب الدور
- منع الوصول غير المصرح به

### 3. Cloud Functions
- حساب العمولة التلقائي
- تحديث العدادات
- إرسال التنبيهات
- إنشاء سجلات التدقيق

### 4. الفهرسة
- فهارس محسنة للاستعلامات السريعة
- تحسين الأداء

## ملاحظات مهمة:

1. **تأكد من نشر القواعد** قبل استخدام التطبيق
2. **اختبر التطبيق محلياً** باستخدام Emulators
3. **راقب الاستخدام** في Firebase Console
4. **احتفظ بنسخة احتياطية** من البيانات المهمة

## الدعم:

إذا واجهت أي مشاكل، تأكد من:
- صحة إعدادات Firebase
- نشر القواعد والدوال
- صلاحيات المستخدمين
- اتصال الإنترنت

تم ربط المشروع بـ Firebase بنجاح! 🚀

