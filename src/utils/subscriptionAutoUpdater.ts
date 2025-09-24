import { collection, getDocs, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { UserWithSubscription, isSubscriptionValid } from './subscriptionService';

interface SubscriptionUpdateResult {
  updated: number;
  errors: number;
  details: {
    userId: string;
    email: string;
    previousStatus: boolean;
    newStatus: boolean;
    error?: string;
  }[];
}

/**
 * تحديث حالة الاشتراكات المنتهية الصلاحية تلقائياً
 */
export const updateExpiredSubscriptions = async (): Promise<SubscriptionUpdateResult> => {
  const result: SubscriptionUpdateResult = {
    updated: 0,
    errors: 0,
    details: []
  };

  try {
    console.log('🔄 بدء التحديث التلقائي لحالة الاشتراكات...');
    
    // جلب جميع المستخدمين الذين لديهم اشتراكات نشطة
    const usersQuery = query(
      collection(db, 'users'),
      where('subscription.isActive', '==', true)
    );
    
    const usersSnapshot = await getDocs(usersQuery);
    const users = usersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as (UserWithSubscription & { id: string })[];

    console.log(`📊 تم العثور على ${users.length} مستخدم لديهم اشتراكات نشطة`);

    // فحص كل مستخدم وتحديث حالة الاشتراك إذا انتهت صلاحيته
    for (const user of users) {
      try {
        const isValid = isSubscriptionValid(user);
        
        if (!isValid && user.subscription?.isActive) {
          // الاشتراك منتهي الصلاحية ولكن ما زال نشطاً - يجب إلغاء تفعيله
          await updateDoc(doc(db, 'users', user.id), {
            'subscription.isActive': false,
            'subscription.deactivatedAt': new Date(),
            'subscription.deactivatedBy': 'system-auto-update',
            'subscription.deactivationReason': 'انتهاء صلاحية الاشتراك تلقائياً',
            updatedAt: new Date()
          });

          result.updated++;
          result.details.push({
            userId: user.id,
            email: user.email || 'غير محدد',
            previousStatus: true,
            newStatus: false
          });

          console.log(`✅ تم إلغاء تفعيل اشتراك المستخدم: ${user.email}`);
        }
      } catch (error) {
        result.errors++;
        result.details.push({
          userId: user.id,
          email: user.email || 'غير محدد',
          previousStatus: user.subscription?.isActive || false,
          newStatus: user.subscription?.isActive || false,
          error: error instanceof Error ? error.message : 'خطأ غير معروف'
        });

        console.error(`❌ خطأ في تحديث اشتراك المستخدم ${user.email}:`, error);
      }
    }

    console.log(`✅ اكتمل التحديث التلقائي: ${result.updated} تحديث، ${result.errors} خطأ`);
    return result;

  } catch (error) {
    console.error('❌ خطأ في التحديث التلقائي للاشتراكات:', error);
    throw error;
  }
};

/**
 * تشغيل التحديث التلقائي بشكل دوري
 */
export class SubscriptionAutoUpdater {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private updateInterval = 60 * 60 * 1000; // كل ساعة

  constructor(intervalMinutes: number = 60) {
    this.updateInterval = intervalMinutes * 60 * 1000;
  }

  /**
   * بدء التحديث التلقائي
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️ التحديث التلقائي يعمل بالفعل');
      return;
    }

    console.log(`🚀 بدء التحديث التلقائي للاشتراكات كل ${this.updateInterval / 60000} دقيقة`);
    
    // تشغيل التحديث فوراً
    this.runUpdate();
    
    // تشغيل التحديث بشكل دوري
    this.intervalId = setInterval(() => {
      this.runUpdate();
    }, this.updateInterval);
    
    this.isRunning = true;
  }

  /**
   * إيقاف التحديث التلقائي
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('⏹️ تم إيقاف التحديث التلقائي للاشتراكات');
  }

  /**
   * تشغيل التحديث مرة واحدة
   */
  private async runUpdate(): Promise<void> {
    try {
      const result = await updateExpiredSubscriptions();
      
      if (result.updated > 0) {
        console.log(`📢 تم تحديث ${result.updated} اشتراك منتهي الصلاحية`);
        
        // يمكن إضافة إشعار للمدير هنا
        this.notifyAdmin(result);
      }
    } catch (error) {
      console.error('❌ خطأ في التحديث التلقائي:', error);
    }
  }

  /**
   * إشعار المدير بنتائج التحديث
   */
  private notifyAdmin(result: SubscriptionUpdateResult): void {
    // يمكن تطوير هذه الدالة لإرسال إشعارات للمدير
    console.log('📧 إشعار المدير بنتائج التحديث:', {
      updated: result.updated,
      errors: result.errors,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * الحصول على حالة التحديث التلقائي
   */
  getStatus(): { isRunning: boolean; intervalMinutes: number } {
    return {
      isRunning: this.isRunning,
      intervalMinutes: this.updateInterval / 60000
    };
  }

  /**
   * تغيير فترة التحديث
   */
  setInterval(minutes: number): void {
    this.updateInterval = minutes * 60 * 1000;
    
    if (this.isRunning) {
      this.stop();
      this.start();
    }
    
    console.log(`⚙️ تم تغيير فترة التحديث إلى ${minutes} دقيقة`);
  }
}

// إنشاء مثيل واحد للتحديث التلقائي
export const subscriptionAutoUpdater = new SubscriptionAutoUpdater(60); // كل ساعة

/**
 * تهيئة التحديث التلقائي
 */
export const initializeAutoUpdater = (): void => {
  // التحقق من إعدادات التحديث التلقائي
  const autoUpdateEnabled = localStorage.getItem('subscription_auto_update') !== 'false';
  
  if (autoUpdateEnabled) {
    subscriptionAutoUpdater.start();
    console.log('✅ تم تفعيل التحديث التلقائي للاشتراكات');
  } else {
    console.log('⚠️ التحديث التلقائي للاشتراكات معطل');
  }
};

/**
 * تفعيل/إلغاء تفعيل التحديث التلقائي
 */
export const toggleAutoUpdater = (enabled: boolean): void => {
  localStorage.setItem('subscription_auto_update', enabled.toString());
  
  if (enabled) {
    subscriptionAutoUpdater.start();
  } else {
    subscriptionAutoUpdater.stop();
  }
  
  console.log(`${enabled ? '✅ تم تفعيل' : '❌ تم إلغاء تفعيل'} التحديث التلقائي للاشتراكات`);
};