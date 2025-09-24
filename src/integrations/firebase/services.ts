import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Profile, 
  Shop, 
  Line, 
  MerchantWallet, 
  CommissionPlan, 
  CommissionRule, 
  Transaction, 
  TransferRequest,
  UsageCounter,
  Alert,
  AuditLog
} from './types';

// تحويل Timestamp إلى Date
const convertTimestamp = (timestamp: any): Date => {
  if (timestamp && timestamp.toDate) {
    return timestamp.toDate();
  }
  return new Date();
};

// تحويل Date إلى Timestamp
const toTimestamp = (date: Date) => serverTimestamp();

// خدمة الملفات الشخصية
export const profileService = {
  // إنشاء ملف شخصي جديد
  async create(profileData: { userId: string; shopId: string; role: string; fullName: string | null; phone: string | null }): Promise<void> {
    await setDoc(doc(db, 'profiles', profileData.userId), {
      userId: profileData.userId,
      shopId: profileData.shopId,
      role: profileData.role,
      fullName: profileData.fullName,
      phone: profileData.phone,
      createdAt: serverTimestamp()
    });
  },

  // الحصول على ملف شخصي بواسطة معرف المستخدم
  async getById(userId: string): Promise<Profile | null> {
    const docRef = doc(db, 'profiles', userId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        userId: docSnap.id,
        ...data,
        createdAt: convertTimestamp(data.createdAt)
      } as Profile;
    }
    return null;
  },

  // تحديث ملف شخصي
  async update(userId: string, data: Partial<Omit<Profile, 'userId' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'profiles', userId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  // الحصول على جميع الملفات الشخصية لمحل معين
  async getByShopId(shopId: string): Promise<Profile[]> {
    const q = query(collection(db, 'profiles'), where('shopId', '==', shopId));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        userId: doc.id,
        ...data,
        createdAt: convertTimestamp(data.createdAt)
      } as Profile;
    });
  }
};

// خدمة المعاملات - وظائف إضافية
export const transactionServiceExtra = {
  // الحصول على آخر المعاملات لمحل معين
  async getLastTransactions(shopId: string, limit: number = 20): Promise<Transaction[]> {
    try {
      // استخدام Cloud Function للحصول على آخر المعاملات
      const { getLastTransactions } = await import('./functions');
      const result = await getLastTransactions({ walletId: shopId, limit });
      return result.transactions;
    } catch (error) {
      console.error('Error in getLastTransactions:', error);
      // في حالة فشل Cloud Function، نستخدم الطريقة المباشرة كاحتياط
      const q = query(
        collection(db, 'transactions'),
        where('shopId', '==', shopId),
        orderBy('createdAt', 'desc'),
        limit(limit)
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: convertTimestamp(data.createdAt)
        } as Transaction;
      });
    }
  },
  
  // الحصول على معاملات المستخدم التاجر
  async getMerchantTransactions(merchantUserId: string, limit: number = 20): Promise<Transaction[]> {
    try {
      // استخدام Cloud Function للحصول على معاملات التاجر
      const { getLastTransactions } = await import('./functions');
      const result = await getLastTransactions({ merchantUserId, limit });
      return result.transactions;
    } catch (error) {
      console.error('Error in getMerchantTransactions:', error);
      // في حالة فشل Cloud Function، نستخدم الطريقة المباشرة كاحتياط
      const q = query(
        collection(db, 'transactions'),
        where('merchantUserId', '==', merchantUserId),
        orderBy('createdAt', 'desc'),
        limit(limit)
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: convertTimestamp(data.createdAt)
        } as Transaction;
      });
    }
  }
};

