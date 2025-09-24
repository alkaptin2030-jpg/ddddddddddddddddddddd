import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

// أنواع الخطط المتاحة
export enum SubscriptionPlan {
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
  LIFETIME = 'lifetime'
}

// واجهة بيانات الاشتراك
export interface SubscriptionData {
  planType: SubscriptionPlan | null;
  startDate: Date | null;
  endDate: Date | null;
  isActive: boolean;
  activatedBy?: string; // معرف الادمن الذي فعل الحساب
  activatedAt?: Date; // تاريخ التفعيل
}

// واجهة بيانات المستخدم مع الاشتراك
export interface UserWithSubscription {
  id: string;
  email: string;
  phone?: string;
  displayName?: string;
  isActive: boolean;
  createdAt: any;
  lastLogin?: any;
  subscription?: SubscriptionData;
}

/**
 * حساب تاريخ انتهاء الاشتراك بناءً على نوع الخطة
 */
export const calculateEndDate = (planType: SubscriptionPlan, startDate: Date = new Date()): Date | null => {
  const start = new Date(startDate);
  
  switch (planType) {
    case SubscriptionPlan.MONTHLY:
      // إضافة شهر واحد
      const monthlyEnd = new Date(start);
      monthlyEnd.setMonth(monthlyEnd.getMonth() + 1);
      return monthlyEnd;
      
    case SubscriptionPlan.YEARLY:
      // إضافة سنة واحدة
      const yearlyEnd = new Date(start);
      yearlyEnd.setFullYear(yearlyEnd.getFullYear() + 1);
      return yearlyEnd;
      
    case SubscriptionPlan.LIFETIME:
      // لا يوجد تاريخ انتهاء للخطة مدى الحياة
      return null;
      
    default:
      return null;
  }
};

/**
 * التحقق من صحة الاشتراك
 */
export const isSubscriptionValid = (subscription: SubscriptionData | undefined): boolean => {
  if (!subscription || !subscription.isActive) {
    return false;
  }
  
  // إذا كانت الخطة مدى الحياة، فهي صالحة دائماً
  if (subscription.planType === SubscriptionPlan.LIFETIME) {
    return true;
  }
  
  // التحقق من تاريخ الانتهاء
  if (!subscription.endDate) {
    return false;
  }
  
  const now = new Date();
  const endDate = new Date(subscription.endDate);
  
  return now <= endDate;
};

/**
 * الحصول على عدد الأيام المتبقية في الاشتراك
 */
export const getDaysRemaining = (subscription: SubscriptionData | undefined): number | null => {
  if (!subscription || !subscription.isActive) {
    return null;
  }
  
  // إذا كانت الخطة مدى الحياة
  if (subscription.planType === SubscriptionPlan.LIFETIME) {
    return -1; // رمز للدلالة على أنها مدى الحياة
  }
  
  if (!subscription.endDate) {
    return null;
  }
  
  const now = new Date();
  const endDate = new Date(subscription.endDate);
  const diffTime = endDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 0 ? diffDays : 0;
};

/**
 * تفعيل اشتراك للمستخدم
 */
export const activateUserSubscription = async (
  userId: string, 
  planType: SubscriptionPlan,
  adminId: string
): Promise<void> => {
  try {
    const startDate = new Date();
    const endDate = calculateEndDate(planType, startDate);
    
    const subscriptionData: SubscriptionData = {
      planType,
      startDate,
      endDate,
      isActive: true,
      activatedBy: adminId,
      activatedAt: startDate
    };
    
    // تحديث بيانات المستخدم في قاعدة البيانات
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      subscription: subscriptionData,
      isActive: true, // تفعيل الحساب أيضاً
      updatedAt: new Date()
    });
    
    console.log(`✅ تم تفعيل اشتراك ${planType} للمستخدم ${userId}`);
  } catch (error) {
    console.error('❌ خطأ في تفعيل الاشتراك:', error);
    throw new Error('فشل في تفعيل الاشتراك');
  }
};

/**
 * إلغاء تفعيل اشتراك المستخدم
 */
export const deactivateUserSubscription = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      'subscription.isActive': false,
      isActive: false, // إلغاء تفعيل الحساب أيضاً
      updatedAt: new Date()
    });
    
    console.log(`✅ تم إلغاء تفعيل اشتراك المستخدم ${userId}`);
  } catch (error) {
    console.error('❌ خطأ في إلغاء تفعيل الاشتراك:', error);
    throw new Error('فشل في إلغاء تفعيل الاشتراك');
  }
};

/**
 * الحصول على بيانات اشتراك المستخدم
 */
export const getUserSubscription = async (userId: string): Promise<SubscriptionData | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      return null;
    }
    
    const userData = userDoc.data();
    return userData.subscription || null;
  } catch (error) {
    console.error('❌ خطأ في الحصول على بيانات الاشتراك:', error);
    return null;
  }
};

/**
 * تحديث حالة الاشتراكات المنتهية الصلاحية
 */
export const updateExpiredSubscriptions = async (): Promise<void> => {
  try {
    // هذه الدالة يمكن استدعاؤها دورياً للتحقق من الاشتراكات المنتهية
    // يمكن تنفيذها في Cloud Functions أو كمهمة مجدولة
    console.log('🔍 فحص الاشتراكات المنتهية الصلاحية...');
    
    // سيتم تنفيذ هذا لاحقاً إذا لزم الأمر
  } catch (error) {
    console.error('❌ خطأ في تحديث الاشتراكات المنتهية:', error);
  }
};

/**
 * الحصول على نص وصفي لنوع الخطة
 */
export const getPlanDisplayName = (planType: SubscriptionPlan | null): string => {
  switch (planType) {
    case SubscriptionPlan.MONTHLY:
      return 'شهرية';
    case SubscriptionPlan.YEARLY:
      return 'سنوية';
    case SubscriptionPlan.LIFETIME:
      return 'مدى الحياة';
    default:
      return 'غير محدد';
  }
};

/**
 * الحصول على لون الحالة للعرض في الواجهة
 */
export const getSubscriptionStatusColor = (subscription: SubscriptionData | undefined): string => {
  if (!subscription) {
    return 'text-gray-500';
  }
  
  if (!subscription.isActive) {
    return 'text-red-500';
  }
  
  if (subscription.planType === SubscriptionPlan.LIFETIME) {
    return 'text-green-600';
  }
  
  const daysRemaining = getDaysRemaining(subscription);
  if (daysRemaining === null || daysRemaining <= 0) {
    return 'text-red-500';
  }
  
  if (daysRemaining <= 7) {
    return 'text-yellow-500';
  }
  
  return 'text-green-500';
};

/**
 * تنسيق التاريخ للعرض باللغة العربية
 */
export const formatDate = (date: Date | null): string => {
  if (!date) {
    return 'غير محدد';
  }
  
  const dateObj = date instanceof Date ? date : new Date(date);
  
  return dateObj.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};