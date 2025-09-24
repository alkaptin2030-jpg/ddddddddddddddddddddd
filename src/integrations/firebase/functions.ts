import { getFunctions, httpsCallable } from 'firebase/functions';
import { functions } from '../../firebase';
import { Transaction } from './types';

// واجهة بيانات الحصول على آخر المعاملات
interface GetLastTransactionsData {
  limit?: number;
  walletId?: string;
  lineId?: string;
  merchantUserId?: string;
}

// واجهة نتيجة الحصول على آخر المعاملات
interface GetLastTransactionsResult {
  transactions: Transaction[];
}

// واجهات البيانات للوظائف الإضافية
interface CancelTransactionData {
  transactionId: string;
  reason: string;
  cancelledBy: string;
}

interface UpdateTransactionStatusData {
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  updatedBy: string;
  note?: string;
}

// واجهات النتائج للوظائف الإضافية
interface CancelTransactionResult {
  success: boolean;
  message?: string;
}

interface UpdateTransactionStatusResult {
  success: boolean;
  message?: string;
}

// استخدام خدمة Functions المُهيأة مسبقاً
// const functions = getFunctions(app); // تم استيرادها من firebase.ts

// واجهة بيانات تسجيل المعاملة
interface RecordTransactionData {
  lineId: string;
  walletId: string;
  txnType: 'send' | 'receive';
  amount: number;
  senderMsisdn?: string;
  receiverMsisdn?: string;
  reference?: string;
}

// واجهة نتيجة تسجيل المعاملة
interface RecordTransactionResult {
  id: string;
  shopId: string;
  lineId: string;
  walletId: string;
  merchantUserId: string;
  provider: string;
  txnType: 'send' | 'receive';
  amount: number;
  commission: number;
  profit: number;
  sender_msisdn: string;
  receiver_msisdn: string;
  reference: string | null;
  status: 'confirmed';
  createdAt: string;
}

/**
 * تسجيل معاملة جديدة باستخدام Cloud Function
 * @param data بيانات المعاملة
 * @returns وعد بنتيجة المعاملة
 */
export const recordTransaction = async (data: RecordTransactionData): Promise<RecordTransactionResult> => {
  try {
    // استدعاء دالة Cloud Function
    const recordTransactionFn = httpsCallable<RecordTransactionData, RecordTransactionResult>(
      functions,
      'recordTransaction'
    );

    // تنفيذ الاستدعاء
    const result = await recordTransactionFn(data);
    
    // إرجاع البيانات
    return result.data;
  } catch (error: any) {
    console.error('Error recording transaction:', error);
    
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code === 'functions/unauthenticated') {
      throw new Error('يجب تسجيل الدخول لتسجيل المعاملة');
    } else if (error.code === 'functions/invalid-argument') {
      throw new Error('بيانات المعاملة غير صالحة: ' + error.message);
    } else if (error.code === 'functions/resource-exhausted') {
      throw new Error('تم تجاوز الحد: ' + error.message);
    } else if (error.code === 'functions/failed-precondition') {
      throw new Error('شرط مسبق غير محقق: ' + error.message);
    } else {
      throw new Error('حدث خطأ أثناء تسجيل المعاملة: ' + (error.message || 'خطأ غير معروف'));
    }
  }
};

/**
 * إلغاء معاملة باستخدام Cloud Function
 * @param data بيانات إلغاء المعاملة
 * @returns وعد بنتيجة العملية
 */
export const cancelTransaction = async (data: CancelTransactionData): Promise<CancelTransactionResult> => {
  try {
    // استدعاء دالة Cloud Function
    const cancelTransactionFn = httpsCallable<CancelTransactionData, CancelTransactionResult>(
      functions,
      'cancelTransaction'
    );

    // تنفيذ الاستدعاء
    const result = await cancelTransactionFn(data);
    
    // إرجاع البيانات
    return result.data;
  } catch (error: any) {
    console.error('Error cancelling transaction:', error);
    
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code === 'functions/unauthenticated') {
      throw new Error('يجب تسجيل الدخول لإلغاء المعاملة');
    } else if (error.code === 'functions/invalid-argument') {
      throw new Error('بيانات الإلغاء غير صالحة: ' + error.message);
    } else if (error.code === 'functions/not-found') {
      throw new Error('المعاملة غير موجودة: ' + error.message);
    } else if (error.code === 'functions/permission-denied') {
      throw new Error('ليس لديك صلاحية لإلغاء هذه المعاملة: ' + error.message);
    } else {
      throw new Error('حدث خطأ أثناء إلغاء المعاملة: ' + (error.message || 'خطأ غير معروف'));
    }
  }
};

/**
 * تحديث حالة معاملة باستخدام Cloud Function
 * @param data بيانات تحديث الحالة
 * @returns وعد بنتيجة العملية
 */
/**
 * الحصول على آخر المعاملات باستخدام Cloud Function
 * @param data بيانات الاستعلام
 * @returns وعد بقائمة المعاملات
 */
export const getLastTransactions = async (data: GetLastTransactionsData = {}): Promise<GetLastTransactionsResult> => {
  try {
    // استدعاء دالة Cloud Function
    const getLastTransactionsFn = httpsCallable<GetLastTransactionsData, GetLastTransactionsResult>(
      functions,
      'getLastTransactions'
    );

    // تنفيذ الاستدعاء
    const result = await getLastTransactionsFn(data);
    
    // إرجاع البيانات
    return result.data;
  } catch (error: any) {
    console.error('Error getting last transactions:', error);
    
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code === 'functions/unauthenticated') {
      throw new Error('يجب تسجيل الدخول للوصول إلى المعاملات');
    } else if (error.code === 'functions/invalid-argument') {
      throw new Error('بيانات الاستعلام غير صالحة: ' + error.message);
    } else if (error.code === 'functions/permission-denied') {
      throw new Error('ليس لديك صلاحية للوصول إلى هذه المعاملات: ' + error.message);
    } else {
      throw new Error('حدث خطأ أثناء جلب المعاملات: ' + (error.message || 'خطأ غير معروف'));
    }
  }
};

export const updateTransactionStatus = async (data: UpdateTransactionStatusData): Promise<UpdateTransactionStatusResult> => {
  try {
    // استدعاء دالة Cloud Function
    const updateStatusFn = httpsCallable<UpdateTransactionStatusData, UpdateTransactionStatusResult>(
      functions,
      'updateTransactionStatus'
    );

    // تنفيذ الاستدعاء
    const result = await updateStatusFn(data);
    
    // إرجاع البيانات
    return result.data;
  } catch (error: any) {
    console.error('Error updating transaction status:', error);
    
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code === 'functions/unauthenticated') {
      throw new Error('يجب تسجيل الدخول لتحديث حالة المعاملة');
    } else if (error.code === 'functions/invalid-argument') {
      throw new Error('بيانات التحديث غير صالحة: ' + error.message);
    } else if (error.code === 'functions/not-found') {
      throw new Error('المعاملة غير موجودة: ' + error.message);
    } else if (error.code === 'functions/permission-denied') {
      throw new Error('ليس لديك صلاحية لتحديث حالة هذه المعاملة: ' + error.message);
    } else {
      throw new Error('حدث خطأ أثناء تحديث حالة المعاملة: ' + (error.message || 'خطأ غير معروف'));
    }
  }
};