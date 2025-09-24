const admin = require('firebase-admin');

// دالة لإنشاء البيانات الأولية
exports.seedInitialData = admin.https.onCall(async (data, context) => {
  // التحقق من المصادقة
  if (!context.auth) {
    throw new admin.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  try {
    const db = admin.firestore();
    
    // 1. إنشاء محل افتراضي
    const shopRef = await db.collection('shops').add({
      name: 'المحل الرئيسي',
      logoUrl: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    console.log('تم إنشاء المحل:', shopRef.id);

    // 2. إنشاء خطة عمولة افتراضية
    const planRef = await db.collection('commissionPlans').add({
      shopId: shopRef.id,
      name: 'الخطة الافتراضية',
      isActive: true,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('تم إنشاء خطة العمولة:', planRef.id);

    // 3. إنشاء قواعد العمولة
    const providers = ['vodafone_cash', 'etisalat_cash', 'orange_cash', 'instapay'];
    const txnTypes = ['send', 'receive'];

    for (const provider of providers) {
      for (const txnType of txnTypes) {
        await db.collection('commissionRules').add({
          planId: planRef.id,
          provider: provider,
          txnType: txnType,
          rateType: 'percent',
          rateValue: 1.5, // 1.5%
          minCommission: 0.5,
          maxCommission: 50,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    }

    console.log('تم إنشاء قواعد العمولة');

    // 4. إنشاء خطوط افتراضية
    const lines = [
      {
        shopId: shopRef.id,
        provider: 'vodafone_cash',
        msisdn: '01234567890',
        label: 'خط فودافون كاش الرئيسي',
        isActive: true,
        dailyLimit: 10000,
        monthlyLimit: 300000,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      {
        shopId: shopRef.id,
        provider: 'etisalat_cash',
        msisdn: '01012345678',
        label: 'خط اتصالات كاش الرئيسي',
        isActive: true,
        dailyLimit: 10000,
        monthlyLimit: 300000,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }
    ];

    for (const line of lines) {
      await db.collection('lines').add(line);
    }

    console.log('تم إنشاء الخطوط الافتراضية');

    // 5. ربط خطة العمولة بالمحل
    await db.collection('shopCommissionPlans').doc(shopRef.id).set({
      shopId: shopRef.id,
      planId: planRef.id,
      effectiveFrom: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('تم ربط خطة العمولة بالمحل');

    return {
      success: true,
      message: 'تم إنشاء جميع البيانات الأولية بنجاح',
      data: {
        shopId: shopRef.id,
        planId: planRef.id
      }
    };

  } catch (error) {
    console.error('خطأ في إنشاء البيانات الأولية:', error);
    throw new admin.https.HttpsError('internal', 'فشل في إنشاء البيانات الأولية');
  }
});

// دالة لإنشاء بيانات تجريبية
exports.seedTestData = admin.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new admin.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  try {
    const db = admin.firestore();
    
    // إنشاء محلات تجريبية
    const shops = [
      { name: 'محل القاهرة', logoUrl: null },
      { name: 'محل الإسكندرية', logoUrl: null },
      { name: 'محل الجيزة', logoUrl: null }
    ];

    const shopIds = [];
    for (const shop of shops) {
      const shopRef = await db.collection('shops').add({
        ...shop,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      shopIds.push(shopRef.id);
    }

    console.log('تم إنشاء المحلات التجريبية:', shopIds);

    return {
      success: true,
      message: 'تم إنشاء البيانات التجريبية بنجاح',
      data: { shopIds }
    };

  } catch (error) {
    console.error('خطأ في إنشاء البيانات التجريبية:', error);
    throw new admin.https.HttpsError('internal', 'فشل في إنشاء البيانات التجريبية');
  }
});

