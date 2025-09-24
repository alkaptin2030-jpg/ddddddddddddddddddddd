import { collection, getDocs, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { UserWithSubscription, SubscriptionPlan, isSubscriptionValid } from './subscriptionService';

// أنواع الإشعارات
export enum NotificationType {
  CRITICAL = 'critical',    // يوم واحد أو أقل
  WARNING = 'warning',      // 3 أيام أو أقل
  INFO = 'info',           // 7 أيام أو أقل
  EXPIRED = 'expired'      // منتهي الصلاحية
}

// واجهة الإشعار
export interface SubscriptionNotification {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subscriptionPlan: SubscriptionPlan;
  expiryDate: Date;
  daysRemaining: number;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

// إعدادات الإشعارات
export interface NotificationSettings {
  enableVisualAlerts: boolean;
  enableAudioAlerts: boolean;
  criticalDays: number;    // الأيام للإشعارات الحرجة (افتراضي: 1)
  warningDays: number;     // الأيام للإشعارات التحذيرية (افتراضي: 3)
  infoDays: number;        // الأيام للإشعارات المعلوماتية (افتراضي: 7)
}

// الإعدادات الافتراضية
export const defaultNotificationSettings: NotificationSettings = {
  enableVisualAlerts: true,
  enableAudioAlerts: true,
  criticalDays: 1,
  warningDays: 3,
  infoDays: 7
};

// حساب الأيام المتبقية
export const calculateDaysRemaining = (expiryDate: Date): number => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// تحديد نوع الإشعار بناءً على الأيام المتبقية
export const getNotificationType = (
  daysRemaining: number, 
  settings: NotificationSettings = defaultNotificationSettings
): NotificationType => {
  if (daysRemaining < 0) {
    return NotificationType.EXPIRED;
  } else if (daysRemaining <= settings.criticalDays) {
    return NotificationType.CRITICAL;
  } else if (daysRemaining <= settings.warningDays) {
    return NotificationType.WARNING;
  } else if (daysRemaining <= settings.infoDays) {
    return NotificationType.INFO;
  }
  return NotificationType.INFO;
};

// إنشاء رسالة الإشعار
export const createNotificationMessage = (
  userName: string,
  daysRemaining: number,
  plan: SubscriptionPlan
): string => {
  const planName = getPlanDisplayName(plan);
  
  if (daysRemaining < 0) {
    return `انتهت صلاحية اشتراك ${planName} للمستخدم ${userName}`;
  } else if (daysRemaining === 0) {
    return `ينتهي اشتراك ${planName} للمستخدم ${userName} اليوم!`;
  } else if (daysRemaining === 1) {
    return `ينتهي اشتراك ${planName} للمستخدم ${userName} غداً`;
  } else {
    return `ينتهي اشتراك ${planName} للمستخدم ${userName} خلال ${daysRemaining} أيام`;
  }
};

// الحصول على اسم الباقة بالعربية
const getPlanDisplayName = (plan: SubscriptionPlan): string => {
  switch (plan) {
    case SubscriptionPlan.MONTHLY:
      return 'الشهري';
    case SubscriptionPlan.YEARLY:
      return 'السنوي';
    case SubscriptionPlan.LIFETIME:
      return 'مدى الحياة';
    default:
      return 'غير محدد';
  }
};

// جلب المستخدمين مع الاشتراكات النشطة
export const getActiveSubscriptions = async (): Promise<UserWithSubscription[]> => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('subscription', '!=', null));
    const querySnapshot = await getDocs(q);
    
    const users: UserWithSubscription[] = [];
    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      if (userData.subscription && userData.subscription.plan) {
        users.push({
          id: doc.id,
          ...userData,
          subscription: {
            ...userData.subscription,
            startDate: userData.subscription.startDate?.toDate?.() || new Date(userData.subscription.startDate),
            endDate: userData.subscription.endDate?.toDate?.() || new Date(userData.subscription.endDate)
          }
        } as UserWithSubscription);
      }
    });
    
    return users;
  } catch (error) {
    console.error('خطأ في جلب الاشتراكات النشطة:', error);
    return [];
  }
};