// خدمة المحلات
export const shopService = {


  // إنشاء محل جديد
  async create(shopData: Omit<Shop, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'shops'), {
      ...shopData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  // الحصول على جميع المحلات
  async getAll(): Promise<Shop[]> {
    try {
      console.log('Getting all shops...');
      const snapshot = await getDocs(collection(db, 'shops'));
      console.log('Shops snapshot size:', snapshot.size);
      
      const shops = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Shop data:', { id: doc.id, ...data });
        return {
          id: doc.id,
          ...data,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        };
      }) as Shop[];
      
      console.log('Returning shops:', shops);
      return shops;
    } catch (error) {
      console.error('Error in shopService.getAll:', error);
      throw error;
    }
  },

  // الحصول على محل واحد
  async getById(id: string): Promise<Shop | null> {
    const docRef = doc(db, 'shops', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: convertTimestamp(data.createdAt),
        updatedAt: convertTimestamp(data.updatedAt)
      } as Shop;
    }
    return null;
  },

  // تحديث محل
  async update(id: string, data: Partial<Omit<Shop, 'id' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'shops', id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  }
};

// خدمة الملفات الشخصية الإضافية
export const profileServiceExtra = {
  // الحصول على ملف شخصي بالـ userId
  async getByUserId(userId: string): Promise<Profile | null> {
    const q = query(collection(db, 'profiles'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      const data = doc.data();
      return {
        userId: doc.id,
        ...data,
        createdAt: convertTimestamp(data.createdAt),
        updatedAt: convertTimestamp(data.updatedAt)
      } as Profile;
    }
    return null;
  },

  // تحديث ملف شخصي
  async update(userId: string, data: Partial<Omit<Profile, 'userId' | 'createdAt'>>): Promise<void> {
    const q = query(collection(db, 'profiles'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const docRef = doc(db, 'profiles', snapshot.docs[0].id);
      await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp()
      });
    }
  }
};

// خدمة الخطوط
export const lineService = {
  // إنشاء خط جديد
  async create(lineData: Omit<Line, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      console.log('lineService.create called with data:', lineData);
      
      // تنظيف البيانات - استبدال undefined بـ null
      const cleanData = {
        ...lineData,
        label: lineData.label || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      console.log('Cleaned data for Firebase:', cleanData);
      
      const docRef = await addDoc(collection(db, 'lines'), cleanData);
      
      console.log('Line created successfully with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('Error in lineService.create:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      throw error;
    }
  },

  // الحصول على خطوط المحل
  async getByShopId(shopId: string): Promise<Line[]> {
    try {
      console.log('Getting lines for shopId:', shopId);
      
      // استخدام query بسيط بدون orderBy لتجنب مشكلة indexes
      const q = query(
        collection(db, 'lines'), 
        where('shopId', '==', shopId)
      );
      
      const snapshot = await getDocs(q);
      console.log('Query snapshot size:', snapshot.size);
      
      const lines = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Line data:', { id: doc.id, ...data });
        return {
          id: doc.id,
          ...data,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        };
      }) as Line[];
      
      // ترتيب محلي بدلاً من orderBy
      lines.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      console.log('Returning lines:', lines);
      return lines;
    } catch (error) {
      console.error('Error in getByShopId:', error);
      throw error;
    }
  },

  // تحديث خط
  async update(id: string, data: Partial<Omit<Line, 'id' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'lines', id);
    
    // تنظيف البيانات - استبدال undefined بـ null
    const cleanData = {
      ...data,
      label: data.label !== undefined ? (data.label || null) : undefined,
      updatedAt: serverTimestamp()
    };
    
    // إزالة الحقول undefined
    Object.keys(cleanData).forEach(key => {
      if (cleanData[key] === undefined) {
        delete cleanData[key];
      }
    });
    
    console.log('Updating line with clean data:', cleanData);
    
    await updateDoc(docRef, cleanData);
  },

  // حذف خط
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'lines', id);
    await deleteDoc(docRef);
  }
};

