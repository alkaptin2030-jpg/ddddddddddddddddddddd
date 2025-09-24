"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordTransaction = exports.diagPing = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
const ts = admin.firestore.FieldValue.serverTimestamp;
/** دالة تشخيص: تتأكد من الجلسة وترجع shopId */
exports.diagPing = functions
    .region("us-central1")
    .https.onCall(async (_, ctx) => {
    var _a, _b, _c;
    if (!((_a = ctx.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new functions.https.HttpsError("unauthenticated", "يلزم تسجيل الدخول");
    }
    const prof = await db.doc(`profiles/${ctx.auth.uid}`).get();
    return {
        ok: true,
        uid: ctx.auth.uid,
        hasProfile: prof.exists,
        shopId: (_c = (_b = prof.data()) === null || _b === void 0 ? void 0 : _b.shopId) !== null && _c !== void 0 ? _c : null,
        ts: new Date().toISOString(),
    };
});
/** تحويل أرقام عربية/فارسية لفاصلة عشرية صحيحة ثم رقم */
function normalizeAmount(raw) {
    const map = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9", "،": "." };
    let s = String(raw !== null && raw !== void 0 ? raw : "")
        .trim()
        .replace(/[٠-٩]/g, (d) => map[d])
        .replace(/[٬،]+/g, ".")
        .replace(/[^\d.]/g, "");
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? n : NaN;
}
/** التسجيل الموحد: transfer (عمولة/ربح 0) أو withdraw (ربح 1%) */
exports.recordTransaction = functions
    .region("us-central1")
    .https.onCall(async (data, ctx) => {
    var _a, _b, _c, _d;
    try {
        const uid = (_a = ctx.auth) === null || _a === void 0 ? void 0 : _a.uid;
        if (!uid)
            throw new functions.https.HttpsError("unauthenticated", "يلزم تسجيل الدخول");
        // لازم يبقى للمستخدم profile فيه shopId
        const prof = await db.doc(`profiles/${uid}`).get();
        const shopId = (_b = prof.data()) === null || _b === void 0 ? void 0 : _b.shopId;
        if (!shopId)
            throw new functions.https.HttpsError("permission-denied", "لا يوجد profile أو shopId");
        const op = String((data === null || data === void 0 ? void 0 : data.op) || "").trim(); // 'transfer' | 'withdraw'
        const sender = String((data === null || data === void 0 ? void 0 : data.senderMsisdn) || "").trim();
        const receiver = String((data === null || data === void 0 ? void 0 : data.receiverMsisdn) || "").trim();
        const amountNum = normalizeAmount(data === null || data === void 0 ? void 0 : data.amount);
        const note = (data === null || data === void 0 ? void 0 : data.note) ? String(data.note) : null;
        if (!["transfer", "withdraw"].includes(op))
            throw new functions.https.HttpsError("invalid-argument", "op يجب أن يكون transfer أو withdraw");
        if (!sender || !receiver)
            throw new functions.https.HttpsError("invalid-argument", "أدخل الرقم المُرسِل منه والمرسَل إليه");
        if (Number.isNaN(amountNum))
            throw new functions.https.HttpsError("invalid-argument", "المبلغ غير صالح (> 0)");
        const commission = op === "withdraw" ? Math.round(amountNum * 0.01 * 100) / 100 : 0; // 1% للسحب
        const profit = commission;
        const toWrite = {
            shopId,
            type: op,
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
        const d = snap.data();
        return {
            id: ref.id,
            shopId: d.shopId,
            type: d.type,
            sender_msisdn: d.sender_msisdn,
            receiver_msisdn: d.receiver_msisdn,
            amount: d.amount,
            commission: d.commission,
            profit: d.profit,
            note: (_c = d.note) !== null && _c !== void 0 ? _c : null,
            status: d.status,
            createdAt: ((_d = d.createdAt) === null || _d === void 0 ? void 0 : _d.toDate) ? d.createdAt.toDate().toISOString() : null,
        };
    }
    catch (err) {
        console.error("recordTransaction error:", err);
        throw new functions.https.HttpsError(typeof (err === null || err === void 0 ? void 0 : err.code) === "string" ? err.code : "internal", (err === null || err === void 0 ? void 0 : err.message) || "Server error");
    }
});
//# sourceMappingURL=index.js.map