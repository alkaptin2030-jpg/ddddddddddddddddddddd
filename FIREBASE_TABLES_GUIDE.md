# دليل إنشاء الجداول في Firebase 🔥

## ⚠️ **معلومة مهمة:**
**Firebase Firestore لا يحتاج كود SQL لإنشاء الجداول!** الجداول تُنشأ تلقائياً عند إضافة البيانات.

## 🚀 **الطرق المختلفة لإنشاء الجداول:**

### 1. **الطريقة التلقائية (الأسهل)**
```javascript
// الجدول يُنشأ تلقائياً عند إضافة أول مستند
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/integrations/firebase/config';

// إنشاء جدول المحلات
const createShop = async () => {
  const docRef = await addDoc(collection(db, 'shops'), {
    name: 'محل الاختبار',
    logoUrl: null,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  console.log('تم إنشاء المحل:', docRef.id);
};
```

### 2. **استخدام Cloud Functions**
```javascript
// في functions/index.js
exports.createInitialData = functions.https.onCall(async (data, context) => {
  const db = admin.firestore();
  
  // إنشاء محل
  const shopRef = await db.collection('shops').add({
    name: 'المحل الرئيسي',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  
  return { success: true, shopId: shopRef.id };
});
```

### 3. **استخدام Firebase Console**
1. اذهب إلى [Firebase Console](https://console.firebase.google.com)
2. اختر مشروعك
3. اذهب إلى Firestore Database
4. اضغط "Start collection"
5. أدخل اسم المجموعة (مثل: shops)
6. أضف أول مستند

## 📋 **قائمة الجداول المطلوبة:**

### 1. **المحلات (shops)**
```javascript
{
  id: "auto-generated",
  name: "اسم المحل",
  logoUrl: "رابط الشعار",
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 2. **الملفات الشخصية (profiles)**
```javascript
{
  userId: "معرف المستخدم",
  shopId: "معرف المحل",
  role: "admin|staff|merchant",
  fullName: "الاسم الكامل",
  phone: "رقم الهاتف",
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 3. **الخطوط (lines)**
```javascript
{
  id: "auto-generated",
  shopId: "معرف المحل",
  provider: "vodafone_cash|etisalat_cash|orange_cash|instapay",
  msisdn: "رقم الخط",
  label: "التسمية",
  isActive: true,
  dailyLimit: 10000,
  monthlyLimit: 300000,
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 4. **محافظ التجار (merchantWallets)**
```javascript
{
  id: "auto-generated",
  merchantUserId: "معرف التاجر",
  provider: "vodafone_cash|etisalat_cash|orange_cash|instapay",
  msisdn: "رقم المحفظة",
  label: "التسمية",
  isActive: true,
  dailyLimit: 10000,
  monthlyLimit: 300000,
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 5. **المعاملات (transactions)**
```javascript
{
  id: "auto-generated",
  shopId: "معرف المحل",
  lineId: "معرف الخط",
  merchantUserId: "معرف التاجر",
  walletId: "معرف المحفظة",
  provider: "vodafone_cash|etisalat_cash|orange_cash|instapay",
  txnType: "send|receive",
  amount: 1000,
  fee: 10,
  commission: 15,
  reference: "المرجع",
  status: "pending|approved|confirmed|failed|cancelled",
  createdBy: "معرف المنشئ",
  createdAt: "تاريخ الإنشاء",
  confirmedAt: "تاريخ التأكيد"
}
```

### 6. **طلبات التحويل (transferRequests)**
```javascript
{
  id: "auto-generated",
  shopId: "معرف المحل",
  requestedBy: "معرف طالب التحويل",
  provider: "vodafone_cash|etisalat_cash|orange_cash|instapay",
  walletId: "معرف المحفظة",
  txnType: "send|receive",
  amount: 1000,
  note: "الملاحظة",
  status: "pending|approved|rejected|completed",
  approvedBy: "معرف المعتمد",
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 7. **خطط العمولة (commissionPlans)**
```javascript
{
  id: "auto-generated",
  shopId: "معرف المحل",
  name: "اسم الخطة",
  isActive: true,
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 8. **قواعد العمولة (commissionRules)**
```javascript
{
  id: "auto-generated",
  planId: "معرف الخطة",
  provider: "vodafone_cash|etisalat_cash|orange_cash|instapay",
  txnType: "send|receive",
  rateType: "flat|percent",
  rateValue: 1.5,
  minCommission: 0.5,
  maxCommission: 50,
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 9. **العدادات (usageCounters)**
```javascript
{
  id: "auto-generated",
  scope: "line|wallet",
  scopeId: "معرف النطاق",
  bucket: "day|month",
  periodDate: "تاريخ الفترة",
  sentTotal: 5000,
  receivedTotal: 3000,
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث"
}
```

### 10. **التنبيهات (alerts)**
```javascript
{
  id: "auto-generated",
  shopId: "معرف المحل",
  scope: "line|wallet",
  scopeId: "معرف النطاق",
  bucket: "day|month",
  level: "warn80|limit100",
  message: "نص التنبيه",
  createdAt: "تاريخ الإنشاء"
}
```

### 11. **سجل التدقيق (auditLogs)**
```javascript
{
  id: "auto-generated",
  actor: "معرف الفاعل",
  action: "الإجراء",
  entity: "الكيان",
  entityId: "معرف الكيان",
  meta: { /* بيانات إضافية */ },
  createdAt: "تاريخ الإنشاء"
}
```

## 🛠️ **خطوات إنشاء الجداول:**

### **الطريقة 1: استخدام التطبيق**
1. شغل التطبيق: `npm run dev`
2. اذهب إلى: `http://localhost:8081/admin/data`
3. اضغط "إنشاء البيانات الأولية"

### **الطريقة 2: استخدام Cloud Functions**
```bash
# نشر الدوال
firebase deploy --only functions

# استدعاء الدالة
firebase functions:shell
> seedInitialData()
```

### **الطريقة 3: استخدام Firebase Console**
1. اذهب إلى [Firebase Console](https://console.firebase.google.com)
2. اختر مشروعك
3. اذهب إلى Firestore Database
4. ابدأ بإنشاء المجموعات واحدة تلو الأخرى

## 🔧 **إعداد قواعد الأمان:**

### 1. **نشر قواعد Firestore:**
```bash
firebase deploy --only firestore:rules
```

### 2. **نشر قواعد Storage:**
```bash
firebase deploy --only storage
```

## 📊 **مراقبة الجداول:**

### 1. **في Firebase Console:**
- اذهب إلى Firestore Database
- ستجد جميع الجداول (المجموعات) هناك

### 2. **في التطبيق:**
- استخدم صفحة إدارة البيانات
- راقب السجلات في Console

## ⚡ **نصائح مهمة:**

1. **لا حاجة لـ SQL**: Firebase Firestore NoSQL
2. **الجداول تُنشأ تلقائياً**: عند إضافة أول مستند
3. **استخدم الفهرسة**: لتحسين الأداء
4. **نشر القواعد**: قبل إضافة البيانات
5. **اختبار محلياً**: باستخدام Emulators

## 🚨 **تحذيرات:**

- تأكد من نشر قواعد الأمان
- لا تترك البيانات مفتوحة للجميع
- استخدم الفهرسة للاستعلامات المعقدة
- راقب الاستخدام لتجنب التكاليف الزائدة

## ✅ **الخلاصة:**

**Firebase Firestore ينشئ الجداول تلقائياً!** لا حاجة لكتابة كود SQL. فقط:
1. أضف البيانات
2. الجداول تُنشأ تلقائياً
3. استخدم قواعد الأمان
4. راقب الأداء

**الطريقة الأسهل:** استخدم صفحة إدارة البيانات في التطبيق! 🎉

