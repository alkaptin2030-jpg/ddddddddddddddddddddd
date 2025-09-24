import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

// واجهة بيانات الخطة
export interface PlanData {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
}

// واجهة بيانات المحتوى
export interface ContentData {
  monthly: PlanData;
  yearly: PlanData;
  lifetime: PlanData;
}

// البيانات الافتراضية للمحتوى
export const defaultContentData: ContentData = {
  monthly: {
    name: 'الباقة الشهرية',
    price: '100 جنيه',
    period: 'شهرياً',
    description: 'مثالية للمبتدئين والتجار الصغار',
    features: [
      'إدارة محافظ متعددة',
      'تتبع المعاملات اليومية',
      'تقارير شهرية',
      'دعم فني أساسي',
      'واجهة سهلة الاستخدام'
    ]
  },
  yearly: {
    name: 'الباقة السنوية',
    price: '700 جنيه',
    period: 'سنوياً',
    description: 'الأفضل للتجار المحترفين - وفر 42%',
    features: [
      'إدارة محافظ متعددة',
      'تتبع المعاملات المتقدم',
      'تقارير تفصيلية',
      'دعم فني متقدم',
      'تحليلات مالية',
      'نسخ احتياطية تلقائية'
    ]
  },
  lifetime: {
    name: 'الباقة مدى الحياة',
    price: '3500 جنيه',
    period: 'دفعة واحدة',
    description: 'استثمار واحد لحياة كاملة من الخدمات',
    features: [
      'جميع مميزات الباقة السنوية',
      'محافظ غير محدودة',
      'دعم فني مدى الحياة',
      'تحديثات مجانية مدى الحياة',
      'أولوية في الدعم الفني',
      'مميزات حصرية جديدة'
    ]
  }
};

/**
 * حفظ محتوى الخطط في Firebase
 */
export const saveContentToFirebase = async (contentData: ContentData, adminId: string): Promise<void> => {
  try {
    const contentRef = doc(db, 'siteContent', 'plans');
    await setDoc(contentRef, {
      ...contentData,
      lastUpdated: new Date(),
      updatedBy: adminId
    });
    
    console.log('✅ تم حفظ المحتوى في Firebase بنجاح');
  } catch (error) {
    console.error('❌ خطأ في حفظ المحتوى:', error);
    throw new Error('فشل في حفظ المحتوى في قاعدة البيانات');
  }
};

/**
 * تحميل محتوى الخطط من Firebase
 */
export const loadContentFromFirebase = async (): Promise<ContentData> => {
  try {
    const contentRef = doc(db, 'siteContent', 'plans');
    const contentSnap = await getDoc(contentRef);
    
    if (contentSnap.exists()) {
      const data = contentSnap.data();
      // إزالة الحقول الإضافية والاحتفاظ بالمحتوى فقط
      const { lastUpdated, updatedBy, ...contentData } = data;
      return contentData as ContentData;
    } else {
      // إذا لم يوجد محتوى محفوظ، إرجاع البيانات الافتراضية
      console.log('لا يوجد محتوى محفوظ، استخدام البيانات الافتراضية');
      return defaultContentData;
    }
  } catch (error) {
    console.error('❌ خطأ في تحميل المحتوى:', error);
    // في حالة الخطأ، إرجاع البيانات الافتراضية
    return defaultContentData;
  }
};

/**
 * تحديث خطة واحدة فقط
 */
export const updateSinglePlan = async (
  planType: keyof ContentData, 
  planData: PlanData, 
  adminId: string
): Promise<void> => {
  try {
    const contentRef = doc(db, 'siteContent', 'plans');
    await updateDoc(contentRef, {
      [planType]: planData,
      lastUpdated: new Date(),
      updatedBy: adminId
    });
    
    console.log(`✅ تم تحديث خطة ${planType} بنجاح`);
  } catch (error) {
    console.error(`❌ خطأ في تحديث خطة ${planType}:`, error);
    throw new Error(`فشل في تحديث خطة ${planType}`);
  }
};

/**
 * الحصول على معلومات آخر تحديث
 */
export const getLastUpdateInfo = async (): Promise<{lastUpdated: Date | null, updatedBy: string | null}> => {
  try {
    const contentRef = doc(db, 'siteContent', 'plans');
    const contentSnap = await getDoc(contentRef);
    
    if (contentSnap.exists()) {
      const data = contentSnap.data();
      return {
        lastUpdated: data.lastUpdated?.toDate() || null,
        updatedBy: data.updatedBy || null
      };
    }
    
    return { lastUpdated: null, updatedBy: null };
  } catch (error) {
    console.error('❌ خطأ في الحصول على معلومات التحديث:', error);
    return { lastUpdated: null, updatedBy: null };
  }
};