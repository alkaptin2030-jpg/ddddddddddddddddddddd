// خدمة إدارة التقارير والإحصائيات منفصلة عن حدود المحافظ

export interface ReportsData {
  lastDailyResetDate: Date | null;
  lastMonthlyResetDate: Date | null;
  hiddenDailyTransactionIds: string[];
  hiddenMonthlyTransactionIds: string[];
}

export const reportsService = {
  // فحص ما إذا كان يجب تصفير التقارير اليومية
  shouldResetDailyReports: (lastResetDate: Date | null): boolean => {
    if (!lastResetDate) {
      return true; // أول مرة - يجب التصفير
    }

    const now = new Date();
    const lastReset = new Date(lastResetDate);
    
    // فحص إذا كان يوم جديد (بعد منتصف الليل)
    const isDifferentDay = now.toDateString() !== lastReset.toDateString();
    
    return isDifferentDay;
  },

  // فحص ما إذا كان يجب تصفير التقارير الشهرية
  shouldResetMonthlyReports: (lastResetDate: Date | null): boolean => {
    if (!lastResetDate) {
      return true; // أول مرة - يجب التصفير
    }

    const now = new Date();
    const lastReset = new Date(lastResetDate);
    
    // فحص إذا كان اليوم الحالي هو الأول من الشهر وآخر تصفير كان في شهر مختلف
    const isFirstDayOfMonth = now.getDate() === 1;
    const isDifferentMonth = now.getMonth() !== lastReset.getMonth() || 
                            now.getFullYear() !== lastReset.getFullYear();
    
    return isFirstDayOfMonth && isDifferentMonth;
  },

  // تصفير التقارير تلقائياً إذا كان مطلوباً
  autoResetReportsIfNeeded: (userId?: string): { dailyReset: boolean; monthlyReset: boolean } => {
    try {
      const reportsKey = userId ? `reportsData_${userId}` : 'reportsData';
      const savedReportsData = localStorage.getItem(reportsKey);
      let reportsData: ReportsData = {
        lastDailyResetDate: null,
        lastMonthlyResetDate: null,
        hiddenDailyTransactionIds: [],
        hiddenMonthlyTransactionIds: []
      };

      if (savedReportsData) {
        const parsed = JSON.parse(savedReportsData);
        reportsData = {
          lastDailyResetDate: parsed.lastDailyResetDate ? new Date(parsed.lastDailyResetDate) : null,
          lastMonthlyResetDate: parsed.lastMonthlyResetDate ? new Date(parsed.lastMonthlyResetDate) : null,
          hiddenDailyTransactionIds: parsed.hiddenDailyTransactionIds || [],
          hiddenMonthlyTransactionIds: parsed.hiddenMonthlyTransactionIds || []
        };
      }

      let dailyReset = false;
      let monthlyReset = false;

      // فحص التصفير اليومي
      if (reportsService.shouldResetDailyReports(reportsData.lastDailyResetDate)) {
        reportsData.hiddenDailyTransactionIds = [];
        reportsData.lastDailyResetDate = new Date();
        dailyReset = true;
        console.log('تم تصفير التقارير اليومية تلقائياً');
      }

      // فحص التصفير الشهري
      if (reportsService.shouldResetMonthlyReports(reportsData.lastMonthlyResetDate)) {
        reportsData.hiddenMonthlyTransactionIds = [];
        reportsData.lastMonthlyResetDate = new Date();
        monthlyReset = true;
        console.log('تم تصفير التقارير الشهرية تلقائياً');
      }

      // حفظ البيانات المحدثة
      localStorage.setItem(reportsKey, JSON.stringify(reportsData));
      
      return { dailyReset, monthlyReset };
    } catch (error) {
      console.error('خطأ في التصفير التلقائي للتقارير:', error);
      return { dailyReset: false, monthlyReset: false };
    }
  },

  // تصفير التقارير يدوياً
  resetReportsManually: (type: 'daily' | 'monthly', transactions: any[], userId?: string): string[] => {
    try {
      const reportsKey = userId ? `reportsData_${userId}` : 'reportsData';
      const savedReportsData = localStorage.getItem(reportsKey);
      let reportsData: ReportsData = {
        lastDailyResetDate: null,
        lastMonthlyResetDate: null,
        hiddenDailyTransactionIds: [],
        hiddenMonthlyTransactionIds: []
      };

      if (savedReportsData) {
        const parsed = JSON.parse(savedReportsData);
        reportsData = {
          lastDailyResetDate: parsed.lastDailyResetDate ? new Date(parsed.lastDailyResetDate) : null,
          lastMonthlyResetDate: parsed.lastMonthlyResetDate ? new Date(parsed.lastMonthlyResetDate) : null,
          hiddenDailyTransactionIds: parsed.hiddenDailyTransactionIds || [],
          hiddenMonthlyTransactionIds: parsed.hiddenMonthlyTransactionIds || []
        };
      }

      let transactionIdsToHide: string[] = [];

      if (type === 'daily') {
        // إخفاء معاملات اليوم الحالي فقط
        const today = new Date().toDateString();
        transactionIdsToHide = transactions
          .filter(tx => new Date(tx.createdAt).toDateString() === today)
          .map(tx => tx.id);
        
        reportsData.hiddenDailyTransactionIds = [...new Set([...reportsData.hiddenDailyTransactionIds, ...transactionIdsToHide])];
        reportsData.lastDailyResetDate = new Date();
      } else {
        // إخفاء معاملات الشهر الحالي فقط
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        transactionIdsToHide = transactions
          .filter(tx => {
            const txDate = new Date(tx.createdAt);
            return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
          })
          .map(tx => tx.id);
        
        reportsData.hiddenMonthlyTransactionIds = [...new Set([...reportsData.hiddenMonthlyTransactionIds, ...transactionIdsToHide])];
        reportsData.lastMonthlyResetDate = new Date();
      }

      // حفظ البيانات المحدثة
      localStorage.setItem(reportsKey, JSON.stringify(reportsData));
      
      console.log(`تم تصفير التقارير ${type === 'daily' ? 'اليومية' : 'الشهرية'} يدوياً`);
      return transactionIdsToHide;
    } catch (error) {
      console.error('خطأ في التصفير اليدوي للتقارير:', error);
      return [];
    }
  },

  // الحصول على بيانات التقارير
  getReportsData: (userId?: string): ReportsData => {
    try {
      const reportsKey = userId ? `reportsData_${userId}` : 'reportsData';
      const savedData = localStorage.getItem(reportsKey);
      if (!savedData) {
        return {
          lastDailyResetDate: null,
          lastMonthlyResetDate: null,
          hiddenDailyTransactionIds: [],
          hiddenMonthlyTransactionIds: []
        };
      }

      const parsed = JSON.parse(savedData);
      return {
        lastDailyResetDate: parsed.lastDailyResetDate ? new Date(parsed.lastDailyResetDate) : null,
        lastMonthlyResetDate: parsed.lastMonthlyResetDate ? new Date(parsed.lastMonthlyResetDate) : null,
        hiddenDailyTransactionIds: parsed.hiddenDailyTransactionIds || [],
        hiddenMonthlyTransactionIds: parsed.hiddenMonthlyTransactionIds || []
      };
    } catch (error) {
      console.error('خطأ في قراءة بيانات التقارير:', error);
      return {
        lastDailyResetDate: null,
        lastMonthlyResetDate: null,
        hiddenDailyTransactionIds: [],
        hiddenMonthlyTransactionIds: []
      };
    }
  },

  // تصفية المعاملات المخفية
  filterVisibleTransactions: (transactions: any[], type: 'daily' | 'monthly', userId?: string): any[] => {
    try {
      const reportsData = reportsService.getReportsData(userId);
      const hiddenIds = type === 'daily' 
        ? reportsData.hiddenDailyTransactionIds 
        : reportsData.hiddenMonthlyTransactionIds;
      
      return transactions.filter(tx => !hiddenIds.includes(tx.id));
    } catch (error) {
      console.error('خطأ في تصفية المعاملات:', error);
      return transactions;
    }
  }
};