// خدمة محافظ التجار
export const merchantWalletService = {
  // إنشاء محفظة جديدة
  async create(walletData: Omit<MerchantWallet, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'merchantWallets'), {
      ...walletData,
      // إضافة القيم الافتراضية للحقول الجديدة
      transferLimit: walletData.transferLimit || 200000,
      withdrawLimit: walletData.withdrawLimit || 200000,
      transferUsage: walletData.transferUsage || 0,
      withdrawUsage: walletData.withdrawUsage || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  // الحصول على محافظ التاجر
  async getByMerchantId(merchantUserId: string): Promise<MerchantWallet[]> {
    const q = query(
      collection(db, 'merchantWallets'), 
      where('merchantUserId', '==', merchantUserId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        // التأكد من وجود الحقول الجديدة مع القيم الافتراضية
        transferLimit: data.transferLimit || 200000,
        withdrawLimit: data.withdrawLimit || 200000,
        transferUsage: data.transferUsage || 0,
        withdrawUsage: data.withdrawUsage || 0,
        createdAt: convertTimestamp(data.createdAt),
        updatedAt: convertTimestamp(data.updatedAt)
      };
    }) as MerchantWallet[];
  },

  // الحصول على محفظة واحدة بالـ ID
  async getById(id: string): Promise<MerchantWallet | null> {
    const docRef = doc(db, 'merchantWallets', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        // التأكد من وجود الحقول الجديدة مع القيم الافتراضية
        transferLimit: data.transferLimit || 200000,
        withdrawLimit: data.withdrawLimit || 200000,
        transferUsage: data.transferUsage || 0,
        withdrawUsage: data.withdrawUsage || 0,
        createdAt: convertTimestamp(data.createdAt),
        updatedAt: convertTimestamp(data.updatedAt)
      } as MerchantWallet;
    }
    return null;
  },

  // تحديث محفظة
  async update(id: string, data: Partial<Omit<MerchantWallet, 'id' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'merchantWallets', id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  // تحديث الاستخدام للمحفظة
  async updateUsage(id: string, transferUsage?: number, withdrawUsage?: number): Promise<void> {
    const docRef = doc(db, 'merchantWallets', id);
    const updateData: any = {
      updatedAt: serverTimestamp()
    };
    
    if (transferUsage !== undefined) {
      updateData.transferUsage = transferUsage;
    }
    
    if (withdrawUsage !== undefined) {
      updateData.withdrawUsage = withdrawUsage;
    }
    
    await updateDoc(docRef, updateData);
  },

  // إعادة تعيين الاستخدام اليومي لجميع المحافظ
  async resetDailyUsage(merchantUserId: string): Promise<void> {
    const wallets = await this.getByMerchantId(merchantUserId);
    const updatePromises = wallets.map(wallet => 
      this.updateUsage(wallet.id, 0, 0)
    );
    await Promise.all(updatePromises);
  },

  // حذف محفظة
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'merchantWallets', id);
    await deleteDoc(docRef);
  }
};

