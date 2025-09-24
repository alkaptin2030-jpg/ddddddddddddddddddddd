# دليل اختبار إضافة المحافظ

## المشكلة التي تم حلها
كانت هناك مشكلة في إعدادات Firebase حيث كان `PROJECT_ID` مضبوط على قيمة وهمية `your-project` بينما `AUTH_DOMAIN` يشير إلى المشروع الحقيقي `voda-45a7f`.

## التعديلات المطبقة

### 1. تصحيح إعدادات Firebase
- تم تصحيح `VITE_FIREBASE_PROJECT_ID` من `your-project` إلى `voda-45a7f`
- تم تصحيح `VITE_FIREBASE_STORAGE_BUCKET` من `your-project.appspot.com` إلى `voda-45a7f.appspot.com`

### 2. إضافة رسائل التصحيح
- تم إضافة رسائل console.log في `WalletFormDialog.tsx` لتتبع عملية الحفظ
- تم إضافة رسائل console.log في `WalletsManagement.tsx` لتتبع إضافة المحافظ للقائمة

## كيفية الاختبار

1. **افتح المتصفح وانتقل إلى**: http://localhost:8081/dashboard

2. **افتح أدوات المطور** (F12) وانتقل إلى تبويب Console

3. **اضغط على "إضافة محفظة جديدة"**

4. **املأ البيانات**:
   - المزود: اختر أي مزود (مثل Vodafone Cash)
   - رقم المحفظة: ادخل رقم صحيح (مثل 01012345678)
   - التسمية: ادخل اسم للمحفظة
   - الحد اليومي والشهري: ادخل أرقام

5. **اضغط "حفظ" وراقب الكونسول**

## الرسائل المتوقعة في الكونسول

```
Saving wallet data: {provider: "vodafone_cash", msisdn: "01012345678", ...}
Creating new wallet...
Wallet created with ID: [Firebase Document ID]
Final wallet object: {id: "[ID]", provider: "vodafone_cash", ...}
onSuccess called with: {id: "[ID]", provider: "vodafone_cash", ...}
editingWallet: null
Adding new wallet to list
Updated wallets list: [{id: "[ID]", provider: "vodafone_cash", ...}]
```

## إذا لم تظهر المحفظة

1. تحقق من رسائل الأخطاء في الكونسول
2. تأكد من أن المستخدم مسجل دخول
3. تحقق من صلاحيات Firestore
4. تأكد من أن إعدادات Firebase صحيحة

## ملاحظات مهمة

- المحافظ الآن تُحفظ مباشرة في Firebase بدون استخدام localStorage
- تم إزالة منطق المحافظ المؤقتة
- النظام يعتمد على Firebase كمصدر وحيد للبيانات