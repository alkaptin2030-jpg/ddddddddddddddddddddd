/**
 * خدمة إدارة عمليات التحويل والسحب بين المحافظ وصندوق النقدية
 * 
 * هذه الخدمة تتعامل مع:
 * 1. التحويل: خصم من إجمالي المحافظ وإضافة لصندوق النقدية
 * 2. السحب: خصم من صندوق النقدية وإضافة لإجمالي المحافظ
 */

export interface WalletBalance {
  [walletId: string]: number;
}

export interface TransactionResult {
  success: boolean;
  newCashBalance: number;
  newWalletBalances: WalletBalance;
  message: string;
  error?: string;
}

export interface TransferOperation {
  amount: number;
  currentCashBalance: number;
  currentWalletBalances: WalletBalance;
  wallets: Array<{ id: string; name: string; isDefault?: boolean }>;
}

export interface WithdrawOperation {
  amount: number;
  currentCashBalance: number;
  currentWalletBalances: WalletBalance;
  wallets: Array<{ id: string; name: string; isDefault?: boolean }>;
}

export class WalletCashService {
  
  /**
   * عملية التحويل: خصم من إجمالي المحافظ وإضافة لصندوق النقدية
   * @param operation بيانات عملية التحويل
   * @returns نتيجة العملية
   */
  static processTransfer(operation: TransferOperation): TransactionResult {
    const { amount, currentCashBalance, currentWalletBalances, wallets } = operation;
    
    // التحقق من صحة المبلغ
    if (amount <= 0) {
      return {
        success: false,
        newCashBalance: currentCashBalance,
        newWalletBalances: currentWalletBalances,
        message: "المبلغ يجب أن يكون أكبر من الصفر",
        error: "INVALID_AMOUNT"
      };
    }

    // حساب إجمالي الرصيد المتاح في المحافظ
    const totalAvailableBalance = wallets.reduce((total, wallet) => {
      const balance = currentWalletBalances[wallet.id] || 0;
      return total + balance;
    }, 0);

    // إنشاء نسخة من أرصدة المحافظ للتعديل عليها
    const newWalletBalances = { ...currentWalletBalances };
    let remainingAmount = amount;
    
    // خصم المبلغ من المحافظ بالترتيب
    for (const wallet of wallets) {
      if (remainingAmount <= 0) break;
      
      const currentBalance = newWalletBalances[wallet.id] || 0;
      const deductAmount = Math.min(Math.max(currentBalance, 0), remainingAmount);
      
      if (deductAmount > 0) {
        newWalletBalances[wallet.id] = currentBalance - deductAmount;
        remainingAmount -= deductAmount;
      }
    }

    // إذا لم يكن هناك رصيد كافي، خصم من المحافظ حتى لو أصبحت سالبة
    if (remainingAmount > 0) {
      // خصم المبلغ المتبقي من المحفظة الافتراضية أو الأولى
      const defaultWallet = wallets.find(w => w.isDefault) || wallets[0];
      if (defaultWallet) {
        const currentBalance = newWalletBalances[defaultWallet.id] || 0;
        newWalletBalances[defaultWallet.id] = currentBalance - remainingAmount;
      }
    }

    // إضافة المبلغ لصندوق النقدية
    const newCashBalance = currentCashBalance + amount;

    // تحديد رسالة التحذير إذا كان الرصيد غير كافي
    let message = "تم التحويل بنجاح";
    if (totalAvailableBalance < amount) {
      message = `تم التحويل بنجاح مع تحذير: الرصيد المتاح في المحافظ (${totalAvailableBalance} جنيه) كان أقل من المبلغ المطلوب (${amount} جنيه). بعض المحافظ أصبحت بأرصدة سالبة.`;
    }

    return {
      success: true,
      newCashBalance,
      newWalletBalances,
      message
    };
  }

