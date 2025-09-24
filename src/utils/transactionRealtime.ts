import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * جلب آخر المعاملات من قاعدة البيانات
 * @param setTxns دالة لتحديث حالة المعاملات
 * @param shopId معرف المحل
 */
export async function fetchLastTxns(setTxns: Function, shopId: string) {
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id, created_at, txn_type, provider, amount, commission, profit,
      sender_msisdn, receiver_msisdn, status, reference,
      lines:line_id(msisdn)
    `)
    .eq('shop_id', shopId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) console.error(error);
  setTxns(data ?? []);
}

/**
 * الاشتراك في تحديثات المعاملات اللحظية
 * @param setTxns دالة لتحديث حالة المعاملات
 * @param shopId معرف المحل
 */
export function subscribeRealtime(setTxns: Function, shopId: string) {
  return supabase
    .channel('txns')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'transactions', filter: `shop_id=eq.${shopId}` },
      (payload) => setTxns((prev: any[]) => [payload.new, ...prev].slice(0, 20))
    )
    .subscribe();
}