// خدمة المعاملات
export const transactionService = {
  // إنشاء معاملة جديدة
  async create(transactionData: Omit<Transaction, 'id' | 'createdAt'>): Promise<string> {
    try {
      console.log('Creating transaction:', transactionData);
      
      // حساب العمولة والربح حسب نوع المعاملة
      const { calculateCommission, calculateProfit } = await import('@/utils/commissionCalculator');
      const commission = calculateCommission(transactionData.amount, transactionData.txnType);
      const profit = calculateProfit(transactionData.amount, transactionData.txnType);
      
      const transactionWithProfit = {
        ...transactionData,
        commission,
        profit,
        createdAt: serverTimestamp(),
        confirmedAt: transactionData.confirmedAt ? serverTimestamp() : null
      };
      
      const docRef = await addDoc(collection(db, 'transactions'), transactionWithProfit);
      
      console.log('Transaction created with ID:', docRef.id, 'Profit:', profit);
      
      // تحديث استخدام الخط
      await this.updateLineUsage(transactionData.lineId, transactionData.amount);
      
      return docRef.id;
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  },

  // تحديث استخدام الخط
  async updateLineUsage(lineId: string, amount: number): Promise<void> {
    try {
      console.log('Updating line usage:', { lineId, amount });
      
      // هنا يمكن إضافة منطق تحديث الاستخدام اليومي/الشهري
      // يمكن استخدام UsageCounter collection لتتبع الاستخدام
      
    } catch (error) {
      console.error('Error updating line usage:', error);
      // لا نرمي الخطأ هنا حتى لا نفشل المعاملة
    }
  },

  // الحصول على معاملات المحل
  async getByShopId(shopId: string): Promise<Transaction[]> {
    const q = query(
      collection(db, 'transactions'), 
      where('shopId', '==', shopId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      confirmedAt: doc.data().confirmedAt ? convertTimestamp(doc.data().confirmedAt) : undefined
    })) as Transaction[];
  },

  // الحصول على معاملات التاجر
  async getByMerchantId(merchantUserId: string): Promise<Transaction[]> {
    const q = query(
      collection(db, 'transactions'), 
      where('merchantUserId', '==', merchantUserId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      confirmedAt: doc.data().confirmedAt ? convertTimestamp(doc.data().confirmedAt) : undefined
    })) as Transaction[];
  },

  // الحصول على معاملات المستخدم
  async getByUserId(userId: string): Promise<Transaction[]> {
    const q = query(
      collection(db, 'transactions'), 
      where('merchantUserId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      confirmedAt: doc.data().confirmedAt ? convertTimestamp(doc.data().confirmedAt) : undefined
    })) as Transaction[];
  },

  // تحديث حالة المعاملة
  async updateStatus(id: string, status: Transaction['status'], confirmedAt?: Date): Promise<void> {
    const docRef = doc(db, 'transactions', id);
    await updateDoc(docRef, {
      status,
      confirmedAt: confirmedAt ? serverTimestamp() : null
    });
  }
};

// خدمة طلبات التحويل
export const transferRequestService = {
  // إنشاء طلب تحويل جديد
  async create(requestData: Omit<TransferRequest, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'transferRequests'), {
      ...requestData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  // الحصول على طلبات المحل
  async getByShopId(shopId: string): Promise<TransferRequest[]> {
    const q = query(
      collection(db, 'transferRequests'), 
      where('shopId', '==', shopId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      updatedAt: convertTimestamp(doc.data().updatedAt)
    })) as TransferRequest[];
  },

  // الحصول على طلبات التاجر
  async getByMerchantId(merchantUserId: string): Promise<TransferRequest[]> {
    const q = query(
      collection(db, 'transferRequests'), 
      where('requestedBy', '==', merchantUserId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      updatedAt: convertTimestamp(doc.data().updatedAt)
    })) as TransferRequest[];
  },

  // تحديث حالة الطلب
  async updateStatus(id: string, status: TransferRequest['status'], approvedBy?: string): Promise<void> {
    const docRef = doc(db, 'transferRequests', id);
    await updateDoc(docRef, {
      status,
      approvedBy,
      updatedAt: serverTimestamp()
    });
  }
};

// خدمة خطط العمولة
export const commissionPlanService = {
  // إنشاء خطة عمولة جديدة
  async create(planData: Omit<CommissionPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'commissionPlans'), {
      ...planData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  // الحصول على خطط المحل
  async getByShopId(shopId: string): Promise<CommissionPlan[]> {
    const q = query(
      collection(db, 'commissionPlans'), 
      where('shopId', '==', shopId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      updatedAt: convertTimestamp(doc.data().updatedAt)
    })) as CommissionPlan[];
  },

  // تحديث خطة العمولة
  async update(id: string, data: Partial<Omit<CommissionPlan, 'id' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'commissionPlans', id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  // حذف خطة العمولة
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'commissionPlans', id);
    await deleteDoc(docRef);
  }
};

