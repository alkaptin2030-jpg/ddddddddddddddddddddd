import { getFunctions, httpsCallable, connectFunctionsEmulator } from 'firebase/functions';
import app from '@/firebase';

/**
 * تطبيع المبلغ وتحويل الأرقام العربية/الفارسية إلى لاتينية
 */
export function normalizeAmountInput(v: string) {
  const map: any = {"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","،":"."};
  return Number(String(v ?? "").trim().replace(/[٠-٩]/g, d=>map[d]).replace(/[٬،]+/g,".").replace(/[^\d.]/g,""));
}

// الحصول على مثيل وظائف Firebase مع تحديد الريجون
// تأكد من أن هذا الريجون يطابق الريجون المحدد في دالة Cloud Function
const functions = getFunctions(app, 'us-central1');

// الاتصال بمحاكي الوظائف في بيئة التطوير
if (import.meta.env.DEV && typeof window !== 'undefined') {
  try {
    connectFunctionsEmulator(functions, 'localhost', 5001);
    console.log('Connected to Functions Emulator');
  } catch (error) {
    console.log('Functions Emulator not available, using production');
  }
}

/**
 * تقديم طلب تحويل باستخدام Firebase Callable Function
 * @param params معلمات التحويل
 * @returns وعد بنتيجة العملية
 */
export async function submitTransfer({ senderMsisdn, receiverMsisdn, amount, note }: {
  senderMsisdn: string;
  receiverMsisdn: string;
  amount: number | string;
  note?: string;
}) {
  try {
    // تطبيع المبلغ إذا كان نصًا
    const normalizedAmount = typeof amount === 'string' ? normalizeAmountInput(amount) : amount;
    
    if (Number.isNaN(normalizedAmount) || normalizedAmount <= 0) {
      throw new Error("المبلغ غير صالح (> 0) — راجع الفاصلة/الأرقام");
    }
    
    const call = httpsCallable(functions, "recordTransaction");
    return (await call({ op:"transfer", senderMsisdn, receiverMsisdn, amount: normalizedAmount, note: note ?? null })).data;
  } catch (error: any) {
    console.error("Transfer error:", error?.code, error?.message, error);
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code) {
      throw new Error(`${error.code}: ${error.message || "خطأ غير معروف"}`);
    }
    throw error;
  }
}

/**
 * تقديم طلب سحب باستخدام Firebase Callable Function
 * @param params معلمات السحب
 * @returns وعد بنتيجة العملية
 */
export async function submitWithdraw({ senderMsisdn, receiverMsisdn, amount, note }: {
  senderMsisdn: string;
  receiverMsisdn: string;
  amount: number | string;
  note?: string;
}) {
  try {
    // تطبيع المبلغ إذا كان نصًا
    const normalizedAmount = typeof amount === 'string' ? normalizeAmountInput(amount) : amount;
    
    if (Number.isNaN(normalizedAmount) || normalizedAmount <= 0) {
      throw new Error("المبلغ غير صالح (> 0) — راجع الفاصلة/الأرقام");
    }
    
    const call = httpsCallable(functions, "recordTransaction");
    return (await call({ op:"withdraw", senderMsisdn, receiverMsisdn, amount: normalizedAmount, note: note ?? null })).data;
  } catch (error: any) {
    console.error("Withdraw error:", error?.code, error?.message, error);
    // إعادة رمي الخطأ مع رسالة مناسبة
    if (error.code) {
      throw new Error(`${error.code}: ${error.message || "خطأ غير معروف"}`);
    }
    throw error;
  }
}

/**
 * دالة تشخيصية للتحقق من اتصال الوظائف السحابية
 * @returns وعد بنتيجة الاختبار
 */
export async function diagPingTest() {
  const ping = httpsCallable(functions, "diagPing");
  const res = await ping({});
  console.log("PING:", res.data); // لازم ok=true و shopId != null
  return res.data;
}