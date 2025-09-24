// أداة إعداد البيانات الأولية
import { shopService, lineService } from '@/integrations/firebase/services';

export const setupInitialData = async () => {
  try {
    console.log('Setting up initial data...');
    
    // 1. إنشاء محل افتراضي
    const shopId = await shopService.create({
      name: 'المحل الرئيسي',
      logoUrl: null
    });
    console.log('Shop created with ID:', shopId);
    
    // 2. إنشاء خطوط تجريبية
    const sampleLines = [
      {
        shopId,
        provider: 'vodafone_cash' as const,
        msisdn: '01234567890',
        label: 'خط فودافون الرئيسي',
        isActive: true,
        dailyLimit: 10000,
        monthlyLimit: 300000
      },
      {
        shopId,
        provider: 'etisalat_cash' as const,
        msisdn: '01012345678',
        label: 'خط اتصالات الرئيسي',
        isActive: true,
        dailyLimit: 15000,
        monthlyLimit: 450000
      },
      {
        shopId,
        provider: 'orange_cash' as const,
        msisdn: '01512345678',
        label: 'خط أورانج الرئيسي',
        isActive: true,
        dailyLimit: 12000,
        monthlyLimit: 360000
      }
    ];

    const lineIds = [];
    for (const line of sampleLines) {
      const lineId = await lineService.create(line);
      lineIds.push(lineId);
      console.log('Line created with ID:', lineId);
    }

    console.log('Initial data setup completed successfully');
    return {
      success: true,
      shopId,
      lineIds
    };
  } catch (error) {
    console.error('Error setting up initial data:', error);
    return {
      success: false,
      error: error.message
    };
  }
};







