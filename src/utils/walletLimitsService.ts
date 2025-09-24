import { merchantWalletService } from '@/integrations/firebase/services';
import { db } from '@/firebase';
import { doc, setDoc, getDoc, collection, query, where, getDocs, serverTimestamp, Timestamp } from 'firebase/firestore';

// واجهة بيانات الاستخدام الجديدة
interface WalletUsage {
  walletId: string;
  used_transfer: number;
  used_withdraw: number;
  monthly_limit: number;
  last_reset: Timestamp | null;
  updatedAt: Timestamp;
}

// واجهة بيانات المعاملة
interface Transaction {
  id: string;
  uid: string;
  type: 'transfer' | 'withdraw';
  amount: number;
  createdAt: Timestamp;
  status: string;
}

// خدمة إدارة حدود المحافظ
export const walletLimitsService = {
  // الحصول على معرف الشهر الحالي
  getCurrentMonthId(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  },

  // الحصول على الاستخدام الحالي للمحفظة من Firebase
  async getWalletUsage(walletId: string): Promise<WalletUsage | null> {
    try {
      const currentMonthId = this.getCurrentMonthId();
      const limitsRef = doc(db, 'users', walletId, 'limits', currentMonthId);
      const limitsSnap = await getDoc(limitsRef);
      
      if (limitsSnap.exists()) {
        const data = limitsSnap.data();
        return {
          walletId,
          used_transfer: data.used_transfer || 0,
          used_withdraw: data.used_withdraw || 0,
          monthly_limit: data.monthly_limit || 200000,
          last_reset: data.last_reset || null,
          updatedAt: data.updatedAt || Timestamp.now()
        };
      }
      
      // إنشاء سجل جديد إذا لم يكن موجوداً
      const newUsage: WalletUsage = {
        walletId,
        used_transfer: 0,
        used_withdraw: 0,
        monthly_limit: 200000,
        last_reset: null,
        updatedAt: Timestamp.now()
      };
      
      // حفظ السجل الجديد
      await setDoc(limitsRef, {
        used_transfer: 0,
        used_withdraw: 0,
        monthly_limit: 200000,
        last_reset: null,
        updatedAt: serverTimestamp()
      });
      
      return newUsage;
    } catch (error) {
      console.error('Error getting wallet usage:', error);
      return null;
    }
  },

  // فحص ما إذا كان يجب تصفير الحدود (اليوم الأول من الشهر)
  shouldResetLimits(lastReset: Timestamp | null): boolean {
    const now = new Date();
    const currentDay = now.getDate();
    
    // إذا لم يكن هناك تصفير سابق، يجب التصفير
    if (!lastReset) {
      return true;
    }
    
    // إذا كان اليوم الأول من الشهر ولم يتم التصفير هذا الشهر
    if (currentDay === 1) {
      const lastResetDate = lastReset.toDate();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      
      // فحص ما إذا كان آخر تصفير في شهر مختلف
      return (lastResetDate.getMonth() !== currentMonth || lastResetDate.getFullYear() !== currentYear);
    }
    
    return false;
  },

  // تصفير تلقائي للحدود إذا لزم الأمر
  async autoResetLimitsIfNeeded(walletId: string): Promise<boolean> {
    try {
      const usage = await this.getWalletUsage(walletId);
      if (!usage) return false;
      
      if (this.shouldResetLimits(usage.last_reset)) {
        console.log(`🔄 تصفير تلقائي للحدود للمحفظة ${walletId} - اليوم الأول من الشهر`);
        return await this.resetWalletUsage(walletId);
      }
      
      return false;
    } catch (error) {
      console.error('خطأ في التصفير التلقائي للحدود:', error);
      return false;
    }
  },
  
  // وظيفة التصفير الجديدة مع serverTimestamp
  async resetWalletUsage(walletId: string): Promise<boolean> {
    try {
      const currentMonthId = this.getCurrentMonthId();
      const limitsRef = doc(db, 'users', walletId, 'limits', currentMonthId);
      
      // كتابة مباشرة في قاعدة البيانات مع serverTimestamp
      await setDoc(limitsRef, {
        used_transfer: 0,
        used_withdraw: 0,
        last_reset: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
      
      console.log(`🔄 تم تصفير استخدام المحفظة ${walletId} بنجاح`);
      return true;
    } catch (error) {
      console.error('خطأ في تصفير استخدام المحفظة:', error);
      return false;
    }
  },

  // حساب الاستخدام من المعاملات مع فلترة بعد last_reset
  async calculateUsageFromTransactions(walletId: string): Promise<{ used_transfer: number; used_withdraw: number }> {
    try {
      const currentMonthId = this.getCurrentMonthId();
      const limitsRef = doc(db, 'users', walletId, 'limits', currentMonthId);
      const limitsSnap = await getDoc(limitsRef);
      
      const lastReset = limitsSnap.exists() ? limitsSnap.data()?.last_reset : null;
      
      // إنشاء استعلام للمعاملات
      const txQuery = query(
        collection(db, 'tx'),
        where('uid', '==', walletId),
        ...(lastReset ? [where('createdAt', '>=', lastReset)] : [])
      );
      
      const txSnap = await getDocs(txQuery);
      let used_transfer = 0;
      let used_withdraw = 0;
      
      txSnap.forEach((doc) => {
        const tx = doc.data() as Transaction;
        if (tx.status === 'completed') {
          if (tx.type === 'transfer') {
            used_transfer += tx.amount;
          } else if (tx.type === 'withdraw') {
            used_withdraw += tx.amount;
          }
        }
      });
      
      return { used_transfer, used_withdraw };
    } catch (error) {
      console.error('خطأ في حساب الاستخدام من المعاملات:', error);
      return { used_transfer: 0, used_withdraw: 0 };
    }
  },

  // الحصول على الاستخدام مع إعادة القراءة من قاعدة البيانات (Optimistic UI)
  async getWalletUsageWithRefresh(walletId: string): Promise<WalletUsage | null> {
    try {
      // قراءة مباشرة من قاعدة البيانات
      const usage = await this.getWalletUsage(walletId);
      if (!usage) return null;
      
      // حساب الاستخدام الفعلي من المعاملات إذا لزم الأمر
      const calculatedUsage = await this.calculateUsageFromTransactions(walletId);
      
      // تحديث البيانات إذا كان هناك اختلاف
      if (usage.used_transfer !== calculatedUsage.used_transfer || 
          usage.used_withdraw !== calculatedUsage.used_withdraw) {
        
        const currentMonthId = this.getCurrentMonthId();
        const limitsRef = doc(db, 'users', walletId, 'limits', currentMonthId);
        
        await setDoc(limitsRef, {
          used_transfer: calculatedUsage.used_transfer,
          used_withdraw: calculatedUsage.used_withdraw,
          updatedAt: serverTimestamp()
        }, { merge: true });
        
        // إعادة القراءة بعد التحديث
        return await this.getWalletUsage(walletId);
      }
      
      return usage;
    } catch (error) {
      console.error('خطأ في الحصول على الاستخدام مع التحديث:', error);
      return null;
    }
  },

  // حساب المتبقي: remaining = monthly_limit - used_*
  calculateRemaining(usage: WalletUsage): { remainingTransfer: number; remainingWithdraw: number } {
    return {
      remainingTransfer: Math.max(0, usage.monthly_limit - usage.used_transfer),
      remainingWithdraw: Math.max(0, usage.monthly_limit - usage.used_withdraw)
    };
  },

  // التحقق من إمكانية إجراء العملية مع القراءة من قاعدة البيانات
  async canPerformOperation(walletId: string, amount: number, type: 'transfer' | 'withdraw'): Promise<{ canPerform: boolean; message?: string; remaining?: number }> {
    try {
      // قراءة مباشرة من قاعدة البيانات
      const usage = await this.getWalletUsageWithRefresh(walletId);
      if (!usage) {
        return { canPerform: false, message: 'لا يمكن العثور على بيانات الاستخدام للمحفظة' };
      }

      const remaining = this.calculateRemaining(usage);
      
      if (type === 'transfer') {
        if (amount > remaining.remainingTransfer) {
          return { 
            canPerform: false, 
            message: `تجاوز حد التحويل المسموح. المتبقي: ${remaining.remainingTransfer.toLocaleString()} ج.م من أصل ${usage.monthly_limit.toLocaleString()} ج.م`,
            remaining: remaining.remainingTransfer
          };
        }
      }

      if (type === 'withdraw') {
        if (amount > remaining.remainingWithdraw) {
          return { 
            canPerform: false, 
            message: `تجاوز حد السحب المسموح. المتبقي: ${remaining.remainingWithdraw.toLocaleString()} ج.م من أصل ${usage.monthly_limit.toLocaleString()} ج.م`,
            remaining: remaining.remainingWithdraw
          };
        }
      }

      return { canPerform: true };
    } catch (error) {
      console.error('Error checking operation limits:', error);
      return { canPerform: false, message: 'خطأ في التحقق من الحدود' };
    }
  },
  
  // تحديث الاستخدام عند إجراء عملية مع Optimistic UI
  async updateUsage(walletId: string, amount: number, type: 'transfer' | 'withdraw'): Promise<WalletUsage> {
    try {
      // قراءة البيانات الحالية من قاعدة البيانات
      const currentUsage = await this.getWalletUsageWithRefresh(walletId);
      if (!currentUsage) {
        throw new Error('لا يمكن العثور على بيانات الاستخدام للمحفظة');
      }

      // التحقق من الحدود قبل التحديث
      const canPerform = await this.canPerformOperation(walletId, amount, type);
      if (!canPerform.canPerform) {
        throw new Error(canPerform.message || 'لا يمكن إجراء العملية');
      }

      // تحديث الاستخدام
      const newUsedTransfer = type === 'transfer' ? currentUsage.used_transfer + amount : currentUsage.used_transfer;
      const newUsedWithdraw = type === 'withdraw' ? currentUsage.used_withdraw + amount : currentUsage.used_withdraw;

      // كتابة التحديث في Firebase مع await
      const monthId = this.getCurrentMonthId();
      const ref = doc(db, 'users', currentUsage.walletId, 'limits', monthId);
      
      await setDoc(ref, {
        used_transfer: newUsedTransfer,
        used_withdraw: newUsedWithdraw,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // إعادة قراءة البيانات للتأكد من التحديث
      const updatedUsage = await this.getWalletUsageWithRefresh(walletId);
      if (!updatedUsage) {
        throw new Error('فشل في قراءة البيانات المحدثة');
      }

      return updatedUsage;
    } catch (error) {
      console.error('Error updating wallet usage:', error);
      throw error;
    }
  },

  // تصفير الاستخدام مع كتابة مباشرة في Firebase
  async resetWalletUsageManually(walletId: string): Promise<WalletUsage> {
    try {
      const monthId = this.getCurrentMonthId();
      const ref = doc(db, 'users', walletId, 'limits', monthId);
      
      // كتابة التصفير في Firebase مع serverTimestamp
      await setDoc(ref, {
        used_transfer: 0,
        used_withdraw: 0,
        last_reset: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });

      // إعادة قراءة البيانات للتأكد من التحديث
      const updatedUsage = await this.getWalletUsageWithRefresh(walletId);
      if (!updatedUsage) {
        throw new Error('فشل في قراءة البيانات بعد التصفير');
      }

      console.log(`✅ تم تصفير استخدام المحفظة ${walletId} بنجاح`);
      return updatedUsage;
    } catch (error) {
      console.error('Error resetting wallet usage:', error);
      throw error;
    }
  },

  // الحصول على إحصائيات الاستخدام لجميع المحافظ
  async getAllWalletsUsage(merchantUserId: string): Promise<WalletUsage[]> {
    try {
      // الحصول على جميع محافظ التاجر
      const wallets = await merchantWalletService.getByMerchantId(merchantUserId);
      const usagePromises = wallets.map(wallet => this.getWalletUsageWithRefresh(wallet.id));
      const usageResults = await Promise.all(usagePromises);
      
      return usageResults.filter(usage => usage !== null) as WalletUsage[];
    } catch (error) {
      console.error('Error getting all wallets usage:', error);
      return [];
    }
  },




};