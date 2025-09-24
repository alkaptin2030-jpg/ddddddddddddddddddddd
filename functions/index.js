const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

const db = admin.firestore();

// استيراد دوال إنشاء البيانات
const { seedInitialData, seedTestData } = require('./seedData');

// دالة لإنشاء profile تلقائياً عند إنشاء مستخدم جديد
exports.createUserProfile = functions.auth.user().onCreate(async (user) => {
  try {
    // إنشاء محل افتراضي إذا لم يكن موجود
    let shopId = 'default-shop';
    
    const shopsSnapshot = await db.collection('shops').limit(1).get();
    if (shopsSnapshot.empty) {
      const shopRef = await db.collection('shops').add({
        name: 'المحل الافتراضي',
        logoUrl: null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      shopId = shopRef.id;
    } else {
      shopId = shopsSnapshot.docs[0].id;
    }

    // إنشاء profile للمستخدم الجديد
    await db.collection('profiles').add({
      userId: user.uid,
      shopId: shopId,
      role: 'admin',
      fullName: user.displayName || 'مدير النظام',
      phone: user.phoneNumber || null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`Profile created for user: ${user.uid}`);
  } catch (error) {
    console.error('Error creating user profile:', error);
  }
});

// دالة لحساب العمولة
exports.calculateCommission = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { amount, provider, txnType, shopId } = data;

  try {
    // البحث عن خطة العمولة للمحل
    const shopPlanSnapshot = await db.collection('shopCommissionPlans')
      .where('shopId', '==', shopId)
      .where('effectiveFrom', '<=', new Date())
      .orderBy('effectiveFrom', 'desc')
      .limit(1)
      .get();

    if (shopPlanSnapshot.empty) {
      return { commission: 0, fee: 0 };
    }

    const planId = shopPlanSnapshot.docs[0].data().planId;

    // البحث عن قواعد العمولة
    const rulesSnapshot = await db.collection('commissionRules')
      .where('planId', '==', planId)
      .where('provider', '==', provider)
      .where('txnType', '==', txnType)
      .get();

    if (rulesSnapshot.empty) {
      return { commission: 0, fee: 0 };
    }

    const rule = rulesSnapshot.docs[0].data();
    let commission = 0;

    if (rule.rateType === 'flat') {
      commission = rule.rateValue;
    } else if (rule.rateType === 'percent') {
      commission = (amount * rule.rateValue) / 100;
    }

    // تطبيق الحدود الدنيا والعليا
    commission = Math.max(commission, rule.minCommission);
    commission = Math.min(commission, rule.maxCommission);

    return { commission, fee: 0 };
  } catch (error) {
    console.error('Error calculating commission:', error);
    throw new functions.https.HttpsError('internal', 'Error calculating commission');
  }
});

// دالة لتحديث العدادات
exports.updateUsageCounters = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { scope, scopeId, amount, txnType } = data;

  try {
    const today = new Date();
    const periodDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const counterRef = db.collection('usageCounters')
      .where('scope', '==', scope)
      .where('scopeId', '==', scopeId)
      .where('bucket', '==', 'day')
      .where('periodDate', '==', periodDate);

    const counterSnapshot = await counterRef.get();

    if (counterSnapshot.empty) {
      // إنشاء عداد جديد
      await db.collection('usageCounters').add({
        scope,
        scopeId,
        bucket: 'day',
        periodDate,
        sentTotal: txnType === 'send' ? amount : 0,
        receivedTotal: txnType === 'receive' ? amount : 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    } else {
      // تحديث العداد الموجود
      const counterDoc = counterSnapshot.docs[0];
      const counterData = counterDoc.data();
      
      await counterDoc.ref.update({
        sentTotal: txnType === 'send' ? 
          counterData.sentTotal + amount : counterData.sentTotal,
        receivedTotal: txnType === 'receive' ? 
          counterData.receivedTotal + amount : counterData.receivedTotal,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error updating usage counters:', error);
    throw new functions.https.HttpsError('internal', 'Error updating usage counters');
  }
});

// دالة لإرسال التنبيهات
exports.sendAlert = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { shopId, scope, scopeId, bucket, level, message } = data;

  try {
    await db.collection('alerts').add({
      shopId,
      scope,
      scopeId,
      bucket,
      level,
      message,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true };
  } catch (error) {
    console.error('Error sending alert:', error);
    throw new functions.https.HttpsError('internal', 'Error sending alert');
  }
});

// دالة لإنشاء سجل تدقيق
exports.createAuditLog = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { action, entity, entityId, meta } = data;

  try {
    await db.collection('auditLogs').add({
      actor: context.auth.uid,
      action,
      entity,
      entityId,
      meta,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { success: true };
  } catch (error) {
    console.error('Error creating audit log:', error);
    throw new functions.https.HttpsError('internal', 'Error creating audit log');
  }
});

// تصدير دوال إنشاء البيانات
exports.seedInitialData = seedInitialData;
exports.seedTestData = seedTestData;