  /**
   * عملية السحب: خصم من صندوق النقدية وإضافة لإجمالي المحافظ
   * @param operation بيانات عملية السحب
   * @returns نتيجة العملية
   */
  static processWithdraw(operation: WithdrawOperation): TransactionResult {
    const { amount, currentCashBalance, currentWalletBalances, wallets } = operation;
    
    // التحقق من صحة المبلغ
    if (amount <= 0) {
      return {
        success: false,
        newCashBalance: currentCashBalance,
        newWalletBalances: currentWalletBalances,
        message: "المبلغ يجب أن يكون أكبر من الصفر",
        error: "INVALID_AMOUNT"
      };
    }

    // التحقق من وجود رصيد كافي في صندوق النقدية
    if (currentCashBalance < amount) {
      return {
        success: false,
        newCashBalance: currentCashBalance,
        newWalletBalances: currentWalletBalances,
        message: `رصيد غير كافي في صندوق النقدية. الرصيد المتاح: ${currentCashBalance} جنيه، المبلغ المطلوب: ${amount} جنيه`,
        error: "INSUFFICIENT_CASH_BALANCE"
      };
    }

    // خصم المبلغ من صندوق النقدية
    const newCashBalance = currentCashBalance - amount;

    // إضافة المبلغ للمحافظ (للمحفظة الافتراضية أو الأولى)
    const newWalletBalances = { ...currentWalletBalances };
    const defaultWallet = wallets.find(w => w.isDefault) || wallets[0];
    
    if (defaultWallet) {
      const currentBalance = newWalletBalances[defaultWallet.id] || 0;
      newWalletBalances[defaultWallet.id] = currentBalance + amount;
    } else {
      return {
        success: false,
        newCashBalance: currentCashBalance,
        newWalletBalances: currentWalletBalances,
        message: "لا توجد محافظ متاحة لإضافة المبلغ إليها",
        error: "NO_WALLETS_AVAILABLE"
      };
    }

    return {
      success: true,
      newCashBalance,
      newWalletBalances,
      message: `تم السحب بنجاح. تم إضافة ${amount} جنيه إلى محفظة ${defaultWallet.name}`
    };
  }

  /**
   * التحقق من صحة البيانات قبل إجراء العملية
   * @param amount المبلغ
   * @param wallets قائمة المحافظ
   * @returns true إذا كانت البيانات صحيحة
   */
  static validateOperation(amount: number, wallets: Array<{ id: string; name: string }>): { valid: boolean; error?: string } {
    if (amount <= 0) {
      return { valid: false, error: "المبلغ يجب أن يكون أكبر من الصفر" };
    }

    if (!wallets || wallets.length === 0) {
      return { valid: false, error: "لا توجد محافظ متاحة" };
    }

    return { valid: true };
  }

  /**
   * حساب إجمالي أرصدة المحافظ
   * @param walletBalances أرصدة المحافظ
   * @returns إجمالي الأرصدة
   */
  static calculateTotalWalletBalance(walletBalances: WalletBalance): number {
    return Object.values(walletBalances).reduce((total, balance) => total + balance, 0);
  }

  /**
   * دالة خصم من إجمالي المحافظ وإضافة لصندوق النقدية (التحويل)
   * @param amount المبلغ المراد تحويله
   * @param currentCashBalance الرصيد الحالي لصندوق النقدية
   * @param currentWalletBalances الأرصدة الحالية للمحافظ
   * @param wallets قائمة المحافظ
   * @returns نتيجة العملية
   */
  static deductFromWalletsAddToCash(
    amount: number,
    currentCashBalance: number,
    currentWalletBalances: WalletBalance,
    wallets: Array<{ id: string; name: string; isDefault?: boolean }>
  ): TransactionResult {
    return this.processTransfer({
      amount,
      currentCashBalance,
      currentWalletBalances,
      wallets
    });
  }

  /**
   * دالة خصم من صندوق النقدية وإضافة لإجمالي المحافظ (السحب)
   * @param amount المبلغ المراد سحبه
   * @param currentCashBalance الرصيد الحالي لصندوق النقدية
   * @param currentWalletBalances الأرصدة الحالية للمحافظ
   * @param wallets قائمة المحافظ
   * @returns نتيجة العملية
   */
  static deductFromCashAddToWallets(
    amount: number,
    currentCashBalance: number,
    currentWalletBalances: WalletBalance,
    wallets: Array<{ id: string; name: string; isDefault?: boolean }>
  ): TransactionResult {
    return this.processWithdraw({
      amount,
      currentCashBalance,
      currentWalletBalances,
      wallets
    });
  }

