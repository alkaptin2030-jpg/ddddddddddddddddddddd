import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const ts = admin.firestore.FieldValue.serverTimestamp;

/** دالة تشخيص: تتأكد من الجلسة وترجع shopId */
export const diagPing = functions
  .region("us-central1")
  .https.onCall(async (_, ctx) => {
    if (!ctx.auth?.uid) {
      throw new functions.https.HttpsError("unauthenticated", "يلزم تسجيل الدخول");
    }
    const prof = await db.doc(`profiles/${ctx.auth.uid}`).get();
    return {
      ok: true,
      uid: ctx.auth.uid,
      hasProfile: prof.exists,
      shopId: prof.data()?.shopId ?? null,
      ts: new Date().toISOString(),
    };
  });

/** تحويل أرقام عربية/فارسية لفاصلة عشرية صحيحة ثم رقم */
function normalizeAmount(raw: any): number {
  const map: Record<string,string> = {"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","،":"."};
  let s = String(raw ?? "")
    .trim()
    .replace(/[٠-٩]/g, (d) => map[d])
    .replace(/[٬،]+/g, ".")
    .replace(/[^\d.]/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

/** التسجيل الموحد: transfer (عمولة/ربح 0) أو withdraw (ربح 1%) */
export const recordTransaction = functions
  .region("us-central1")
  .https.onCall(async (data, ctx) => {
    try {
      const uid = ctx.auth?.uid;
      if (!uid) throw new functions.https.HttpsError("unauthenticated", "يلزم تسجيل الدخول");

      // لازم يبقى للمستخدم profile فيه shopId
      const prof = await db.doc(`profiles/${uid}`).get();
      const shopId = prof.data()?.shopId;
      if (!shopId) throw new functions.https.HttpsError("permission-denied", "لا يوجد profile أو shopId");

      const op = String(data?.op || "").trim(); // 'transfer' | 'withdraw'
      const sender = String(data?.senderMsisdn || "").trim();
      const receiver = String(data?.receiverMsisdn || "").trim();
      const amountNum = normalizeAmount(data?.amount);
      const note = data?.note ? String(data.note) : null;

      if (!["transfer", "withdraw"].includes(op))
        throw new functions.https.HttpsError("invalid-argument", "op يجب أن يكون transfer أو withdraw");
      if (!sender || !receiver)
        throw new functions.https.HttpsError("invalid-argument", "أدخل الرقم المُرسِل منه والمرسَل إليه");
      if (Number.isNaN(amountNum))
        throw new functions.https.HttpsError("invalid-argument", "المبلغ غير صالح (> 0)");

      const commission = op === "withdraw" ? Math.round(amountNum * 0.01 * 100) / 100 : 0; // 10 في الألف للسحب، 0 للتحويل
      const profit = commission;

      const toWrite = {
        shopId,
        type: op, // transfer | withdraw
        sender_msisdn: sender,
        receiver_msisdn: receiver,
        amount: amountNum,
        commission,
        profit,
        note,
        status: "confirmed",
        createdAt: ts,
      };

      const ref = await db.collection("transactions").add(toWrite);
      const snap = await ref.get();
      const d = snap.data()!;

      return {
        id: ref.id,
        shopId: d.shopId,
        type: d.type,
        sender_msisdn: d.sender_msisdn,
        receiver_msisdn: d.receiver_msisdn,
        amount: d.amount,
        commission: d.commission,
        profit: d.profit,
        note: d.note ?? null,
        status: d.status,
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : null,
      };
    } catch (err: any) {
      console.error("recordTransaction error:", err);
      throw new functions.https.HttpsError(
        typeof err?.code === "string" ? err.code : "internal",
        err?.message || "Server error"
      );
    }
  });

/** دالة اختبار المعاملات - لا تتطلب مصادقة */
export const testTransaction = functions
  .region("us-central1")
  .https.onCall(async (data) => {
    try {
      const op = String(data?.op || "").trim(); // 'transfer' | 'withdraw'
      const sender = String(data?.senderMsisdn || "").trim();
      const receiver = String(data?.receiverMsisdn || "").trim();
      const amountNum = normalizeAmount(data?.amount);
      const note = data?.note ? String(data.note) : null;

      if (!["transfer", "withdraw"].includes(op))
        throw new functions.https.HttpsError("invalid-argument", "op يجب أن يكون transfer أو withdraw");
      if (!sender || !receiver)
        throw new functions.https.HttpsError("invalid-argument", "أدخل الرقم المُرسِل منه والمرسَل إليه");
      if (Number.isNaN(amountNum))
        throw new functions.https.HttpsError("invalid-argument", "المبلغ غير صالح (> 0)");

      const commission = op === "withdraw" ? Math.round(amountNum * 0.01 * 100) / 100 : 0; // 10 في الألف للسحب، 0 للتحويل
      const profit = commission;

      const testData = {
        shopId: "test-shop",
        type: op,
        sender_msisdn: sender,
        receiver_msisdn: receiver,
        amount: amountNum,
        commission,
        profit,
        note,
        status: "confirmed",
        createdAt: new Date().toISOString(),
        isTest: true
      };

      // محاكاة حفظ البيانات بدون حفظ فعلي في قاعدة البيانات
      console.log("Test transaction:", testData);

      return {
        id: `test-${Date.now()}`,
        ...testData
      };
    } catch (err: any) {
      console.error("testTransaction error:", err);
      throw new functions.https.HttpsError(
        typeof err?.code === "string" ? err.code : "internal",
        err?.message || "Server error"
      );
    }
  });