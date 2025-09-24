import { supabase } from '@/integrations/supabase/client';
import { db } from '@/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';

/**
 * أداة مساعدة لترحيل البيانات من Supabase إلى Firebase
 * يمكن استخدام هذه الأداة لنقل البيانات الموجودة في Supabase إلى Firebase
 */

/**
 * ترحيل ملفات المستخدمين الشخصية
 */
export const migrateProfiles = async () => {
  try {
    // جلب جميع الملفات الشخصية من Supabase
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*');

    if (error) {
      console.error('Error fetching profiles from Supabase:', error);
      toast.error('فشل في جلب الملفات الشخصية من Supabase');
      return { success: false, error };
    }

    if (!profiles || profiles.length === 0) {
      toast.info('لا توجد ملفات شخصية للترحيل');
      return { success: true, count: 0 };
    }

    // ترحيل كل ملف شخصي إلى Firebase
    let successCount = 0;
    for (const profile of profiles) {
      try {
        await setDoc(doc(db, 'profiles', profile.user_id), {
          userId: profile.user_id,
          shopId: profile.shop_id,
          role: profile.role,
          fullName: profile.full_name,
          phone: profile.phone,
          createdAt: serverTimestamp()
        });
        successCount++;
      } catch (profileError) {
        console.error(`Error migrating profile ${profile.user_id}:`, profileError);
      }
    }

    toast.success(`تم ترحيل ${successCount} من ${profiles.length} ملف شخصي`);
    return { success: true, count: successCount };
  } catch (error) {
    console.error('Error in profile migration process:', error);
    toast.error('حدث خطأ أثناء عملية ترحيل الملفات الشخصية');
    return { success: false, error };
  }
};

/**
 * ترحيل المحلات
 */