// خدمة قواعد العمولة
export const commissionRuleService = {
  // إنشاء قاعدة عمولة جديدة
  async create(ruleData: Omit<CommissionRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'commissionRules'), {
      ...ruleData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  },

  // الحصول على قواعد الخطة
  async getByPlanId(planId: string): Promise<CommissionRule[]> {
    const q = query(
      collection(db, 'commissionRules'), 
      where('planId', '==', planId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt),
      updatedAt: convertTimestamp(doc.data().updatedAt)
    })) as CommissionRule[];
  },

  // تحديث قاعدة العمولة
  async update(id: string, data: Partial<Omit<CommissionRule, 'id' | 'createdAt'>>): Promise<void> {
    const docRef = doc(db, 'commissionRules', id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
  },

  // حذف قاعدة العمولة
  async delete(id: string): Promise<void> {
    const docRef = doc(db, 'commissionRules', id);
    await deleteDoc(docRef);
  }
};

// خدمة سجل التدقيق
export const auditLogService = {
  // إضافة سجل تدقيق
  async log(action: string, entity?: string, entityId?: string, meta?: Record<string, any>, actor?: string): Promise<void> {
    await addDoc(collection(db, 'auditLogs'), {
      actor,
      action,
      entity,
      entityId,
      meta,
      createdAt: serverTimestamp()
    });
  },

  // الحصول على سجلات التدقيق
  async getLogs(limitCount: number = 100): Promise<AuditLog[]> {
    const q = query(
      collection(db, 'auditLogs'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: convertTimestamp(doc.data().createdAt)
    })) as AuditLog[];
  },

  // الحصول على المعاملات المحذوفة
  async getDeletedTransactions(): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'deletedTransactions'),
        orderBy('deletedAt', 'desc')
      );
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        deletedAt: convertTimestamp(doc.data().deletedAt)
      }));
    } catch (error) {
      console.error('Error getting deleted transactions:', error);
      return [];
    }
  },

  // حفظ معاملة محذوفة
  async saveDeletedTransaction(transaction: any): Promise<void> {
    try {
      console.log('🗑️ محاولة حفظ معاملة محذوفة في Firebase:', transaction.id);
      
      // التحقق من وجود البيانات المطلوبة
      if (!transaction.userId) {
        throw new Error('معرف المستخدم مطلوب لحفظ المعاملة المحذوفة');
      }
      
      if (!transaction.originalTransactionId) {
        throw new Error('معرف المعاملة الأصلي مطلوب');
      }
      
      // إعداد بيانات المعاملة المحذوفة
      const deletedTransactionData = {
        ...transaction,
        deletedAt: serverTimestamp(),
        // التأكد من وجود الحقول المطلوبة
        userId: transaction.userId,
        originalTransactionId: transaction.originalTransactionId,
        type: transaction.type || 'unknown',
        amount: transaction.amount || 0,
        status: transaction.status || 'deleted'
      };
      
      console.log('📝 بيانات المعاملة المحذوفة للحفظ:', deletedTransactionData);
      
      // محاولة الحفظ مع إعادة المحاولة
      let retries = 3;
      let lastError;
      
      while (retries > 0) {
        try {
          const docRef = await addDoc(collection(db, 'deletedTransactions'), deletedTransactionData);
          console.log('✅ تم حفظ المعاملة المحذوفة بنجاح، معرف الوثيقة:', docRef.id);
          return;
        } catch (saveError) {
          lastError = saveError;
          retries--;
          console.warn(`⚠️ فشل في حفظ المعاملة المحذوفة، المحاولات المتبقية: ${retries}`, saveError);
          
          if (retries > 0) {
            // انتظار قصير قبل إعادة المحاولة
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }
      
      // إذا فشلت جميع المحاولات
      console.error('❌ فشل في حفظ المعاملة المحذوفة بعد جميع المحاولات');
      throw lastError;
      
    } catch (error) {
      console.error('❌ خطأ في حفظ المعاملة المحذوفة:', error);
      
      // إضافة معلومات مفيدة عن نوع الخطأ
      if (error instanceof Error) {
        if (error.message.includes('network')) {
          console.error('🌐 خطأ في الشبكة - تحقق من الاتصال بالإنترنت');
        } else if (error.message.includes('permission')) {
          console.error('🔒 خطأ في الصلاحيات - تحقق من قواعد Firestore');
        } else if (error.message.includes('quota')) {
          console.error('📊 تم تجاوز حد الاستخدام - تحقق من حصة Firebase');
        }
      }
      
      throw error;
    }
  },

  // حذف معاملة محذوفة نهائياً من Firebase
  async permanentlyDeleteTransaction(originalTransactionId: string, userId: string): Promise<void> {
    try {
      const q = query(
        collection(db, 'deletedTransactions'),
        where('originalTransactionId', '==', originalTransactionId),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);
      
      // حذف جميع المعاملات المطابقة
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      console.log('تم حذف المعاملة نهائياً من Firebase:', originalTransactionId);
    } catch (error) {
      console.error('Error permanently deleting transaction:', error);
      throw error;
    }
  }
};

// خدمة بيانات المستخدم

export const userDataService = {
  // جلب بيانات المستخدم
  async getUserData(userId: string): Promise<any> {
    try {
      console.log('🔍 محاولة الحصول على بيانات المستخدم:', { userId });
      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log('✅ تم العثور على بيانات المستخدم:', data);
        return {
          ...data,
          createdAt: convertTimestamp(data.createdAt),
          updatedAt: convertTimestamp(data.updatedAt)
        };
      } else {
        console.log('⚠️ لا توجد بيانات للمستخدم، إنشاء بيانات افتراضية');
        // إنشاء بيانات افتراضية للمستخدم الجديد
        const defaultData = {
          cashBalance: 0,
          walletBalances: {
            'wallet-1': 10000,
            'wallet-2': 5000
          },
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        // حفظ البيانات الافتراضية
        await this.saveUserData(userId, defaultData);
        console.log('✅ تم إنشاء وحفظ البيانات الافتراضية');
        return defaultData;
      }
    } catch (error) {
      console.error('❌ خطأ في الحصول على بيانات المستخدم:', error);
      // إرجاع بيانات افتراضية في حالة الخطأ
      return {
        cashBalance: 0,
        walletBalances: {
          'wallet-1': 10000,
          'wallet-2': 5000
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }
  },

  // حفظ بيانات المستخدم
  async saveUserData(userId: string, userData: any): Promise<void> {
    try {
      const docRef = doc(db, 'users', userId);
      await setDoc(docRef, {
        ...userData,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error('Error saving user data:', error);
      throw error;
    }
  },

  // تحديث بيانات المستخدم
  async updateUserData(userId: string, data: any): Promise<void> {
    try {
      console.log('🔄 بدء تحديث بيانات المستخدم في Firebase:', { userId, data });
      
      const docRef = doc(db, 'users', userId);
      
      // محاولة الحصول على البيانات الحالية مع معالجة أخطاء الشبكة
      let currentData = {};
      try {
        const currentDoc = await getDoc(docRef);
        currentData = currentDoc.exists() ? currentDoc.data() : {};
        console.log('📥 البيانات الحالية:', currentData);
      } catch (networkError) {
        console.warn('⚠️ تعذر الحصول على البيانات الحالية، استخدام البيانات الجديدة فقط:', networkError);
      }
      
      // دمج البيانات الجديدة مع الحالية
      const updatedData = {
        ...currentData,
        ...data,
        updatedAt: serverTimestamp()
      };
      
      console.log('📝 البيانات المدمجة للحفظ:', updatedData);
      
      // محاولة حفظ البيانات مع إعادة المحاولة
      let retries = 3;
      while (retries > 0) {
        try {
          await setDoc(docRef, updatedData);
          console.log('✅ تم تحديث بيانات المستخدم بنجاح');
          return;
        } catch (saveError) {
          retries--;
          console.warn(`⚠️ فشل في الحفظ، المحاولات المتبقية: ${retries}`, saveError);
          if (retries === 0) {
            throw saveError;
          }
          // انتظار قصير قبل إعادة المحاولة
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    } catch (error) {
      console.error('❌ خطأ في تحديث بيانات المستخدم:', error);
      
      // إضافة معلومات مفيدة عن نوع الخطأ
      if (error instanceof Error) {
        if (error.message.includes('network')) {
          console.error('🌐 خطأ في الشبكة - تحقق من الاتصال بالإنترنت');
        } else if (error.message.includes('permission')) {
          console.error('🔒 خطأ في الصلاحيات - تحقق من قواعد Firestore');
        } else if (error.message.includes('quota')) {
          console.error('📊 تم تجاوز حد الاستخدام - تحقق من حصة Firebase');
        }
      }
      
      throw error;
    }
  },

  // الحصول على محافظ المستخدم
  async getUserWallets(userId: string): Promise<any[]> {
    try {
      const userData = await this.getUserData(userId);
      return userData?.wallets || [];
    } catch (error) {
      console.error('Error getting user wallets:', error);
      return [];
    }
  },

  // الحصول على معاملات المستخدم
  async getUserTransactions(userId: string): Promise<any[]> {
    try {
      const q = query(
        collection(db, 'userTransactions'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: convertTimestamp(doc.data().createdAt)
      }));
    } catch (error) {
      console.error('Error getting user transactions:', error);
      return [];
    }
  },

  // حفظ معاملة المستخدم
  async saveUserTransaction(userId: string, transaction: any): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, 'userTransactions'), {
        ...transaction,
        userId,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error saving user transaction:', error);
      throw error;
    }
  },

  // حذف معاملة المستخدم من userTransactions
  async removeUserTransaction(userId: string, transactionId: string): Promise<void> {
    try {
      console.log('🗑️ محاولة حذف المعاملة من userTransactions:', { userId, transactionId });
      
      // البحث الأول: البحث بـ id كحقل في البيانات
      let q = query(
        collection(db, 'userTransactions'),
        where('userId', '==', userId),
        where('id', '==', transactionId)
      );
      
      let snapshot = await getDocs(q);
      
      // إذا لم نجد المعاملة، نبحث بطرق أخرى
      if (snapshot.empty) {
        console.log('🔍 البحث الثاني: البحث بـ transactionId كحقل');
        q = query(
          collection(db, 'userTransactions'),
          where('userId', '==', userId),
          where('transactionId', '==', transactionId)
        );
        snapshot = await getDocs(q);
      }
      
      // إذا لم نجد المعاملة بعد، نبحث بجميع المعاملات للمستخدم ونطابق يدوياً
      if (snapshot.empty) {
        console.log('🔍 البحث الثالث: البحث في جميع معاملات المستخدم');
        q = query(
          collection(db, 'userTransactions'),
          where('userId', '==', userId)
        );
        const allUserTransactions = await getDocs(q);
        
        // البحث يدوياً في جميع المعاملات
        const matchingDocs = allUserTransactions.docs.filter(doc => {
          const data = doc.data();
          return data.id === transactionId || 
                 data.transactionId === transactionId ||
                 doc.id === transactionId;
        });
        
        if (matchingDocs.length > 0) {
          // حذف المعاملات المطابقة
          const deletePromises = matchingDocs.map(doc => deleteDoc(doc.ref));
          await Promise.all(deletePromises);
          console.log('✅ تم حذف المعاملة من userTransactions بنجاح (البحث اليدوي):', transactionId);
          return;
        }
      } else {
        // حذف المعاملات المطابقة من البحث العادي
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
        await Promise.all(deletePromises);
        console.log('✅ تم حذف المعاملة من userTransactions بنجاح:', transactionId);
        return;
      }
      
      console.warn('⚠️ لم يتم العثور على المعاملة في userTransactions:', transactionId);
      
    } catch (error) {
      console.error('❌ خطأ في حذف المعاملة من userTransactions:', error);
      throw error;
    }
  }
};
