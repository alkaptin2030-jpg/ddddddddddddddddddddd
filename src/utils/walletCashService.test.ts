/**
 * اختبار بسيط للتأكد من صحة منطق النظام
 */

// محاكاة الخدمة للاختبار
class TestWalletCashService {
  static calculateTotalWalletBalance(walletBalances: Record<string, number>): number {
    return Object.values(walletBalances).reduce((total, balance) => total + balance, 0);
  }

  static validateTransaction(
    amount: number,
    operationType: 'transfer' | 'withdraw',
    currentCashBalance: number,
    currentWalletBalances: Record<string, number>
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

  static processTransfer(
    amount: number,
    currentCashBalance: number,
    currentWalletBalances: Record<string, number>,
    wallets: Array<{ id: string; name: string; isDefault?: boolean }>
  ) {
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
      const defaultWallet = wallets.find(w => w.isDefault) || wallets[0];
      if (defaultWallet) {
        const currentBalance = newWalletBalances[defaultWallet.id] || 0;
        newWalletBalances[defaultWallet.id] = currentBalance - remainingAmount;
      }
    }

    // إضافة المبلغ لصندوق النقدية
    const newCashBalance = currentCashBalance + amount;

    return {
      success: true,
      newCashBalance,
      newWalletBalances,
      message: "تم التحويل بنجاح"
    };
  }

  static processWithdraw(
    amount: number,
    currentCashBalance: number,
    currentWalletBalances: Record<string, number>,
    wallets: Array<{ id: string; name: string; isDefault?: boolean }>
  ) {
    if (currentCashBalance < amount) {
      return {
        success: false,
        newCashBalance: currentCashBalance,
        newWalletBalances: currentWalletBalances,
        message: "رصيد غير كافي في صندوق النقدية",
        error: "INSUFFICIENT_CASH"
      };
    }

    const newCashBalance = currentCashBalance - amount;
    const newWalletBalances = { ...currentWalletBalances };
    
    // إضافة المبلغ للمحفظة الافتراضية أو الأولى
    const defaultWallet = wallets.find(w => w.isDefault) || wallets[0];
    
    if (defaultWallet) {
      const currentBalance = newWalletBalances[defaultWallet.id] || 0;
      newWalletBalances[defaultWallet.id] = currentBalance + amount;
    }

    return {
      success: true,
      newCashBalance,
      newWalletBalances,
      message: `تم السحب بنجاح. تم إضافة ${amount} جنيه إلى محفظة ${defaultWallet?.name}`
    };
  }
}

// بيانات اختبار
const testWallets = [
  { id: 'wallet1', name: 'المحفظة الأولى', isDefault: true },
  { id: 'wallet2', name: 'المحفظة الثانية' },
  { id: 'wallet3', name: 'المحفظة الثالثة' }
];

const testWalletBalances = {
  'wallet1': 1000,
  'wallet2': 500,
  'wallet3': 300
};

console.log('🧪 بدء اختبارات النظام');
console.log('='.repeat(50));

// اختبار 1: حساب إجمالي المحافظ
console.log('اختبار 1: حساب إجمالي المحافظ');
const totalBalance = TestWalletCashService.calculateTotalWalletBalance(testWalletBalances);
console.log(`إجمالي أرصدة المحافظ: ${totalBalance} جنيه`);
console.log(`متوقع: 1800 جنيه`);
console.log(`النتيجة: ${totalBalance === 1800 ? '✅ نجح' : '❌ فشل'}`);
console.log('-'.repeat(30));

// اختبار 2: عملية تحويل عادية
console.log('اختبار 2: عملية تحويل عادية (800 جنيه)');
const transferResult = TestWalletCashService.processTransfer(800, 200, testWalletBalances, testWallets);
console.log('نتيجة التحويل:', transferResult);
console.log(`رصيد النقدية الجديد: ${transferResult.newCashBalance} (متوقع: 1000)`);
console.log(`النتيجة: ${transferResult.success && transferResult.newCashBalance === 1000 ? '✅ نجح' : '❌ فشل'}`);
console.log('-'.repeat(30));

// اختبار 3: عملية سحب عادية
console.log('اختبار 3: عملية سحب عادية (500 جنيه)');
const withdrawResult = TestWalletCashService.processWithdraw(500, 1000, transferResult.newWalletBalances, testWallets);
console.log('نتيجة السحب:', withdrawResult);
console.log(`رصيد النقدية الجديد: ${withdrawResult.newCashBalance} (متوقع: 500)`);
console.log(`النتيجة: ${withdrawResult.success && withdrawResult.newCashBalance === 500 ? '✅ نجح' : '❌ فشل'}`);
console.log('-'.repeat(30));

// اختبار 4: التحقق من صحة العمليات
console.log('اختبار 4: التحقق من صحة العمليات');

// مبلغ سالب
const invalidTest = TestWalletCashService.validateTransaction(-100, 'transfer', 1000, testWalletBalances);
console.log(`مبلغ سالب: ${!invalidTest.isValid ? '✅ نجح' : '❌ فشل'}`);

// سحب بدون رصيد كافي
const insufficientCashTest = TestWalletCashService.validateTransaction(2000, 'withdraw', 500, testWalletBalances);
console.log(`سحب بدون رصيد كافي: ${!insufficientCashTest.isValid ? '✅ نجح' : '❌ فشل'}`);

// تحويل برصيد غير كافي (يجب أن يعطي تحذير)
const insufficientWalletTest = TestWalletCashService.validateTransaction(3000, 'transfer', 500, testWalletBalances);
console.log(`تحويل برصيد غير كافي: ${insufficientWalletTest.isValid && insufficientWalletTest.warning ? '✅ نجح' : '❌ فشل'}`);

console.log('='.repeat(50));
console.log('✅ انتهت جميع الاختبارات');

export {};