export const migrateShops = async () => {
  try {
    // جلب جميع المحلات من Supabase
    const { data: shops, error } = await supabase
      .from('shops')
      .select('*');

    if (error) {
      console.error('Error fetching shops from Supabase:', error);
      toast.error('فشل في جلب المحلات من Supabase');
      return { success: false, error };
    }

    if (!shops || shops.length === 0) {
      toast.info('لا توجد محلات للترحيل');
      return { success: true, count: 0 };
    }

    // ترحيل كل محل إلى Firebase
    let successCount = 0;
    for (const shop of shops) {
      try {
        await setDoc(doc(db, 'shops', shop.id), {
          name: shop.name,
          description: shop.description,
          logo: shop.logo,
          active: shop.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        successCount++;
      } catch (shopError) {
        console.error(`Error migrating shop ${shop.id}:`, shopError);
      }
    }

    toast.success(`تم ترحيل ${successCount} من ${shops.length} محل`);
    return { success: true, count: successCount };
  } catch (error) {
    console.error('Error in shop migration process:', error);
    toast.error('حدث خطأ أثناء عملية ترحيل المحلات');
    return { success: false, error };
  }
};

/**
 * ترحيل الخطوط
 */
export const migrateLines = async () => {
  try {
    // جلب جميع الخطوط من Supabase
    const { data: lines, error } = await supabase
      .from('lines')
      .select('*');

    if (error) {
      console.error('Error fetching lines from Supabase:', error);
      toast.error('فشل في جلب الخطوط من Supabase');
      return { success: false, error };
    }

    if (!lines || lines.length === 0) {
      toast.info('لا توجد خطوط للترحيل');
      return { success: true, count: 0 };
    }

    // ترحيل كل خط إلى Firebase
    let successCount = 0;
    for (const line of lines) {
      try {
        await setDoc(doc(db, 'lines', line.id), {
          shopId: line.shop_id,
          walletId: line.wallet_id,
          name: line.name,
          provider: line.provider,
          msisdn: line.msisdn,
          dailyLimit: line.daily_limit,
          monthlyLimit: line.monthly_limit,
          dailyUsed: line.daily_used || 0,
          monthlyUsed: line.monthly_used || 0,
          active: line.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        successCount++;
      } catch (lineError) {
        console.error(`Error migrating line ${line.id}:`, lineError);
      }
    }

    toast.success(`تم ترحيل ${successCount} من ${lines.length} خط`);
    return { success: true, count: successCount };
  } catch (error) {
    console.error('Error in line migration process:', error);
    toast.error('حدث خطأ أثناء عملية ترحيل الخطوط');
    return { success: false, error };
  }
};

/**
 * ترحيل المحافظ
 */
export const migrateWallets = async () => {
  try {
    // جلب جميع المحافظ من Supabase
    const { data: wallets, error } = await supabase
      .from('merchant_wallets')
      .select('*');

    if (error) {
      console.error('Error fetching wallets from Supabase:', error);
      toast.error('فشل في جلب المحافظ من Supabase');
      return { success: false, error };
    }

    if (!wallets || wallets.length === 0) {
      toast.info('لا توجد محافظ للترحيل');
      return { success: true, count: 0 };
    }

    // ترحيل كل محفظة إلى Firebase
    let successCount = 0;
    for (const wallet of wallets) {
      try {
        await setDoc(doc(db, 'merchant_wallets', wallet.id), {
          shopId: wallet.shop_id,
          provider: wallet.provider,
          msisdn: wallet.msisdn,
          name: wallet.name,
          active: wallet.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        successCount++;
      } catch (walletError) {
        console.error(`Error migrating wallet ${wallet.id}:`, walletError);
      }
    }

    toast.success(`تم ترحيل ${successCount} من ${wallets.length} محفظة`);
    return { success: true, count: successCount };
  } catch (error) {
    console.error('Error in wallet migration process:', error);
    toast.error('حدث خطأ أثناء عملية ترحيل المحافظ');
    return { success: false, error };
  }
};

/**
 * ترحيل المعاملات
 * ملاحظة: هذه العملية قد تستغرق وقتًا طويلاً إذا كان هناك الكثير من المعاملات
 */
export const migrateTransactions = async (limit: number = 100) => {
  try {
    // جلب آخر المعاملات من Supabase (محدود بالعدد المحدد)
    const { data: transactions, error } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching transactions from Supabase:', error);
      toast.error('فشل في جلب المعاملات من Supabase');
      return { success: false, error };
    }

    if (!transactions || transactions.length === 0) {
      toast.info('لا توجد معاملات للترحيل');
      return { success: true, count: 0 };
    }

    // ترحيل كل معاملة إلى Firebase
    let successCount = 0;
    for (const txn of transactions) {
      try {
        await setDoc(doc(db, 'transactions', txn.id), {
          shopId: txn.shop_id,
          lineId: txn.line_id,
          walletId: txn.wallet_id,
          merchantUserId: txn.merchant_user_id,
          provider: txn.provider,
          txnType: txn.txn_type,
          amount: txn.amount,
          commission: txn.commission,
          profit: txn.profit,
          senderMsisdn: txn.sender_msisdn,
          receiverMsisdn: txn.receiver_msisdn,
          reference: txn.reference,
          status: txn.status,
          createdAt: serverTimestamp()
        });
        successCount++;
      } catch (txnError) {
        console.error(`Error migrating transaction ${txn.id}:`, txnError);
      }
    }

    toast.success(`تم ترحيل ${successCount} من ${transactions.length} معاملة`);
    return { success: true, count: successCount };
  } catch (error) {
    console.error('Error in transaction migration process:', error);
    toast.error('حدث خطأ أثناء عملية ترحيل المعاملات');
    return { success: false, error };
  }
};

/**
 * ترحيل جميع البيانات
 */
export const migrateAllData = async () => {
  toast.info('بدء عملية ترحيل البيانات...');
  
  // ترحيل المحلات أولاً
  const shopsResult = await migrateShops();
  
  // ثم ترحيل الملفات الشخصية
  const profilesResult = await migrateProfiles();
  
  // ثم ترحيل المحافظ
  const walletsResult = await migrateWallets();
  
  // ثم ترحيل الخطوط
  const linesResult = await migrateLines();
  
  // أخيرًا ترحيل المعاملات (آخر 100 فقط)
  const transactionsResult = await migrateTransactions(100);
  
  // عرض ملخص
  toast.success('اكتملت عملية ترحيل البيانات');
  
  return {
    shops: shopsResult,
    profiles: profilesResult,
    wallets: walletsResult,
    lines: linesResult,
    transactions: transactionsResult
  };
};