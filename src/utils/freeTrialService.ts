import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export interface FreeTrialData {
  hasUsedFreeTrial: boolean;
  freeTrialStartDate: Date | null;
  freeTrialEndDate: Date | null;
  isOnFreeTrial: boolean;
}

export class FreeTrialService {
  private static readonly TRIAL_DURATION_DAYS = 3;

  /**
   * بدء التجربة المجانية للمستخدم
   */
  static async startFreeTrial(userId: string): Promise<{ success: boolean; message: string }> {
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return { success: false, message: 'المستخدم غير موجود' };
      }

      const userData = userDoc.data();
      
      // التحقق من أن المستخدم لم يستخدم التجربة المجانية من قبل
      if (userData.hasUsedFreeTrial) {
        return { success: false, message: 'لقد استخدمت التجربة المجانية من قبل' };
      }

      // حساب تاريخ انتهاء التجربة المجانية
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(startDate.getDate() + this.TRIAL_DURATION_DAYS);

      // تحديث بيانات المستخدم
      await updateDoc(userRef, {
        hasUsedFreeTrial: true,
        freeTrialStartDate: startDate,
        freeTrialEndDate: endDate,
        isOnFreeTrial: true,
        updatedAt: serverTimestamp()
      });

      return { 
        success: true, 
        message: `تم تفعيل التجربة المجانية لمدة ${this.TRIAL_DURATION_DAYS} أيام` 
      };
    } catch (error) {
      console.error('خطأ في بدء التجربة المجانية:', error);
      return { success: false, message: 'حدث خطأ أثناء تفعيل التجربة المجانية' };
    }
  }

  /**
   * التحقق من صلاحية التجربة المجانية
   */
  static async checkTrialValidity(userId: string): Promise<{
    isValid: boolean;
    isExpired: boolean;
    daysRemaining: number;
    hasUsedTrial: boolean;
  }> {
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return { isValid: false, isExpired: false, daysRemaining: 0, hasUsedTrial: false };
      }

      const userData = userDoc.data();
      const hasUsedTrial = userData.hasUsedFreeTrial || false;
      const isOnFreeTrial = userData.isOnFreeTrial || false;
      const endDate = userData.freeTrialEndDate?.toDate();

      if (!hasUsedTrial || !isOnFreeTrial || !endDate) {
        return { isValid: false, isExpired: false, daysRemaining: 0, hasUsedTrial };
      }

      const now = new Date();
      const isExpired = now > endDate;
      
      if (isExpired) {
        // إنهاء التجربة المجانية
        await updateDoc(userRef, {
          isOnFreeTrial: false,
          updatedAt: serverTimestamp()
        });
        return { isValid: false, isExpired: true, daysRemaining: 0, hasUsedTrial };
      }

      // حساب الأيام المتبقية
      const timeDiff = endDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));

      return { isValid: true, isExpired: false, daysRemaining, hasUsedTrial };
    } catch (error) {
      console.error('خطأ في التحقق من صلاحية التجربة المجانية:', error);
      return { isValid: false, isExpired: false, daysRemaining: 0, hasUsedTrial: false };
    }
  }

  /**
   * الحصول على بيانات التجربة المجانية للمستخدم
   */
  static async getTrialData(userId: string): Promise<FreeTrialData> {
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return {
          hasUsedFreeTrial: false,
          freeTrialStartDate: null,
          freeTrialEndDate: null,
          isOnFreeTrial: false
        };
      }

      const userData = userDoc.data();
      return {
        hasUsedFreeTrial: userData.hasUsedFreeTrial || false,
        freeTrialStartDate: userData.freeTrialStartDate?.toDate() || null,
        freeTrialEndDate: userData.freeTrialEndDate?.toDate() || null,
        isOnFreeTrial: userData.isOnFreeTrial || false
      };
    } catch (error) {
      console.error('خطأ في الحصول على بيانات التجربة المجانية:', error);
      return {
        hasUsedFreeTrial: false,
        freeTrialStartDate: null,
        freeTrialEndDate: null,
        isOnFreeTrial: false
      };
    }
  }
}