  /**
   * دالة مساعدة لتطبيق نتائج العملية على البيانات الفعلية
   * @param result نتيجة العملية
   * @param updateCashBalance دالة تحديث رصيد النقدية
   * @param updateWalletBalances دالة تحديث أرصدة المحافظ
   */
  static applyTransactionResult(
    result: TransactionResult,
    updateCashBalance: (newBalance: number) => void,
    updateWalletBalances: (newBalances: WalletBalance) => void
  ): void {
    if (result.success) {
      updateCashBalance(result.newCashBalance);
      updateWalletBalances(result.newWalletBalances);
    }
  }

  /**
   * دالة للتحقق من إمكانية إجراء العملية
   * @param amount المبلغ
   * @param operationType نوع العملية (transfer أو withdraw)
   * @param currentCashBalance الرصيد الحالي لصندوق النقدية
   * @param currentWalletBalances الأرصدة الحالية للمحافظ
   * @returns معلومات التحقق
   */
  static validateTransaction(
    amount: number,
    operationType: 'transfer' | 'withdraw',
    currentCashBalance: number,
    currentWalletBalances: WalletBalance
  ): { isValid: boolean; warning?: string; error?: string } {
    if (amount <= 0) {
      return {
        isValid: false,
        error: "المبلغ يجب أن يكون أكبر من الصفر"
      };
    }

    if (operationType === 'transfer') {
      const totalWalletBalance = this.calculateTotalWalletBalance(currentWalletBalances);
      if (totalWalletBalance < amount) {
        return {
          isValid: true,
          warning: `الرصيد المتاح في المحافظ (${totalWalletBalance} جنيه) أقل من المبلغ المطلوب (${amount} جنيه). ستصبح بعض المحافظ بأرصدة سالبة.`
        };
      }
    } else if (operationType === 'withdraw') {
      if (currentCashBalance < amount) {
        return {
          isValid: false,
          error: `الرصيد المتاح في صندوق النقدية (${currentCashBalance} جنيه) غير كافي للمبلغ المطلوب (${amount} جنيه)`
        };
      }
    }

    return { isValid: true };
  }

  /**
   * الحصول على تفاصيل توزيع الخصم على المحافظ (للمعاينة فقط)
   * @param amount المبلغ المراد خصمه
   * @param currentWalletBalances أرصدة المحافظ الحالية
   * @param wallets قائمة المحافظ
   * @returns تفاصيل التوزيع
   */
  static getDeductionPreview(
    amount: number, 
    currentWalletBalances: WalletBalance, 
    wallets: Array<{ id: string; name: string; isDefault?: boolean }>
  ): Array<{ walletId: string; walletName: string; currentBalance: number; deductedAmount: number; newBalance: number }> {
    const preview: Array<{ walletId: string; walletName: string; currentBalance: number; deductedAmount: number; newBalance: number }> = [];
    let remainingAmount = amount;

    // خصم من المحافظ بالترتيب
    for (const wallet of wallets) {
      if (remainingAmount <= 0) break;
      
      const currentBalance = currentWalletBalances[wallet.id] || 0;
      const deductAmount = Math.min(Math.max(currentBalance, 0), remainingAmount);
      
      if (deductAmount > 0) {
        preview.push({
          walletId: wallet.id,
          walletName: wallet.name,
          currentBalance,
          deductedAmount: deductAmount,
          newBalance: currentBalance - deductAmount
        });
        remainingAmount -= deductAmount;
      }
    }

    // إذا لم يكن هناك رصيد كافي، خصم من المحفظة الافتراضية
    if (remainingAmount > 0) {
      const defaultWallet = wallets.find(w => w.isDefault) || wallets[0];
      if (defaultWallet) {
        const currentBalance = currentWalletBalances[defaultWallet.id] || 0;
        const existingPreview = preview.find(p => p.walletId === defaultWallet.id);
        
        if (existingPreview) {
          existingPreview.deductedAmount += remainingAmount;
          existingPreview.newBalance -= remainingAmount;
        } else {
          preview.push({
            walletId: defaultWallet.id,
            walletName: defaultWallet.name,
            currentBalance,
            deductedAmount: remainingAmount,
            newBalance: currentBalance - remainingAmount
          });
        }
      }
    }

    return preview;
  }
}

export default WalletCashService;