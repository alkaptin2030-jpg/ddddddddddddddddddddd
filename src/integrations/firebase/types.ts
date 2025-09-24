// أنواع البيانات للـ Firestore
export interface Profile {
  userId: string;
  shopId: string;
  role: 'staff' | 'merchant' | 'user';
  fullName: string | null;
  phone: string | null;
  shopName?: string | null;
  approved?: boolean;
  avatarId?: string; // معرف صورة البروفيل الكرتونية
  createdAt: Date;
  updatedAt: Date;
}

export interface Shop {
  id: string;
  name: string;
  logoUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Line {
  id: string;
  shopId: string;
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash' | 'instapay';
  msisdn: string;
  label?: string;
  isActive: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MerchantWallet {
  id: string;
  merchantUserId: string;
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash' | 'instapay';
  msisdn: string;
  label?: string;
  isActive: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  // حدود التحويل والسحب الجديدة
  transferLimit: number; // حد التحويل (افتراضي 200,000)
  withdrawLimit: number; // حد السحب (افتراضي 200,000)
  // الاستخدام الحالي
  dailyUsage?: number;
  monthlyUsage?: number;
  transferUsage?: number; // الاستخدام الحالي للتحويل
  withdrawUsage?: number; // الاستخدام الحالي للسحب
  // حقول قديمة للتوافق مع النسخة السابقة
  monthlyTransferLimit?: number;
  monthlyWithdrawLimit?: number;
  monthlyTransferUsage?: number;
  monthlyWithdrawUsage?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommissionPlan {
  id: string;
  shopId: string;
  name: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommissionRule {
  id: string;
  planId: string;
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash' | 'instapay';
  txnType: 'send' | 'receive';
  rateType: 'flat' | 'percent';
  rateValue: number;
  minCommission: number;
  maxCommission: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  shopId: string;
  lineId: string;
  merchantUserId?: string;
  walletId?: string;
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash' | 'instapay';
  txnType: 'send' | 'receive';
  amount: number;
  fee?: number;
  commission?: number;
  profit: number;
  reference?: string;
  senderMsisdn?: string;
  receiverMsisdn?: string;
  note?: string;
  status: 'pending' | 'approved' | 'confirmed' | 'failed' | 'cancelled';
  createdBy: string;
  createdAt: Date;
  confirmedAt?: Date;
}

export interface TransferRequest {
  id: string;
  shopId: string;
  requestedBy: string;
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash' | 'instapay';
  walletId: string;
  txnType: 'send' | 'receive';
  amount: number;
  note?: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UsageCounter {
  id: string;
  scope: 'line' | 'wallet';
  scopeId: string;
  bucket: 'day' | 'month';
  periodDate: Date;
  sentTotal: number;
  receivedTotal: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Alert {
  id: string;
  shopId: string;
  scope: 'line' | 'wallet';
  scopeId: string;
  bucket: 'day' | 'month';
  level: 'warn80' | 'limit100';
  message: string;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  actor?: string;
  action: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, any>;
  createdAt: Date;
}

