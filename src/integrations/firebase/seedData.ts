// ملف إنشاء البيانات الأولية للجداول
import { 
  shopService, 
  profileService, 
  lineService, 
  merchantWalletService,
  commissionPlanService,
  commissionRuleService 
} from './services';

// إنشاء البيانات الأولية
export const seedInitialData = async () => {
  try {
    console.log('بدء إنشاء البيانات الأولية...');

    // 1. إنشاء محل افتراضي
    const shopId = await shopService.create({
      name: 'المحل الرئيسي',
      logoUrl: null
    });
    console.log('تم إنشاء المحل:', shopId);

    // 2. إنشاء خطة عمولة افتراضية
    const planId = await commissionPlanService.create({
      shopId,
      name: 'الخطة الافتراضية',
      isActive: true
    });
    console.log('تم إنشاء خطة العمولة:', planId);

    // 3. إنشاء قواعد العمولة
    const providers = ['vodafone_cash', 'etisalat_cash', 'orange_cash', 'instapay'];
    const txnTypes = ['send', 'receive'];

    for (const provider of providers) {
      for (const txnType of txnTypes) {
        await commissionRuleService.create({
          planId,
          provider: provider as any,
          txnType: txnType as any,
          rateType: 'percent',
          rateValue: 1.5, // 1.5%
          minCommission: 0.5,
          maxCommission: 50
        });
      }
    }
    console.log('تم إنشاء قواعد العمولة');

    // 4. إنشاء خطوط افتراضية
    await lineService.create({
      shopId,
      provider: 'vodafone_cash',
      msisdn: '01234567890',
      label: 'خط فودافون كاش الرئيسي',
      isActive: true,
      dailyLimit: 10000,
      monthlyLimit: 300000
    });

    await lineService.create({
      shopId,
      provider: 'etisalat_cash',
      msisdn: '01012345678',
      label: 'خط اتصالات كاش الرئيسي',
      isActive: true,
      dailyLimit: 10000,
      monthlyLimit: 300000
    });

    console.log('تم إنشاء الخطوط الافتراضية');

    console.log('✅ تم إنشاء جميع البيانات الأولية بنجاح!');
    return { success: true };

  } catch (error) {
    console.error('❌ خطأ في إنشاء البيانات الأولية:', error);
    return { success: false, error };
  }
};

// دالة لإنشاء بيانات تجريبية
export const seedTestData = async () => {
  try {
    console.log('بدء إنشاء البيانات التجريبية...');

    // إنشاء محلات تجريبية
    const shops = [
      { name: 'محل القاهرة', logoUrl: null },
      { name: 'محل الإسكندرية', logoUrl: null },
      { name: 'محل الجيزة', logoUrl: null }
    ];

    for (const shop of shops) {
      await shopService.create(shop);
    }

    console.log('✅ تم إنشاء البيانات التجريبية بنجاح!');
    return { success: true };

  } catch (error) {
    console.error('❌ خطأ في إنشاء البيانات التجريبية:', error);
    return { success: false, error };
  }
};

