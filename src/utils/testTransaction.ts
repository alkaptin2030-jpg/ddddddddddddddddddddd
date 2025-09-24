// import { logEvent } from 'firebase/analytics';
// import { analytics } from '@/firebase';

// Test transaction data
export const testTransferData = {
  senderMsisdn: '01012345678',
  receiverMsisdn: '01098765432',
  amount: 1000,
  note: 'اختبار تحويل 1000 جنيه'
};

const testWithdrawData = {
  senderMsisdn: '01012345678',
  receiverMsisdn: '01098765432',
  amount: 1000,
  note: 'اختبار سحب 1000 جنيه'
};

// محاكاة دالة معالجة المعاملات محلياً
const simulateTransaction = async (data: any) => {
  // محاكاة تأخير الشبكة
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
  
  const { op, senderMsisdn, receiverMsisdn, amount, note } = data;
  
  // التحقق من صحة البيانات
  if (!op || !senderMsisdn || !receiverMsisdn || !amount) {
    throw new Error('بيانات غير مكتملة');
  }
  
  if (amount <= 0) {
    throw new Error('المبلغ يجب أن يكون أكبر من صفر');
  }
  
  const commission = op === 'withdraw' ? Math.round(amount * 0.01 * 100) / 100 : 0; // 10 في الألف للسحب، 0 للتحويل
  
  return {
    id: `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    shopId: 'test-shop',
    type: op,
    sender_msisdn: senderMsisdn,
    receiver_msisdn: receiverMsisdn,
    amount: amount,
    commission: commission,
    profit: commission,
    note: note,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    isTest: true
  };
};

// Test transfer transaction
export const testTransferTransaction = async () => {
  console.log('🔄 بدء اختبار عملية التحويل...');
  
  try {
    const result = await simulateTransaction({
      op: 'transfer',
      ...testTransferData
    });

    // Log analytics event (معطل مؤقتاً)
    // logEvent(analytics, 'test_transfer_completed', {
    //   amount: testTransferData.amount,
    //   sender: testTransferData.senderMsisdn,
    //   receiver: testTransferData.receiverMsisdn
    // });

    console.log('✅ نجح اختبار التحويل:', result);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('❌ فشل اختبار التحويل:', error);
    return { success: false, error: error.message };
  }
};

// Test withdraw transaction
export const testWithdrawTransaction = async () => {
  console.log('🔄 بدء اختبار عملية السحب...');
  
  try {
    const result = await simulateTransaction({
      op: 'withdraw',
      ...testWithdrawData
    });

    // Calculate commission (10 في الألف)
    const commission = Math.round(testWithdrawData.amount * 0.01 * 100) / 100;

    // Log analytics event (معطل مؤقتاً)
    // logEvent(analytics, 'test_withdraw_completed', {
    //   amount: testWithdrawData.amount,
    //   commission: commission,
    //   sender: testWithdrawData.senderMsisdn,
    //   receiver: testWithdrawData.receiverMsisdn
    // });

    console.log('✅ نجح اختبار السحب:', result);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('❌ فشل اختبار السحب:', error);
    return { success: false, error: error.message };
  }
};

// Run both tests
export const runTransactionTests = async () => {
  console.log('🧪 بدء اختبار المعاملات...');
  
  const transferResult = await testTransferTransaction();
  await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
  const withdrawResult = await testWithdrawTransaction();
  
  const results = {
    transfer: transferResult,
    withdraw: withdrawResult,
    allPassed: transferResult.success && withdrawResult.success
  };
  
  if (results.allPassed) {
    console.log('🎉 نجحت جميع اختبارات المعاملات!');
  } else {
    console.log('⚠️ فشل في بعض اختبارات المعاملات');
  }
  
  return results;
};

// Export test data for manual testing
export { testWithdrawData };