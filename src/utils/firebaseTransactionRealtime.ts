import { collection, query, where, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { Transaction } from '@/integrations/firebase/types';
import { toast } from 'sonner';
import { getLastTransactions } from '@/integrations/firebase/functions';

/**
 * جلب آخر المعاملات من قاعدة البيانات
 * @param shopId معرف المحل
 * @param callback دالة لتحديث حالة المعاملات
 */
export const fetchLastTxns = async (shopId: string, callback: (txns: Transaction[] | null) => void) => {
  if (!shopId) {
    console.error('fetchLastTxns: No shopId provided');
    toast.error('خطأ في معرف المتجر');
    callback(null);
    return;
  }

  try {
    console.log(`Fetching last transactions for shop: ${shopId}`);
    // استخدام Cloud Function للحصول على آخر المعاملات
    const result = await getLastTransactions({ walletId: shopId, limit: 20 });
    const txns = result.transactions;
    
    console.log(`Fetched ${txns.length} initial transactions for shop ${shopId}`);
    // استدعاء دالة رد النداء مع المعاملات
    callback(txns);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    toast.error('حدث خطأ أثناء تحميل المعاملات');
    // إرجاع مصفوفة فارغة بدلاً من null لتجنب الأخطاء
    callback([]);
  }
};

/**
 * الاشتراك في تحديثات المعاملات اللحظية
 * @param shopId معرف المحل
 * @param callback دالة لتحديث حالة المعاملات
 * @param txns المعاملات الحالية
 */
export const subscribeRealtime = (shopId: string, callback: (txns: Transaction[]) => void, txns: Transaction[]) => {
  if (!shopId) {
    console.error('subscribeRealtime: No shopId provided');
    toast.error('خطأ في معرف المتجر');
    return () => {};
  }

  try {
    const txnsRef = collection(db, 'transactions');
    const q = query(
      txnsRef,
      where('shopId', '==', shopId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    // إنشاء مستمع للتغييرات
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const changes = snapshot.docChanges();
      const newTxns: Transaction[] = [];

      // معالجة التغييرات
      changes.forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data() as Transaction;
          // تحويل Firestore Timestamp إلى Date
          if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            data.createdAt = data.createdAt.toDate();
          }
          const txn = { ...data, id: change.doc.id };
          
          // التحقق مما إذا كانت المعاملة جديدة حقًا (ليست جزءًا من التحميل الأولي)
          const isNewTxn = !txns.some(t => t.id === txn.id);
          
          if (isNewTxn) {
            console.log('New transaction detected:', txn);
            newTxns.push(txn);
            // إظهار إشعار للمعاملة الجديدة
            toast.success(`معاملة جديدة: ${txn.amount} ${txn.provider}`);
          }
        }
      });

      // إذا كانت هناك معاملات جديدة، قم بتحديث الحالة
      if (newTxns.length > 0) {
        // دمج المعاملات الجديدة مع القائمة الحالية والاحتفاظ بآخر 20 فقط
        const updatedTxns = [...newTxns, ...txns].slice(0, 20);
        callback(updatedTxns);
      }
    }, (error) => {
      console.error('Error in realtime subscription:', error);
      callback(null);
    });
    
    return unsubscribe;
  } catch (error) {
    console.error('Error setting up realtime subscription:', error);
    toast.error('حدث خطأ في إعداد الاشتراك بالتحديثات اللحظية');
    return () => {};
  }
};