// إنشاء إشعارات انتهاء الاشتراك
export const generateSubscriptionNotifications = async (
  settings: NotificationSettings = defaultNotificationSettings
): Promise<SubscriptionNotification[]> => {
  try {
    const users = await getActiveSubscriptions();
    const notifications: SubscriptionNotification[] = [];
    
    users.forEach((user) => {
      if (!user.subscription || !user.subscription.endDate) return;
      
      const daysRemaining = calculateDaysRemaining(user.subscription.endDate);
      const notificationType = getNotificationType(daysRemaining, settings);
      
      // إنشاء إشعار فقط إذا كان ضمن الفترات المحددة أو منتهي الصلاحية
      if (daysRemaining <= settings.infoDays || daysRemaining < 0) {
        const notification: SubscriptionNotification = {
          id: `${user.id}_${Date.now()}`,
          userId: user.id,
          userName: user.displayName || user.email || 'مستخدم غير معروف',
          userEmail: user.email || '',
          subscriptionPlan: user.subscription.plan,
          expiryDate: user.subscription.endDate,
          daysRemaining,
          type: notificationType,
          message: createNotificationMessage(
            user.displayName || user.email || 'مستخدم غير معروف',
            daysRemaining,
            user.subscription.plan
          ),
          isRead: false,
          createdAt: new Date()
        };
        
        notifications.push(notification);
      }
    });
    
    // ترتيب الإشعارات حسب الأولوية (الأكثر إلحاحاً أولاً)
    notifications.sort((a, b) => {
      const priorityOrder = {
        [NotificationType.EXPIRED]: 0,
        [NotificationType.CRITICAL]: 1,
        [NotificationType.WARNING]: 2,
        [NotificationType.INFO]: 3
      };
      
      if (priorityOrder[a.type] !== priorityOrder[b.type]) {
        return priorityOrder[a.type] - priorityOrder[b.type];
      }
      
      return a.daysRemaining - b.daysRemaining;
    });
    
    return notifications;
  } catch (error) {
    console.error('خطأ في إنشاء إشعارات الاشتراك:', error);
    return [];
  }
};

// تصفية الإشعارات حسب النوع
export const filterNotificationsByType = (
  notifications: SubscriptionNotification[],
  type?: NotificationType
): SubscriptionNotification[] => {
  if (!type) return notifications;
  return notifications.filter(notification => notification.type === type);
};

// تصفية الإشعارات حسب الفترة المتبقية
export const filterNotificationsByDays = (
  notifications: SubscriptionNotification[],
  maxDays?: number
): SubscriptionNotification[] => {
  if (maxDays === undefined) return notifications;
  return notifications.filter(notification => notification.daysRemaining <= maxDays);
};

// الحصول على عدد الإشعارات غير المقروءة
export const getUnreadNotificationsCount = (notifications: SubscriptionNotification[]): number => {
  return notifications.filter(notification => !notification.isRead).length;
};

// الحصول على الإشعارات الحرجة
export const getCriticalNotifications = (notifications: SubscriptionNotification[]): SubscriptionNotification[] => {
  return notifications.filter(notification => 
    notification.type === NotificationType.CRITICAL || 
    notification.type === NotificationType.EXPIRED
  );
};

// حفظ إعدادات الإشعارات في localStorage
export const saveNotificationSettings = (settings: NotificationSettings): void => {
  localStorage.setItem('notificationSettings', JSON.stringify(settings));
};

// تحميل إعدادات الإشعارات من localStorage
export const loadNotificationSettings = (): NotificationSettings => {
  try {
    const saved = localStorage.getItem('notificationSettings');
    if (saved) {
      return { ...defaultNotificationSettings, ...JSON.parse(saved) };
    }
  } catch (error) {
    console.error('خطأ في تحميل إعدادات الإشعارات:', error);
  }
  return defaultNotificationSettings;
};

// مراقبة التغييرات في الاشتراكات في الوقت الفعلي
export const subscribeToSubscriptionChanges = (
  callback: (notifications: SubscriptionNotification[]) => void,
  settings: NotificationSettings = defaultNotificationSettings
) => {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('subscription', '!=', null));
  
  return onSnapshot(q, async () => {
    const notifications = await generateSubscriptionNotifications(settings);
    callback(notifications);
  }, (error) => {
    console.error('خطأ في مراقبة تغييرات الاشتراكات:', error);
  });
};