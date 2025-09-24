import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ArrowUpDown, Plus, Minus, CheckCircle, Clock, XCircle, Phone, DollarSign, Wallet, ArrowDownLeft, Trash2, LogOut, Settings, Banknote, RefreshCw, Search, Calendar, Download, Calculator, BarChart, Crown, MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import WalletManagement from '@/components/WalletManagement';
import TransactionDetailsModal from '@/components/TransactionDetailsModal';
import { SecretPinDialog } from '@/components/SecretPinDialog';
import { EditBalanceDialog } from '@/components/EditBalanceDialog';
import { ChangePinDialog } from '@/components/ChangePinDialog';
import { ChangeCashPinDialog } from '@/components/ChangeCashPinDialog';
import { ChangeWalletTotalPinDialog } from '@/components/ChangeWalletTotalPinDialog';
import { PinManagementDropdown } from '@/components/PinManagementDropdown';
import { AddToWalletDialog } from '@/components/AddToWalletDialog';
import { walletLimitsService } from '@/utils/walletLimitsService';
import { reportsService } from '@/utils/reportsService';
import ProfileIcon from '@/components/ProfileIcon';
import UserActivationModal from '@/components/UserActivationModal';
import { CalculatorDialog } from '@/components/CalculatorDialog';
import { SalesDataDialog } from '@/components/SalesDataDialog';
// Firebase imports
import { userDataService, transactionService, merchantWalletService } from '@/integrations/firebase/services';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import WalletCashService from '@/utils/walletCashService';
import { FreeTrialService } from '@/utils/freeTrialService';
import { getUserSubscription, SubscriptionData, isSubscriptionValid, getDaysRemaining, getPlanDisplayName, formatDate } from '@/utils/subscriptionService';

interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'withdraw';
  senderPhone: string;
  receiverPhone: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
  withdrawnAmount?: number; // المبلغ المسحوب
  sentAmount?: number; // المبلغ المرسل
  fromWallet?: string; // معرف المحفظة المستخدمة
  // البيانات الجديدة للإيصال المفصل
  senderNumber?: string; // الرقم المرسل
  senderName?: string; // الرقم الراسل في التحويل
  shopName?: string; // اسم المحل
  transferredAmount?: number; // المبلغ المحول
  receiverNumber?: string; // الرقم المستقبل
  withdrawnAmountDetailed?: number; // المبلغ المسحوب المفصل
  merchantShopName?: string; // اسم المحل الذي أدخله المستخدم عند إنشاء الحساب
  transactionReference?: string; // مرجع المعاملة
  commission?: number; // العمولة
  notes?: string; // ملاحظات إضافية
}

interface DailyStats {
  date: string;
  totalTransactions: number;
  totalAmount: number;
  totalWithdrawn: number;
  totalSent: number;
}

interface MonthlyStats {
  month: string;
  totalTransactions: number;
  totalAmount: number;
  totalWithdrawn: number;
  totalSent: number;
}

const UserDashboardPage = () => {
  console.log('🔥 UserDashboardPage component is loading...');
  
  const { toast } = useToast();
  const { signOut, user } = useFirebaseAuth();
  
  console.log('🔥 UserDashboardPage - user:', user ? 'exists' : 'null');

  // حالة تفعيل المستخدم - يجب تعريفها أولاً
  const [isUserActive, setIsUserActive] = useState<boolean>(true);
  const [isCheckingActivation, setIsCheckingActivation] = useState<boolean>(true);
  const [showActivationModal, setShowActivationModal] = useState<boolean>(false);
  
  // حالات التجربة المجانية
  const [isOnFreeTrial, setIsOnFreeTrial] = useState<boolean>(false);
  const [freeTrialDaysRemaining, setFreeTrialDaysRemaining] = useState<number>(0);
  const [hasUsedFreeTrial, setHasUsedFreeTrial] = useState<boolean>(false);
  
  // حالات الاشتراك
  const [userSubscription, setUserSubscription] = useState<SubscriptionData | null>(null);
  const [isRefreshingSubscription, setIsRefreshingSubscription] = useState<boolean>(false);
  


  // جميع تعريفات useState
  const [senderPhone, setSenderPhone] = useState('01030302038');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState<'transfer' | 'withdraw'>('transfer');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [isWalletManagementOpen, setIsWalletManagementOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<string>('');
  const [wallets, setWallets] = useState<Array<{id: string, name: string, phone: string, isDefault: boolean, monthlyWithdrawalLimit?: number, monthlyTransferLimit?: number}>>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isTransactionDetailsOpen, setIsTransactionDetailsOpen] = useState(false);
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [monthlyStatsArray, setMonthlyStatsArray] = useState<MonthlyStats[]>([]);
  
  // حالات التصفير
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [resetType, setResetType] = useState<'daily' | 'monthly'>('daily');
  
  // المعاملات المحذوفة
  const [deletedTransactions, setDeletedTransactions] = useState<Transaction[]>([]);
  
  // متغيرات البحث والتصفية الجديدة
  const [searchPhone, setSearchPhone] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  
  // حالة الآلة الحاسبة
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  
  // حالة نافذة بيانات المبيعات
  const [isSalesDataOpen, setIsSalesDataOpen] = useState(false);



  // دالة لإعادة فحص حالة المستخدم
  const recheckUserStatus = async () => {
    if (!user?.uid) return;

    console.log('🔄 إعادة فحص حالة المستخدم...');
    
    try {
      // إضافة تأخير قصير للتأكد من تحديث البيانات في قاعدة البيانات
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const isActive = userData.isActive === true;
        
        // التحقق من التجربة المجانية
        const trialValidity = await FreeTrialService.checkTrialValidity(user.uid);
        const isOnTrial = trialValidity.isValid && !trialValidity.isExpired;
        
        console.log('📊 حالة المستخدم:', { 
          isActive, 
          isOnTrial, 
          daysRemaining: trialValidity.daysRemaining 
        });
        
        setIsUserActive(isActive || isOnTrial);
        setIsOnFreeTrial(isOnTrial);
        setFreeTrialDaysRemaining(trialValidity.daysRemaining);
        setHasUsedFreeTrial(trialValidity.hasUsedTrial);
        setShowActivationModal(!isActive && !isOnTrial);
        
        console.log('✅ تم تحديث حالة المستخدم بنجاح:', { 
          userIsActive: isActive || isOnTrial,
          isOnFreeTrial: isOnTrial 
        });
      }
    } catch (error) {
      console.error('خطأ في إعادة فحص حالة المستخدم:', error);
    }
  };

  // دالة للتعامل مع بدء التجربة المجانية
  const handleTrialStarted = async () => {
    console.log('🎉 تم بدء التجربة المجانية، إعادة فحص حالة المستخدم...');
    await recheckUserStatus();
    // تم إزالة رسالة التأكيد للانتقال المباشر
  };

  // دالة لجلب بيانات الاشتراك
  const fetchSubscriptionData = async () => {
    if (!user?.uid) return;
    
    try {
      setIsRefreshingSubscription(true);
      const subscriptionData = await getUserSubscription(user.uid);
      setUserSubscription(subscriptionData);
    } catch (error) {
      console.error('خطأ في جلب بيانات الاشتراك:', error);
    } finally {
      setIsRefreshingSubscription(false);
    }
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // حدود السحب والتحويل
  const MONTHLY_WITHDRAWAL_LIMIT = 200000; // حد السحب الشهري
  const MONTHLY_TRANSFER_LIMIT = 200000; // حد التحويل الشهري

  // أرصدة النقدية والمحافظ
  const [cashBalance, setCashBalance] = useState(0); // الرصيد النقدي في الدرج
  const [walletBalances, setWalletBalances] = useState<{[key: string]: number}>({}); // أرصدة المحافظ

  // حالات تعديل الأرصدة
  const [isEditCashDialogOpen, setIsEditCashDialogOpen] = useState(false);
  const [isEditWalletDialogOpen, setIsEditWalletDialogOpen] = useState(false);
  const [isAddToWalletDialogOpen, setIsAddToWalletDialogOpen] = useState(false);
  
  // حالات نافذة تعديل الدرج النقدية
  const [isCashAmountDialogOpen, setIsCashAmountDialogOpen] = useState(false);
  const [cashAmountInput, setCashAmountInput] = useState('');

  // دوال مساعدة لإنشاء مفاتيح localStorage مرتبطة بالمستخدم
  const getWalletBalancesKey = () => `walletBalances_${user?.uid || 'default'}`;
  const getCashBalanceKey = () => `userCashBalance_${user?.uid || 'default'}`;
  const getTransactionsKey = () => `transactions_${user?.uid || 'default'}`;
  const getDeletedTransactionsKey = () => `deletedTransactions_${user?.uid || 'default'}`;
  const getWalletsKey = () => `wallets_${user?.uid || 'default'}`;
  const getWithdrawalCommissionRateKey = () => `withdrawalCommissionRate_${user?.uid || 'default'}`;
  const [cashPinInput, setCashPinInput] = useState('');
  const [editingWalletId, setEditingWalletId] = useState<string>('');
  const [isEditCashBalanceOpen, setIsEditCashBalanceOpen] = useState(false);
  const [isChangePinDialogOpen, setIsChangePinDialogOpen] = useState(false);
  const [isChangeCashPinDialogOpen, setIsChangeCashPinDialogOpen] = useState(false);
  const [isChangeWalletTotalPinDialogOpen, setIsChangeWalletTotalPinDialogOpen] = useState(false);
  
  // متغيرات نافذة إضافة الأموال للدرج
  const [isAddCashDialogOpen, setIsAddCashDialogOpen] = useState(false);
  const [addCashAmountInput, setAddCashAmountInput] = useState('');
  const [addCashPinInput, setAddCashPinInput] = useState('');
  const [isAddingCash, setIsAddingCash] = useState(false);

  // متغيرات نافذة إضافة الأموال لإجمالي المحفظة
  const [isAddWalletTotalDialogOpen, setIsAddWalletTotalDialogOpen] = useState(false);
  const [addWalletTotalAmountInput, setAddWalletTotalAmountInput] = useState('');
  const [addWalletTotalPinInput, setAddWalletTotalPinInput] = useState('');
  const [isAddingWalletTotal, setIsAddingWalletTotal] = useState(false);

  

  


  // دالة مزامنة البيانات المحلية مع Firebase
  const syncLocalDataWithFirebase = async () => {
    if (!user?.uid) return;
    
    try {
      const localDataKey = `userData_${user.uid}`;
      const localDataStr = localStorage.getItem(localDataKey);
      
      if (localDataStr) {
        const localData = JSON.parse(localDataStr);
        console.log('🔄 مزامنة البيانات المحلية مع Firebase...', localData);
        
        // محاولة حفظ البيانات في Firebase
        await userDataService.updateUserData(user.uid, {
          cashBalance: localData.cashBalance,
          walletBalances: localData.walletBalances,
          lastSynced: new Date().toISOString()
        });
        
        // حذف البيانات المحلية بعد المزامنة الناجحة
        localStorage.removeItem(localDataKey);
        setHasLocalDataToSync(false);
        console.log('✅ تمت المزامنة بنجاح وحذف البيانات المحلية');
        
        toast({
          title: "تمت المزامنة",
          description: "تم مزامنة البيانات المحفوظة محلياً مع الخادم بنجاح",
          variant: "default",
        });
      } else {
        // لا حاجة لإظهار رسالة للمستخدم عندما لا توجد بيانات للمزامنة
        console.log('لا توجد بيانات محلية تحتاج للمزامنة');
      }
    } catch (error) {
      console.error('❌ فشل في مزامنة البيانات:', error);
      toast({
        title: "فشل في المزامنة",
        description: "حدث خطأ أثناء مزامنة البيانات مع الخادم",
        variant: "destructive",
      });
    }
  };

  // دالة للتحقق من وجود بيانات محلية
  const checkForLocalData = () => {
    if (!user?.uid) return;
    
    const localDataKey = `userData_${user.uid}`;
    const localDataStr = localStorage.getItem(localDataKey);
    setHasLocalDataToSync(!!localDataStr);
  };

  // دالة تحديث المعاملات
  const refreshTransactions = async () => {
    if (!user?.uid) return;
    
    setIsRefreshing(true);
    try {
      await loadUserData();
      toast({
        title: "تم التحديث",
        description: "تم تحديث المعاملات بنجاح",
        variant: "default",
      });
    } catch (error) {
      console.error('خطأ في تحديث المعاملات:', error);
      toast({
        title: "فشل التحديث",
        description: "حدث خطأ أثناء تحديث المعاملات",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // دالة تصفية المعاملات بناءً على البحث والتاريخ
  const getFilteredTransactions = () => {
    let filtered = transactions;

    // تصفية بناءً على رقم الهاتف
    if (searchPhone.trim()) {
      filtered = filtered.filter(transaction => 
        transaction.senderPhone.includes(searchPhone.trim()) ||
        transaction.receiverPhone.includes(searchPhone.trim())
      );
    }

    // تصفية بناءً على التاريخ والوقت
    if (selectedDate) {
      const selectedDateObj = new Date(selectedDate);
      filtered = filtered.filter(transaction => {
        const transactionDate = new Date(transaction.createdAt);
        
        if (selectedTime) {
          // إذا تم تحديد وقت محدد، نبحث في نفس الساعة
          const [hours, minutes] = selectedTime.split(':');
          const filterDateTime = new Date(selectedDateObj);
          filterDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          const nextHour = new Date(filterDateTime);
          nextHour.setHours(nextHour.getHours() + 1);
          
          return transactionDate >= filterDateTime && transactionDate < nextHour;
        } else {
          // إذا لم يتم تحديد وقت، نبحث في نفس اليوم
          return transactionDate.toDateString() === selectedDateObj.toDateString();
        }
      });
    }

    return filtered;
  };

  // دالة استخراج تقرير ليوم محدد
  const exportDailyReport = () => {
    if (!selectedDate) {
      toast({
        title: "يرجى اختيار تاريخ",
        description: "يجب اختيار تاريخ لاستخراج التقرير",
        variant: "destructive",
      });
      return;
    }

    const filteredTransactions = getFilteredTransactions();
    const totalAmount = filteredTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    const totalWithdrawn = filteredTransactions.filter(tx => tx.type === 'withdraw').reduce((sum, tx) => sum + tx.amount, 0);
    const totalSent = filteredTransactions.filter(tx => tx.type === 'send').reduce((sum, tx) => sum + tx.amount, 0);
    const totalReceived = filteredTransactions.filter(tx => tx.type === 'receive').reduce((sum, tx) => sum + tx.amount, 0);

    const reportData = {
      date: selectedDate,
      totalTransactions: filteredTransactions.length,
      totalAmount,
      totalWithdrawn,
      totalSent,
      totalReceived,
      transactions: filteredTransactions
    };

    // تحويل البيانات إلى نص قابل للتصدير
    const reportText = `
تقرير يومي - ${selectedDate}
====================
إجمالي المعاملات: ${reportData.totalTransactions}
إجمالي المبلغ: ${reportData.totalAmount} جنيه
إجمالي المسحوب: ${reportData.totalWithdrawn} جنيه
إجمالي المرسل: ${reportData.totalSent} جنيه
إجمالي المستقبل: ${reportData.totalReceived} جنيه

تفاصيل المعاملات:
${filteredTransactions.map(tx => 
  `${tx.createdAt.toLocaleString('ar-EG')} - ${tx.type === 'withdraw' ? 'سحب' : tx.senderPhone + ' → ' + tx.receiverPhone} - ${tx.amount} جنيه - ${tx.status}`
).join('\n')}
    `;

    // تنزيل التقرير كملف نصي
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تقرير_${selectedDate}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "تم تصدير التقرير",
      description: `تم تصدير تقرير ${selectedDate} بنجاح`,
      variant: "default",
    });
  };

  // حالات نافذة تصفير إجمالي المحافظ
  const [isResetWalletTotalDialogOpen, setIsResetWalletTotalDialogOpen] = useState(false);
  const [resetWalletTotalPinInput, setResetWalletTotalPinInput] = useState('');

  // حالات نافذة تصفير الرصيد النقدي
  const [isResetCashDialogOpen, setIsResetCashDialogOpen] = useState(false);
  const [resetCashPinInput, setResetCashPinInput] = useState('');

  // حالة وجود بيانات محلية تحتاج للمزامنة
  const [hasLocalDataToSync, setHasLocalDataToSync] = useState(false);

  // Calculate total wallet balance
  const totalWalletBalance = wallets.reduce((total, wallet) => {
    return total + (walletBalances[wallet.id] || 0);
  }, 0);

  // دالة للتحقق من رقم إجمالي المحافظ السري
  const verifyWalletTotalPin = (inputPin: string): boolean => {
    const WALLET_TOTAL_PIN_KEY = user?.uid ? `wallet_total_pin_${user.uid}` : 'wallet_total_pin';
    const savedPin = localStorage.getItem(WALLET_TOTAL_PIN_KEY);
    
    if (!savedPin) {
      // إذا لم يكن هناك رقم سري محفوظ، استخدم الرقم الافتراضي
      return inputPin === '1234';
    }
    
    try {
      const decodedPin = atob(savedPin);
      return decodedPin === inputPin;
    } catch {
      // في حالة فشل فك التشفير، استخدم الرقم الافتراضي
      return inputPin === '1234';
    }
  };

  // دالة للتحقق من رقم درج النقدية السري
  const verifyCashDrawerPin = (inputPin: string): boolean => {
    const CASH_PIN_KEY = user?.uid ? `cash_drawer_pin_${user.uid}` : 'cash_drawer_pin';
    const savedPin = localStorage.getItem(CASH_PIN_KEY);
    
    if (!savedPin) {
      // إذا لم يكن هناك رقم سري محفوظ، استخدم الرقم الافتراضي
      return inputPin === '1234';
    }
    
    try {
      const decodedPin = atob(savedPin);
      return decodedPin === inputPin;
    } catch {
      // في حالة فشل فك التشفير، استخدم الرقم الافتراضي
      return inputPin === '1234';
    }
  };



  // استعادة البيانات من localStorage فوراً عند تحميل الصفحة
  useEffect(() => {
    if (!user?.uid) return;
    
    console.log('🚀 استعادة البيانات من localStorage عند تحميل الصفحة للمستخدم:', user.uid);
    
    // استعادة أرصدة المحافظ مع معرف المستخدم
    const walletBalancesKey = `walletBalances_${user.uid}`;
    const savedWalletBalances = localStorage.getItem(walletBalancesKey);
    if (savedWalletBalances) {
      try {
        const parsedWalletBalances = JSON.parse(savedWalletBalances);
        console.log('📱 استعادة أرصدة المحافظ من localStorage:', parsedWalletBalances);
        setWalletBalances(parsedWalletBalances);
      } catch (error) {
        console.error('خطأ في قراءة أرصدة المحافظ من localStorage:', error);
      }
    }
    
    // استعادة رصيد الدرج النقدي مع معرف المستخدم
    const cashBalanceKey = `userCashBalance_${user.uid}`;
    const savedCashBalance = localStorage.getItem(cashBalanceKey);
    if (savedCashBalance) {
      const balance = parseFloat(savedCashBalance);
      console.log('💰 استعادة رصيد الدرج النقدي من localStorage:', balance);
      setCashBalance(balance);
    }
  }, [user?.uid]);



  // Load data from Firebase on component mount
  useEffect(() => {
    console.log('🔥 useEffect loadUserData started', { user: user?.uid, isCheckingActivation });
    
    const loadUserData = async () => {
      try {
        // فحص حالة تفعيل المستخدم أولاً
        if (!user?.uid) {
          console.log('🔥 No user UID, setting isCheckingActivation to false');
          setIsCheckingActivation(false);
          return;
        }

        // أولاً: تحميل البيانات من localStorage مع آلية استرجاع متقدمة
        let walletBalancesLoaded = false;
        
        // محاولة تحميل من البيانات المحفوظة مع معرف المستخدم أولاً
        const localDataKey = `userData_${user?.uid}`;
        const localUserData = localStorage.getItem(localDataKey);
        if (localUserData) {
          try {
            const parsedUserData = JSON.parse(localUserData);
            if (parsedUserData.walletBalances) {
              setWalletBalances(parsedUserData.walletBalances);
              walletBalancesLoaded = true;
              console.log('⚡ تحميل فوري لأرصدة المحافظ من بيانات المستخدم:', parsedUserData.walletBalances);
            }
          } catch (error) {
            console.error('خطأ في قراءة بيانات المستخدم من localStorage:', error);
          }
        }
        
        // إذا لم يتم تحميل الأرصدة، جرب النسخة الاحتياطية العامة
        if (!walletBalancesLoaded) {
          const savedWalletBalances = localStorage.getItem(getWalletBalancesKey());
          if (savedWalletBalances) {
            try {
              const parsedWalletBalances = JSON.parse(savedWalletBalances);
              setWalletBalances(parsedWalletBalances);
              walletBalancesLoaded = true;
              console.log('⚡ تحميل فوري لأرصدة المحافظ من النسخة الاحتياطية:', parsedWalletBalances);
            } catch (error) {
              console.error('خطأ في قراءة أرصدة المحافظ من localStorage:', error);
            }
          }
        }
        
        // إذا لم يتم تحميل الأرصدة بعد، جرب النسخ الاحتياطية بالتوقيت
        if (!walletBalancesLoaded) {
          const allKeys = Object.keys(localStorage);
          const backupKeys = allKeys.filter(key => key.startsWith('walletBalances_backup_')).sort().reverse();
          
          for (const backupKey of backupKeys) {
            try {
              const backupData = localStorage.getItem(backupKey);
              if (backupData) {
                const parsedBackupData = JSON.parse(backupData);
                setWalletBalances(parsedBackupData);
                walletBalancesLoaded = true;
                console.log('⚡ تحميل فوري لأرصدة المحافظ من النسخة الاحتياطية بالتوقيت:', parsedBackupData);
                break;
              }
            } catch (error) {
              console.error('خطأ في قراءة النسخة الاحتياطية:', error);
              continue;
            }
          }
        }
        
        const savedCashBalance = localStorage.getItem(getCashBalanceKey());
        if (savedCashBalance) {
          setCashBalance(parseFloat(savedCashBalance));
          console.log('⚡ تحميل فوري لرصيد الدرج النقدي من localStorage:', savedCashBalance);
        }

        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const isActive = userData.isActive === true;
            
            // التحقق من التجربة المجانية
            const trialValidity = await FreeTrialService.checkTrialValidity(user.uid);
            const isOnTrial = trialValidity.isValid && !trialValidity.isExpired;
            
            setIsUserActive(isActive || isOnTrial);
            setIsOnFreeTrial(isOnTrial);
            setFreeTrialDaysRemaining(trialValidity.daysRemaining);
            setHasUsedFreeTrial(trialValidity.hasUsedTrial);
            setShowActivationModal(!isActive && !isOnTrial);
            
            console.log('📊 حالة المستخدم:', { 
              isActive, 
              isOnTrial, 
              daysRemaining: trialValidity.daysRemaining,
              hasUsedTrial: trialValidity.hasUsedTrial 
            });
          } else {
            // إذا لم يكن المستخدم موجود في قاعدة البيانات، اعتبره غير مفعل
            setIsUserActive(false);
            setShowActivationModal(true);
          }
        } catch (error) {
          console.error('خطأ في فحص حالة تفعيل المستخدم:', error);
          setIsUserActive(false);
          setShowActivationModal(true);
        } finally {
          setIsCheckingActivation(false);
        }

        // تحميل بيانات المستخدم من Firebase مع تجنب محو التغييرات الحديثة
        console.log('🔄 بدء تحميل بيانات المستخدم من Firebase...', { userId: user?.uid });
        
        // التحقق من وجود تغييرات محلية حديثة
        const recentLocalData = localStorage.getItem(localDataKey);
        let hasRecentLocalChanges = false;
        
        if (recentLocalData) {
          try {
            const parsedLocalData = JSON.parse(recentLocalData);
            const lastUpdated = new Date(parsedLocalData.lastUpdated);
            const now = new Date();
            const diffMinutes = (now.getTime() - lastUpdated.getTime()) / (1000 * 60);
            
            // إذا كانت التغييرات المحلية أحدث من دقيقة واحدة، لا تحمل من Firebase
            if (diffMinutes < 1) {
              hasRecentLocalChanges = true;
              console.log('⚡ توجد تغييرات محلية حديثة (أقل من دقيقة)، تجنب إعادة التحميل من Firebase');
              
              if (parsedLocalData.walletBalances) {
                setWalletBalances(parsedLocalData.walletBalances);
              }
              if (parsedLocalData.cashBalance !== undefined) {
                setCashBalance(parsedLocalData.cashBalance);
              }
            }
          } catch (error) {
            console.error('خطأ في قراءة البيانات المحلية:', error);
          }
        }
        
        // حذف البيانات المحلية القديمة (أكثر من 10 دقائق)
        if (recentLocalData && !hasRecentLocalChanges) {
          try {
            const parsedLocalData = JSON.parse(recentLocalData);
            const lastUpdated = new Date(parsedLocalData.lastUpdated);
            const now = new Date();
            const diffMinutes = (now.getTime() - lastUpdated.getTime()) / (1000 * 60);
            
            if (diffMinutes > 10) {
              console.log('🗑️ حذف البيانات المحلية القديمة (أكثر من 10 دقائق)');
              localStorage.removeItem(localDataKey);
            }
          } catch (error) {
            console.error('خطأ في حذف البيانات المحلية القديمة:', error);
          }
        }
        
        // تحميل من Firebase فقط إذا لم تكن هناك تغييرات محلية حديثة
        if (!hasRecentLocalChanges) {
          const userData = await userDataService.getUserData(user?.uid || 'user-1');
          console.log('📥 البيانات المحملة من Firebase:', userData);
          
          if (userData) {
            // تحميل الأرصدة فقط إذا لم تكن موجودة بالفعل
            if (userData.walletBalances !== undefined && Object.keys(walletBalances).length === 0) {
              console.log('👛 تحميل أرصدة المحافظ:', userData.walletBalances);
              setWalletBalances(userData.walletBalances);
              // حفظ البيانات في localStorage للاستعادة السريعة
              localStorage.setItem(getWalletBalancesKey(), JSON.stringify(userData.walletBalances));
            } else {
              // محاولة استعادة أرصدة المحافظ من localStorage أولاً
              const savedWalletBalances = localStorage.getItem(getWalletBalancesKey());
              if (savedWalletBalances) {
                try {
                  const parsedWalletBalances = JSON.parse(savedWalletBalances);
                  console.log('📱 استعادة أرصدة المحافظ من localStorage:', parsedWalletBalances);
                  setWalletBalances(parsedWalletBalances);
                  // حفظ البيانات المستعادة في Firebase
                  await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: parsedWalletBalances });
                } catch (parseError) {
                  console.error('خطأ في قراءة أرصدة المحافظ من localStorage:', parseError);
                  // استخدام القيم الافتراضية في حالة فشل قراءة localStorage
                  const defaultBalances = {
                    'wallet-1': 10000,
                    'wallet-2': 5000
                  };
                  setWalletBalances(defaultBalances);
                  // حفظ القيم الافتراضية في localStorage
                  localStorage.setItem(getWalletBalancesKey(), JSON.stringify(defaultBalances));
                  await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: defaultBalances });
                }
              } else {
                // إضافة أرصدة افتراضية للمحافظ إذا لم تكن موجودة في localStorage أو Firebase
                console.log('⚠️ لا توجد أرصدة محافظ في Firebase أو localStorage، إنشاء أرصدة افتراضية');
                const defaultBalances = {
                  'wallet-1': 10000,
                  'wallet-2': 5000
                };
                setWalletBalances(defaultBalances);
                // حفظ القيم الافتراضية في localStorage
                localStorage.setItem(getWalletBalancesKey(), JSON.stringify(defaultBalances));
                await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: defaultBalances });
              }
            }

            // تحميل رصيد الدرج النقدي فقط إذا لم يكن موجود بالفعل
            if (userData.cashBalance !== undefined && cashBalance === 0) {
              console.log('💰 تحميل رصيد الدرج النقدي:', userData.cashBalance);
              setCashBalance(userData.cashBalance);
              // حفظ البيانات في localStorage للاستعادة السريعة
              localStorage.setItem(getCashBalanceKey(), userData.cashBalance.toString());
            } else {
              console.log('⚠️ لا يوجد رصيد درج نقدي، استخدام القيمة الافتراضية: 0');
              setCashBalance(0);
              // حفظ القيمة الافتراضية في localStorage
              localStorage.setItem(getCashBalanceKey(), '0');
            }

            // تحميل المعاملات المحذوفة من Firebase
            try {
              const firebaseDeletedTransactions = await userDataService.getDeletedTransactions(user?.uid || '');
              if (firebaseDeletedTransactions && firebaseDeletedTransactions.length > 0) {
                setDeletedTransactions(firebaseDeletedTransactions);
                console.log('🗑️ تم تحميل المعاملات المحذوفة من Firebase:', firebaseDeletedTransactions.length);
              } else {
                // في حالة عدم وجود معاملات محذوفة في Firebase، محاولة تحميلها من localStorage
                const savedDeletedTransactions = localStorage.getItem(getDeletedTransactionsKey());
                if (savedDeletedTransactions) {
                  try {
                    const parsedDeletedTransactions = JSON.parse(savedDeletedTransactions);
                    setDeletedTransactions(parsedDeletedTransactions);
                    console.log('🗑️ تم تحميل المعاملات المحذوفة من localStorage:', parsedDeletedTransactions.length);
                  } catch (parseError) {
                    console.error('خطأ في قراءة المعاملات المحذوفة من localStorage:', parseError);
                  }
                }
              }
            } catch (error) {
              console.error('خطأ في تحميل المعاملات المحذوفة من Firebase:', error);
              // في حالة الخطأ، محاولة تحميلها من localStorage
              const savedDeletedTransactions = localStorage.getItem(getDeletedTransactionsKey());
              if (savedDeletedTransactions) {
                try {
                  const parsedDeletedTransactions = JSON.parse(savedDeletedTransactions);
                  setDeletedTransactions(parsedDeletedTransactions);
                  console.log('🗑️ تم تحميل المعاملات المحذوفة من localStorage (fallback):', parsedDeletedTransactions.length);
                } catch (parseError) {
                  console.error('خطأ في قراءة المعاملات المحذوفة من localStorage:', parseError);
                }
              }
            }
          } else {
            // في حالة عدم وجود userData في Firebase، محاولة استعادة البيانات من localStorage
            console.log('⚠️ لا توجد بيانات مستخدم في Firebase، محاولة استعادة من localStorage');
            
            // استعادة أرصدة المحافظ من localStorage
            const savedWalletBalances = localStorage.getItem(getWalletBalancesKey());
            if (savedWalletBalances) {
              try {
                const parsedWalletBalances = JSON.parse(savedWalletBalances);
                console.log('📱 استعادة أرصدة المحافظ من localStorage:', parsedWalletBalances);
                setWalletBalances(parsedWalletBalances);
              } catch (parseError) {
                console.error('خطأ في قراءة أرصدة المحافظ من localStorage:', parseError);
              }
            }
            
            // استعادة رصيد الدرج النقدي من localStorage
            const savedCashBalance = localStorage.getItem(getCashBalanceKey());
            if (savedCashBalance) {
              setCashBalance(parseFloat(savedCashBalance));
              console.log('💰 استعادة رصيد الدرج النقدي من localStorage:', savedCashBalance);
            }

            // تحميل المعاملات المحذوفة من Firebase أو localStorage
            try {
              const firebaseDeletedTransactions = await userDataService.getDeletedTransactions(user?.uid || '');
              if (firebaseDeletedTransactions && firebaseDeletedTransactions.length > 0) {
                setDeletedTransactions(firebaseDeletedTransactions);
                console.log('🗑️ تم تحميل المعاملات المحذوفة من Firebase:', firebaseDeletedTransactions.length);
              } else {
                // في حالة عدم وجود معاملات محذوفة في Firebase، محاولة تحميلها من localStorage
                const savedDeletedTransactions = localStorage.getItem(getDeletedTransactionsKey());
                if (savedDeletedTransactions) {
                  try {
                    const parsedDeletedTransactions = JSON.parse(savedDeletedTransactions);
                    setDeletedTransactions(parsedDeletedTransactions);
                    console.log('🗑️ تم تحميل المعاملات المحذوفة من localStorage:', parsedDeletedTransactions.length);
                  } catch (parseError) {
                    console.error('خطأ في قراءة المعاملات المحذوفة من localStorage:', parseError);
                  }
                }
              }
            } catch (error) {
              console.error('خطأ في تحميل المعاملات المحذوفة من Firebase:', error);
              // في حالة الخطأ، محاولة تحميلها من localStorage
              const savedDeletedTransactions = localStorage.getItem(getDeletedTransactionsKey());
              if (savedDeletedTransactions) {
                try {
                  const parsedDeletedTransactions = JSON.parse(savedDeletedTransactions);
                  setDeletedTransactions(parsedDeletedTransactions);
                  console.log('🗑️ تم تحميل المعاملات المحذوفة من localStorage (fallback):', parsedDeletedTransactions.length);
                } catch (parseError) {
                  console.error('خطأ في قراءة المعاملات المحذوفة من localStorage:', parseError);
                }
              }
            }
          }
        }

        // تحميل المحافظ من Firebase باستخدام merchantWalletService
        try {
          const firebaseWallets = await merchantWalletService.getByMerchantId(user?.uid || '');
          if (firebaseWallets && firebaseWallets.length > 0) {
            // تحويل المحافظ من Firebase إلى التنسيق المطلوب
            const formattedWallets = firebaseWallets.map(w => ({
              id: w.id,
              name: w.label || 'محفظة بدون اسم',
              phone: w.msisdn,
              isDefault: false, // يمكن تحديد المحفظة الافتراضية لاحقاً
              monthlyWithdrawalLimit: w.withdrawLimit || 200000,
              monthlyTransferLimit: w.transferLimit || 200000
            }));
            
            setWallets(formattedWallets);
            
            // Set default wallet as selected if available
            const defaultWallet = formattedWallets[0]; // استخدام أول محفظة كافتراضية
            if (defaultWallet) {
              setSelectedWallet(defaultWallet.id);
              setSenderPhone(defaultWallet.phone);
            }
          } else {
            // إضافة محافظ افتراضية إذا لم تكن موجودة
            const defaultWallets = [
              {
                id: 'wallet-1',
                name: 'المحفظة الرئيسية',
                phone: '01030302038',
                isDefault: true,
                monthlyWithdrawalLimit: 200000,
                monthlyTransferLimit: 200000
              },
              {
                id: 'wallet-2', 
                name: 'محفظة احتياطية',
                phone: '01234567890',
                isDefault: false,
                monthlyWithdrawalLimit: 200000,
                monthlyTransferLimit: 200000
              }
            ];
            
            setWallets(defaultWallets);
            
            // تعيين المحفظة الافتراضية
            setSelectedWallet('wallet-1');
            setSenderPhone('01030302038');
          }
        } catch (error) {
          console.error('خطأ في تحميل المحافظ من Firebase:', error);
          // Fallback to localStorage
          const savedWallets = localStorage.getItem(getWalletsKey());
          if (savedWallets) {
            const parsedWallets = JSON.parse(savedWallets);
            setWallets(parsedWallets);
            
            const defaultWallet = parsedWallets.find((w: any) => w.isDefault) || parsedWallets[0];
            if (defaultWallet) {
              setSelectedWallet(defaultWallet.id);
              setSenderPhone(defaultWallet.phone);
            }
          }
        }

        // تحميل المعاملات من Firebase
        const userTransactions = await userDataService.getUserTransactions(user?.uid || 'user-1');
        if (userTransactions && userTransactions.length > 0) {
          console.log('📊 تم تحميل المعاملات من Firebase:', userTransactions.length);
          
          // تحويل التواريخ وفلترة المعاملات المحذوفة
          const transactionsWithDates = userTransactions.map((tx: any) => ({
            ...tx,
            createdAt: new Date(tx.createdAt)
          }));
          
          // تحميل قائمة المعاملات المحذوفة للفلترة
          const deletedTransactionIds = deletedTransactions.map(dt => dt.id || dt.originalTransactionId);
          
          // فلترة المعاملات المحذوفة
          const activeTransactions = transactionsWithDates.filter(tx => 
            !deletedTransactionIds.includes(tx.id)
          );
          
          console.log('✅ تم فلترة المعاملات المحذوفة:', {
            total: userTransactions.length,
            deleted: deletedTransactionIds.length,
            active: activeTransactions.length
          });
          
          setTransactions(activeTransactions);
        }

        // مزامنة البيانات المحلية مع Firebase بعد التحميل الناجح
        await syncLocalDataWithFirebase();

      } catch (error) {
        console.error('خطأ في تحميل بيانات المستخدم من Firebase:', error);
        // Fallback to localStorage if Firebase fails
        const savedCashBalance = localStorage.getItem(getCashBalanceKey());
        if (savedCashBalance) {
          setCashBalance(parseFloat(savedCashBalance));
        }
        
        // Fallback لأرصدة المحافظ من localStorage
        const savedWalletBalances = localStorage.getItem(getWalletBalancesKey());
        if (savedWalletBalances) {
          try {
            const parsedWalletBalances = JSON.parse(savedWalletBalances);
            setWalletBalances(parsedWalletBalances);
            console.log('📱 تم استعادة أرصدة المحافظ من localStorage:', parsedWalletBalances);
          } catch (parseError) {
            console.error('خطأ في قراءة أرصدة المحافظ من localStorage:', parseError);
          }
        }
      }
    };

    loadUserData();

    // تطبيق التصفير التلقائي للحدود في اليوم الأول من كل شهر
    const autoResetLimits = async () => {
      try {
        for (const wallet of wallets) {
          await walletLimitsService.autoResetLimitsIfNeeded(wallet.phone);
        }
      } catch (error) {
        console.error('خطأ في التصفير التلقائي للحدود:', error);
      }
    };

    // تطبيق التصفير التلقائي للتقارير منفصل عن الحدود
    const autoResetReports = () => {
      try {
        const resetResult = reportsService.autoResetReportsIfNeeded(user?.uid);
        if (resetResult.dailyReset || resetResult.monthlyReset) {
          console.log('تم التصفير التلقائي:', resetResult);
          // لا حاجة لإعادة تحميل المعاملات لأن النظام الجديد يخفي المعاملات بدلاً من حذفها
        }
      } catch (error) {
        console.error('خطأ في التصفير التلقائي للتقارير:', error);
      }
    };

    autoResetLimits();
    autoResetReports();
    
    // جلب بيانات الاشتراك
    fetchSubscriptionData();
    
    console.log('🔥 useEffect loadUserData completed');
  }, [user?.uid]);

  // Update sender phone when wallet selection changes
  const handleWalletChange = (walletId: string) => {
    setSelectedWallet(walletId);
    const wallet = wallets.find(w => w.id === walletId);
    if (wallet) {
      setSenderPhone(wallet.phone);
    }
  };

  // Handle transaction type changes
  const handleTransactionTypeChange = (type: 'transfer' | 'withdraw') => {
    setTransactionType(type);
    // Clear receiver phone when switching transaction types
    setReceiverPhone('');
    // Clear amount when switching transaction types
    setAmount('');
  };

  // Handle transaction click to show details
  const handleTransactionClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsTransactionDetailsOpen(true);
  };

  // Handle transaction deletion
  const handleDeleteTransaction = async (transactionId: string) => {
    // التحقق من وجود المستخدم أولاً
    if (!user?.uid) {
      toast({
        title: "خطأ في المصادقة",
        description: "يجب تسجيل الدخول أولاً لحذف المعاملات",
        variant: "destructive",
      });
      return;
    }

    // العثور على المعاملة المراد حذفها
    const transactionToDelete = transactions.find(t => t.id === transactionId);
    
    if (!transactionToDelete) {
      toast({
        title: "خطأ في الحذف",
        description: "لم يتم العثور على المعاملة المطلوب حذفها",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('🗑️ بدء عملية حذف المعاملة:', transactionId);
      
      // تحديث الحالة المحلية أولاً (للاستجابة السريعة)
      const updatedDeletedTransactions = [...deletedTransactions, transactionToDelete];
      const updatedTransactions = transactions.filter(t => t.id !== transactionId);
      
      setDeletedTransactions(updatedDeletedTransactions);
      setTransactions(updatedTransactions);
      setIsTransactionDetailsOpen(false);
      
      // حفظ في localStorage فوراً
      localStorage.setItem(getDeletedTransactionsKey(), JSON.stringify(updatedDeletedTransactions));
      localStorage.setItem(getTransactionsKey(), JSON.stringify(updatedTransactions));
      
      console.log('✅ تم تحديث البيانات المحلية بنجاح');
      
      // إظهار رسالة نجاح فورية
      toast({
        title: "تم نقل المعاملة إلى المحذوفات",
        description: "تم نقل المعاملة إلى قائمة المحذوفات بنجاح. يمكنك استرجاعها لاحقاً",
      });

      // محاولة حفظ في Firebase في الخلفية
      try {
        console.log('🔄 محاولة حذف المعاملة نهائياً من Firebase...', {
          transactionId: transactionToDelete.id,
          userId: user.uid,
          transactionData: transactionToDelete
        });
        
        // حذف المعاملة نهائياً من مجموعة userTransactions
        await userDataService.removeUserTransaction(user.uid, transactionToDelete.id);
        
        console.log('✅ تم حذف المعاملة نهائياً من Firebase userTransactions');
        
        // حفظ المعاملة في مجموعة المحذوفات للاحتفاظ بسجل
        await userDataService.saveDeletedTransaction({
          ...transactionToDelete,
          userId: user.uid,
          originalTransactionId: transactionToDelete.id,
          deletedAt: new Date().toISOString()
        });
        
        console.log('✅ تم حفظ المعاملة في سجل المحذوفات مع تاريخ الحذف');
        
      } catch (firebaseError) {
        console.warn('⚠️ فشل في حفظ البيانات في Firebase، لكن العملية تمت محلياً:', firebaseError);
        
        // لا نظهر رسالة خطأ للمستخدم لأن العملية تمت محلياً
        // فقط نسجل التحذير في وحدة التحكم
        
        // يمكن إضافة آلية إعادة المحاولة لاحقاً
        setTimeout(async () => {
          try {
            console.log('🔄 إعادة محاولة حذف المعاملة نهائياً من Firebase...');
            
            // حذف المعاملة نهائياً من مجموعة userTransactions
            await userDataService.removeUserTransaction(user.uid, transactionToDelete.id);
            
            // حفظ المعاملة في مجموعة المحذوفات للاحتفاظ بسجل
            await userDataService.saveDeletedTransaction({
              ...transactionToDelete,
              userId: user.uid,
              originalTransactionId: transactionToDelete.id
            });
            
            console.log('✅ نجحت إعادة المحاولة - تم حذف المعاملة نهائياً من Firebase');
          } catch (retryError) {
            console.error('❌ فشلت إعادة المحاولة:', retryError);
          }
        }, 5000); // إعادة المحاولة بعد 5 ثوانٍ
      }
      
    } catch (error) {
      console.error('❌ خطأ عام في حذف المعاملة:', error);
      
      // في حالة فشل العملية بالكامل، نعيد الحالة السابقة
      const originalTransactions = [...transactions];
      const originalDeletedTransactions = [...deletedTransactions];
      
      setTransactions(originalTransactions);
      setDeletedTransactions(originalDeletedTransactions);
      
      // استعادة البيانات في localStorage
      localStorage.setItem(getTransactionsKey(), JSON.stringify(originalTransactions));
      localStorage.setItem(getDeletedTransactionsKey(), JSON.stringify(originalDeletedTransactions));
      
      toast({
        title: "خطأ في الحذف",
        description: "حدث خطأ أثناء حذف المعاملة. يرجى المحاولة مرة أخرى",
        variant: "destructive",
      });
    }
  };

  // Calculate withdrawal commission (using dynamic rate from localStorage)
  const calculateWithdrawalCommission = (amount: number) => {
    const savedRate = localStorage.getItem(getWithdrawalCommissionRateKey());
    const rate = savedRate ? parseFloat(savedRate) : 10; // Default to 10 if not found
    return Math.ceil((amount / 1000) * rate);
  };

  // Calculate transfer commission (5 per 1000)
  const calculateTransferCommission = (amount: number) => {
    return Math.ceil((amount / 1000) * 5);
  };

  const getWithdrawalTotal = () => {
    const amountNum = parseFloat(amount) || 0;
    const commission = calculateWithdrawalCommission(amountNum);
    return amountNum + commission;
  };

  const getTransferTotal = () => {
    const amountNum = parseFloat(amount) || 0;
    const commission = calculateTransferCommission(amountNum);
    return amountNum + commission;
  };

  // حساب الإحصائيات اليومية والشهرية للمحفظة المحددة
  const calculateDailyStats = (walletId?: string) => {
    const today = new Date().toDateString();
    let todayTransactions = transactions.filter(tx => 
      new Date(tx.createdAt).toDateString() === today && tx.status === 'completed'
    );
    
    // تصفية المعاملات حسب المحفظة المحددة إذا تم تحديد محفظة
    if (walletId) {
      todayTransactions = todayTransactions.filter(tx => tx.fromWallet === walletId);
    }
    
    // تصفية المعاملات المخفية من التقارير اليومية
    const visibleTransactions = reportsService.filterVisibleTransactions(todayTransactions, 'daily', user?.uid);
    
    const totalTransactions = visibleTransactions.length;
    // حساب المبلغ الإجمالي من المبلغ الأصلي فقط (بدون ازدواجية)
    const totalAmount = visibleTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    
    // إصلاح حساب المبالغ المسحوبة والمحولة
    const totalWithdrawn = visibleTransactions
      .filter(tx => tx.type === 'withdraw')
      .reduce((sum, tx) => {
        // استخدام withdrawnAmount إذا كان موجود، وإلا استخدام amount
        const amount = tx.withdrawnAmount !== undefined ? tx.withdrawnAmount : tx.amount;
        return sum + amount;
      }, 0);
      
    const totalSent = visibleTransactions
      .filter(tx => tx.type === 'send')
      .reduce((sum, tx) => {
        // استخدام sentAmount إذا كان موجود، وإلا استخدام amount
        const amount = tx.sentAmount !== undefined ? tx.sentAmount : tx.amount;
        return sum + amount;
      }, 0);

    return { totalTransactions, totalAmount, totalWithdrawn, totalSent };
  };

  const calculateMonthlyStats = (walletId?: string) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    let monthlyTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.createdAt);
      return txDate.getMonth() === currentMonth && 
             txDate.getFullYear() === currentYear && 
             tx.status === 'completed';
    });
    
    // تصفية المعاملات حسب المحفظة المحددة إذا تم تحديد محفظة
    if (walletId) {
      monthlyTransactions = monthlyTransactions.filter(tx => tx.fromWallet === walletId);
    }
    
    // تصفية المعاملات المخفية من التقارير الشهرية
    const visibleMonthlyTransactions = reportsService.filterVisibleTransactions(monthlyTransactions, 'monthly', user?.uid);
    
    const totalTransactions = visibleMonthlyTransactions.length;
    // حساب المبلغ الإجمالي من المبلغ الأصلي فقط (بدون ازدواجية)
    const totalAmount = visibleMonthlyTransactions.reduce((sum, tx) => sum + tx.amount, 0);
    
    // إصلاح حساب المبالغ المسحوبة والمحولة للتقارير الشهرية
    const totalWithdrawn = visibleMonthlyTransactions
      .filter(tx => tx.type === 'withdraw')
      .reduce((sum, tx) => {
        // استخدام withdrawnAmount إذا كان موجود، وإلا استخدام amount
        const amount = tx.withdrawnAmount !== undefined ? tx.withdrawnAmount : tx.amount;
        return sum + amount;
      }, 0);
      
    const totalSent = visibleMonthlyTransactions
      .filter(tx => tx.type === 'send')
      .reduce((sum, tx) => {
        // استخدام sentAmount إذا كان موجود، وإلا استخدام amount
        const amount = tx.sentAmount !== undefined ? tx.sentAmount : tx.amount;
        return sum + amount;
      }, 0);

    return { totalTransactions, totalAmount, totalWithdrawn, totalSent };
  };

  // حساب الاستخدام الشهري للمحفظة المختارة
  const calculateWalletMonthlyUsage = (walletId: string) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const walletTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.createdAt);
      return txDate.getMonth() === currentMonth && 
             txDate.getFullYear() === currentYear && 
             tx.status === 'completed' &&
             tx.fromWallet === walletId;
    });
    
    const totalWithdrawn = walletTransactions
      .filter(tx => tx.type === 'withdraw')
      .reduce((sum, tx) => {
        const amount = tx.withdrawnAmount || tx.amount;
        return sum + amount;
      }, 0);
      
    const totalTransferred = walletTransactions
      .filter(tx => tx.type === 'send')
      .reduce((sum, tx) => {
        const amount = tx.sentAmount || tx.amount;
        return sum + amount;
      }, 0);

    return { totalWithdrawn, totalTransferred };
  };

  // حساب المبالغ المسحوبة والمحولة هذا الشهر
  const currentMonthlyStats = calculateMonthlyStats();
  const monthlyWithdrawn = currentMonthlyStats.totalWithdrawn;
  const monthlyTransferred = currentMonthlyStats.totalSent;

  // Load transactions from localStorage on component mount
  useEffect(() => {
    const savedTransactions = localStorage.getItem(getTransactionsKey());
    if (savedTransactions) {
      const parsedTransactions = JSON.parse(savedTransactions);
      // Convert date strings back to Date objects
      const transactionsWithDates = parsedTransactions.map((tx: any) => ({
        ...tx,
        createdAt: new Date(tx.createdAt)
      }));
      setTransactions(transactionsWithDates);
    }
  }, []);

  // Save transactions to localStorage whenever transactions change
  useEffect(() => {
    if (transactions.length > 0) {
      localStorage.setItem(getTransactionsKey(), JSON.stringify(transactions));
    }
  }, [transactions]);

  const handleTransaction = async () => {
    console.log('🔄 بدء عملية التحويل/السحب');
    console.log('📊 البيانات المدخلة:', {
      senderPhone,
      receiverPhone,
      amount,
      transactionType
    });

    if (!senderPhone || !amount) {
      console.log('❌ خطأ: بيانات ناقصة');
      toast({
        title: "خطأ في البيانات",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (transactionType === 'transfer' && !receiverPhone) {
      console.log('❌ خطأ: رقم المستقبل مفقود');
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال رقم المستقبل",
        variant: "destructive",
      });
      return;
    }

    const amountNum = parseFloat(amount);
    console.log('💰 المبلغ المحول:', amountNum);
    
    if (amountNum <= 0) {
      console.log('❌ خطأ: مبلغ غير صحيح');
      toast({
        title: "خطأ في المبلغ",
        description: "يرجى إدخال مبلغ صحيح",
        variant: "destructive",
      });
      return;
    }

    // التحقق من الحدود الشهرية للمحفظة المختارة
    const selectedWalletObj = wallets.find(w => w.id === selectedWallet);
    if (!selectedWalletObj) {
      toast({
        title: "خطأ في المحفظة",
        description: "يرجى اختيار محفظة صحيحة",
        variant: "destructive",
      });
      return;
    }

    const walletUsage = calculateWalletMonthlyUsage(selectedWallet);
    console.log('📈 فحص الحدود الشهرية للمحفظة المختارة');
    console.log('📊 الإحصائيات الشهرية للمحفظة:', {
      walletId: selectedWallet,
      walletName: selectedWalletObj.name,
      currentWithdrawn: walletUsage.totalWithdrawn,
      currentTransferred: walletUsage.totalTransferred,
      withdrawalLimit: selectedWalletObj.monthlyWithdrawalLimit,
      transferLimit: selectedWalletObj.monthlyTransferLimit
    });

    if (transactionType === 'withdraw') {
      console.log('🏧 فحص حد السحب الشهري للمحفظة');
      console.log(`💸 المسحوب حالياً من المحفظة: ${walletUsage.totalWithdrawn}, المبلغ الجديد: ${amountNum}, الحد الأقصى: ${selectedWalletObj.monthlyWithdrawalLimit}`);
      
      if (walletUsage.totalWithdrawn + amountNum > selectedWalletObj.monthlyWithdrawalLimit) {
        console.log('❌ تجاوز حد السحب الشهري للمحفظة');
        toast({
          title: "تجاوز حد السحب الشهري",
          description: `لا يمكن سحب أكثر من ${selectedWalletObj.monthlyWithdrawalLimit} جنيه شهرياً من محفظة ${selectedWalletObj.name}`,
          variant: "destructive",
        });
        return;
      }
    } else {
      console.log('💸 فحص حد التحويل الشهري للمحفظة');
      console.log(`📤 المحول حالياً من المحفظة: ${walletUsage.totalTransferred}, المبلغ الجديد: ${amountNum}, الحد الأقصى: ${selectedWalletObj.monthlyTransferLimit}`);
      
      if (walletUsage.totalTransferred + amountNum > selectedWalletObj.monthlyTransferLimit) {
        console.log('❌ تجاوز حد التحويل الشهري للمحفظة');
        toast({
          title: "تجاوز حد التحويل الشهري",
          description: `لا يمكن تحويل أكثر من ${selectedWalletObj.monthlyTransferLimit} جنيه شهرياً من محفظة ${selectedWalletObj.name}`,
          variant: "destructive",
        });
        return;
      }
    }

    // الحصول على اسم المحل من بيانات المستخدم
    const merchantShopName = user?.displayName || 'محل كاشي لينك';

    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: transactionType === 'transfer' ? 'send' : 'withdraw',
      senderPhone,
      receiverPhone: transactionType === 'transfer' ? receiverPhone : senderPhone,
      amount: amountNum,
      status: 'completed',
      createdAt: new Date(),
      withdrawnAmount: transactionType === 'withdraw' ? amountNum : undefined,
      sentAmount: transactionType === 'transfer' ? amountNum : undefined,
      fromWallet: selectedWallet,
      // البيانات الجديدة للإيصال المفصل
      senderNumber: senderPhone,
      senderName: senderPhone,
      shopName: selectedWalletObj?.name || 'المحفظة الرئيسية',
      transferredAmount: transactionType === 'transfer' ? amountNum : undefined,
      receiverNumber: transactionType === 'transfer' ? receiverPhone : undefined,
      withdrawnAmountDetailed: transactionType === 'withdraw' ? amountNum : undefined,
      merchantShopName: merchantShopName,
      transactionReference: `TXN-${Date.now()}`,
      commission: Math.round(amountNum * 0.01), // عمولة 1%
      notes: transactionType === 'transfer' ? 
        `تحويل من ${senderPhone} إلى ${receiverPhone}` : 
        `سحب نقدي من محفظة ${senderPhone}`
    };

    // التحقق من صحة العملية باستخدام الخدمة الجديدة
    const validation = WalletCashService.validateTransaction(
      amountNum,
      transactionType,
      cashBalance,
      walletBalances
    );

    if (!validation.isValid) {
      toast({
        title: "خطأ في العملية",
        description: validation.error,
        variant: "destructive",
      });
      return;
    }

    // إظهار تحذير إذا كان هناك تحذير
    if (validation.warning) {
      toast({
        title: "تحذير",
        description: validation.warning,
        variant: "destructive",
      });
    }

    // معالجة العملية باستخدام الخدمة الجديدة
    let result;
    if (transactionType === 'transfer') {
      result = WalletCashService.deductFromWalletsAddToCash(
        amountNum,
        cashBalance,
        walletBalances,
        wallets
      );
    } else {
      result = WalletCashService.deductFromCashAddToWallets(
        amountNum,
        cashBalance,
        walletBalances,
        wallets
      );
    }

    if (!result.success) {
      toast({
        title: "فشل في العملية",
        description: result.error || result.message,
        variant: "destructive",
      });
      return;
    }

    // الحصول على القيم الجديدة من نتيجة العملية
    const newCashBalance = result.newCashBalance;
    const newWalletBalances = result.newWalletBalances;

    // حفظ المعاملة والبيانات المحدثة في Firebase أولاً لضمان المزامنة الفورية
    try {
      console.log('🔄 بدء حفظ المعاملة في Firebase فورًا...');
      console.log('📊 البيانات المحدثة:', {
        cashBalance: newCashBalance,
        walletBalances: newWalletBalances,
        transactionType,
        amount: amountNum
      });

      // إنشاء بيانات المعاملة
      const transactionData = {
        type: transactionType === 'transfer' ? 'send' : 'withdraw',
        senderPhone,
        receiverPhone: transactionType === 'transfer' ? receiverPhone : senderPhone,
        amount: amountNum,
        status: 'completed',
        userId: user?.uid || 'user-1'
      };

      // حفظ البيانات المحدثة في Firebase أولاً
      await userDataService.updateUserData(user?.uid || 'user-1', {
        cashBalance: newCashBalance,
        walletBalances: newWalletBalances
      });
      console.log('✅ تم حفظ البيانات المحدثة في Firebase بنجاح');

      // حفظ المعاملة في مجموعة transactions
      await transactionService.create(transactionData);
      console.log('✅ تم حفظ المعاملة في مجموعة transactions بنجاح');

      // حفظ المعاملة في مجموعة userTransactions أيضاً
      await userDataService.saveUserTransaction(user?.uid || 'user-1', {
        ...transactionData,
        transactionType,
        fromWallet: selectedWallet,
        toWallet: transactionType === 'transfer' ? 'cash' : null,
        description: `${transactionType === 'transfer' ? 'تحويل' : 'سحب'} ${amountNum} من ${selectedWallet} ${transactionType === 'transfer' ? 'إلى الدرج النقدي' : ''}`
      });
      console.log('✅ تم حفظ المعاملة في مجموعة userTransactions بنجاح');

      // تحديث الحالة المحلية بعد نجاح الحفظ في Firebase
      setCashBalance(newCashBalance);
      setWalletBalances(newWalletBalances);
      setTransactions(prev => [newTransaction, ...prev]);
      
      // حفظ البيانات المحدثة في localStorage
      localStorage.setItem(getCashBalanceKey(), newCashBalance.toString());
      localStorage.setItem(getWalletBalancesKey(), JSON.stringify(newWalletBalances));
      
      // حفظ البيانات المحدثة في البيانات المحلية المؤقتة لتجنب إعادة التحميل من Firebase
      const localDataKey = `userData_${user?.uid}`;
      const localData = {
        cashBalance: newCashBalance,
        walletBalances: newWalletBalances,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem(localDataKey, JSON.stringify(localData));
      
      console.log('✅ تم تحديث الحالة المحلية وحفظها في localStorage والبيانات المؤقتة بعد نجاح المزامنة مع Firebase');

    } catch (error) {
      console.error('❌ خطأ في حفظ المعاملة في Firebase:', error);
      
      // تحديد نوع الخطأ
      let errorMessage = "حدث خطأ غير معروف";
      if (error instanceof Error) {
        errorMessage = error.message;
        console.error('تفاصيل الخطأ:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
      
      // في حالة فشل الحفظ في Firebase، لا نقوم بتحديث الحالة المحلية
      // نعرض رسالة خطأ ونحتفظ بالقيم الأصلية
      toast({
        title: "خطأ في الحفظ",
        description: `فشل في حفظ البيانات في الخادم: ${errorMessage}. يرجى المحاولة مرة أخرى.`,
        variant: "destructive",
      });
      
      console.log('❌ تم إلغاء العملية - لم يتم تحديث الحالة المحلية بسبب فشل المزامنة مع Firebase');
      return;
    }
    
    // Clear form
    setReceiverPhone('');
    setAmount('');

    toast({
      title: transactionType === 'transfer' ? "تم التحويل بنجاح" : "تم السحب بنجاح",
      description: result.message,
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-2.5 w-2.5 text-green-500" />;
      case 'pending':
        return <Clock className="h-2.5 w-2.5 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-2.5 w-2.5 text-red-500" />;
      default:
        return <Clock className="h-2.5 w-2.5 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'مكتمل';
      case 'pending':
        return 'معلق';
      case 'failed':
        return 'فاشل';
      default:
        return 'غير معروف';
    }
  };

  const filteredTransactions = getFilteredTransactions().filter(transaction => {
    if (activeTab === 'all') return true;
    if (activeTab === 'send') return transaction.type === 'send';
    if (activeTab === 'receive') return transaction.type === 'receive';
    if (activeTab === 'withdraw') return transaction.type === 'withdraw';
    if (activeTab === 'deleted') return false; // المحذوفات لها تبويب منفصل
    return true;
  });

  // دالة لاسترجاع المعاملة المحذوفة
  const restoreTransaction = (transactionId: string) => {
    const transactionToRestore = deletedTransactions.find(t => t.id === transactionId);
    
    if (transactionToRestore) {
      // إضافة المعاملة إلى القائمة الرئيسية
      const updatedTransactions = [transactionToRestore, ...transactions];
      setTransactions(updatedTransactions);
      localStorage.setItem(getTransactionsKey(), JSON.stringify(updatedTransactions));
      
      // إزالة المعاملة من قائمة المحذوفات
      const updatedDeletedTransactions = deletedTransactions.filter(t => t.id !== transactionId);
      setDeletedTransactions(updatedDeletedTransactions);
      localStorage.setItem(getDeletedTransactionsKey(), JSON.stringify(updatedDeletedTransactions));
      
      toast({
        title: "تم استرجاع المعاملة",
        description: "تم استرجاع المعاملة بنجاح إلى القائمة الرئيسية",
      });
    }
  };

  // دالة لحذف المعاملة نهائياً
  const permanentlyDeleteTransaction = async (transactionId: string) => {
    // التحقق من وجود المستخدم أولاً
    if (!user?.uid) {
      toast({
        title: "خطأ في المصادقة",
        description: "يجب تسجيل الدخول أولاً لحذف المعاملات",
        variant: "destructive",
      });
      return;
    }

    try {
      const updatedDeletedTransactions = deletedTransactions.filter(t => t.id !== transactionId);
      setDeletedTransactions(updatedDeletedTransactions);
      localStorage.setItem(getDeletedTransactionsKey(), JSON.stringify(updatedDeletedTransactions));
      
      // حذف المعاملة من Firebase أيضاً
      await userDataService.permanentlyDeleteTransaction(transactionId, user.uid);
      
      toast({
        title: "تم حذف المعاملة نهائياً",
        description: "تم حذف المعاملة نهائياً ولا يمكن استرجاعها",
      });
    } catch (error) {
      console.error('خطأ في الحذف النهائي:', error);
      toast({
        title: "خطأ في الحذف النهائي",
        description: "حدث خطأ أثناء الحذف النهائي للمعاملة. يرجى المحاولة مرة أخرى",
        variant: "destructive",
      });
    }
  };

  // دوال التصفير
  const handleResetDaily = () => {
    setResetType('daily');
    setIsResetDialogOpen(true);
  };

  const handleResetMonthly = () => {
    setResetType('monthly');
    setIsResetDialogOpen(true);
  };

  const handleResetSuccess = () => {
    if (resetType === 'daily') {
      // تصفير المعاملات اليومية فقط (بدون تأثير على حدود المحافظ)
      const hiddenIds = reportsService.resetReportsManually('daily', transactions, user?.uid);
      
      toast({
        title: "تم تصفير المعاملات اليومية",
        description: `تم إخفاء ${hiddenIds.length} معاملة من تقارير اليوم (الحدود لم تتأثر)`,
      });
    } else {
      // تصفير المعاملات الشهرية فقط (بدون تأثير على حدود المحافظ)
      const hiddenIds = reportsService.resetReportsManually('monthly', transactions, user?.uid);
      
      toast({
        title: "تم تصفير المعاملات الشهرية",
        description: `تم إخفاء ${hiddenIds.length} معاملة من تقارير الشهر (الحدود لم تتأثر)`,
      });
    }
    
    setIsResetDialogOpen(false);
  };

  const getResetDialogTitle = () => {
    return resetType === 'daily' ? 'تصفير المعاملات اليومية' : 'تصفير المعاملات الشهرية';
  };

  const getResetDialogDescription = () => {
    return resetType === 'daily' 
      ? 'أدخل الرقم السري لتصفير جميع معاملات اليوم'
      : 'أدخل الرقم السري لتصفير جميع معاملات الشهر';
  };

  // دوال تعديل الأرصدة
  const handleEditCashBalance = () => {
    setIsEditCashDialogOpen(true);
  };

  const handleEditWalletBalance = (walletId: string) => {
    setEditingWalletId(walletId);
    setIsAddToWalletDialogOpen(true);
  };

  const handleEditCashSuccess = (newBalance: number) => {
    setCashBalance(newBalance);
    localStorage.setItem(getCashBalanceKey(), newBalance.toString());
    setIsEditCashDialogOpen(false);
    
    toast({
      title: "تم تحديث الرصيد النقدي",
      description: `تم تحديث الرصيد النقدي إلى ${newBalance} جنيه`,
    });
  };

  const handleAddToWalletSuccess = async (addedAmount: number) => {
    console.log('💰 بدء تحديث رصيد المحفظة');
    console.log('📊 معرف المحفظة المحررة:', editingWalletId);
    console.log('💵 المبلغ المضاف/المخصوم:', addedAmount);
    
    if (editingWalletId) {
      const currentBalance = walletBalances[editingWalletId] || 0;
      console.log('💰 الرصيد الحالي:', currentBalance);
      
      const newBalance = currentBalance + addedAmount;
      console.log('💰 الرصيد الجديد:', newBalance);
      
      const updatedBalances = {
        ...walletBalances,
        [editingWalletId]: newBalance
      };
      
      console.log('📊 الأرصدة المحدثة:', updatedBalances);
      
      // تحديث الحالة المحلية أولاً
      setWalletBalances(updatedBalances);
      
      // حفظ فوري ومتعدد الطبقات للحماية من فقدان البيانات
      const timestamp = new Date().toISOString();
      const updateData = {
        walletBalances: updatedBalances,
        lastUpdated: timestamp
      };
      
      // الطبقة الأولى: حفظ في localStorage مع معرف المستخدم
      const localDataKey = `userData_${user?.uid}`;
      localStorage.setItem(localDataKey, JSON.stringify(updateData));
      
      // الطبقة الثانية: حفظ نسخة احتياطية إضافية
      localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
      
      // الطبقة الثالثة: حفظ نسخة احتياطية بالتوقيت
      localStorage.setItem(`walletBalances_backup_${timestamp}`, JSON.stringify(updatedBalances));
      
      try {
        
        // حفظ البيانات في Firebase
        if (user?.uid) {
          console.log('🔄 حفظ البيانات في Firebase...');
          try {
            await userDataService.updateUserData(user.uid, updateData);
            console.log('✅ تم حفظ الأرصدة في Firebase بنجاح');
            
            // لا نحذف النسخة المحلية فوراً، بل نتركها لمدة دقيقة للحماية
            setTimeout(() => {
              localStorage.removeItem(localDataKey);
              console.log('🧹 تم حذف النسخة المحلية المؤقتة بعد دقيقة واحدة');
            }, 60000); // حذف بعد دقيقة واحدة
            
          } catch (error) {
            console.error('❌ فشل في حفظ البيانات في Firebase:', error);
            // الاحتفاظ بالنسخة المحلية في حالة فشل Firebase
            setHasLocalDataToSync(true);
          }
        } else {
          // إذا لم يكن المستخدم مسجل دخول، احفظ في localStorage كنسخة احتياطية
          console.log('⚠️ المستخدم غير مسجل دخول، حفظ في localStorage');
          localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
        }
        
        const walletName = wallets.find(w => w.id === editingWalletId)?.name || 'المحفظة';
        const operationType = addedAmount > 0 ? 'إضافة' : 'خصم';
        const operationAmount = Math.abs(addedAmount);
        
        toast({
          title: `تم ${operationType} مبلغ ${operationType === 'إضافة' ? 'إلى' : 'من'} رصيد المحفظة`,
          description: `تم ${operationType} ${operationAmount} جنيه ${operationType === 'إضافة' ? 'إلى' : 'من'} رصيد ${walletName}. الرصيد الجديد: ${newBalance.toLocaleString()} جنيه`,
        });
      } catch (error) {
        console.error('❌ فشل في حفظ البيانات في Firebase:', error);
        
        // في حالة فشل حفظ Firebase، احفظ في localStorage كنسخة احتياطية
        localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
        
        // حفظ البيانات للمزامنة لاحقاً
        if (user?.uid) {
          const localDataKey = `userData_${user.uid}`;
          const localData = {
            walletBalances: updatedBalances,
            lastUpdated: new Date().toISOString()
          };
          localStorage.setItem(localDataKey, JSON.stringify(localData));
          setHasLocalDataToSync(true);
        }
        
        toast({
          title: "تم حفظ البيانات محلياً",
          description: "تم حفظ التغييرات محلياً وسيتم مزامنتها مع الخادم لاحقاً",
          variant: "default",
        });
      }
    } else {
      console.log('❌ لا يوجد معرف محفظة للتحرير');
    }
    
    // تنظيف النسخ الاحتياطية القديمة (الاحتفاظ بآخر 5 نسخ فقط)
    setTimeout(() => {
      const allKeys = Object.keys(localStorage);
      const backupKeys = allKeys.filter(key => key.startsWith('walletBalances_backup_')).sort();
      
      if (backupKeys.length > 5) {
        const keysToDelete = backupKeys.slice(0, backupKeys.length - 5);
        keysToDelete.forEach(key => {
          localStorage.removeItem(key);
          console.log('🗑️ حذف النسخة الاحتياطية القديمة:', key);
        });
      }
    }, 5000); // تنظيف بعد 5 ثوان
    
    setIsAddToWalletDialogOpen(false);
    setEditingWalletId('');
  };

  console.log('🔥 UserDashboardPage - Render conditions:', { 
    isCheckingActivation, 
    isUserActive,
    showActivationModal 
  });

  // إذا كان المستخدم غير مفعل، عرض النافذة المنبثقة فقط
  if (!isCheckingActivation && !isUserActive) {
    console.log('🔥 UserDashboardPage - Showing activation modal');
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <UserActivationModal 
          isOpen={true}
          onClose={() => {}}
        />
      </div>
    );
  }

  // إذا كان لا يزال يتم فحص حالة التفعيل، عرض شاشة تحميل
  if (isCheckingActivation) {
    console.log('🔥 UserDashboardPage - Showing loading screen');
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري التحقق من حالة الحساب...</p>
        </div>
      </div>
    );
  }

  console.log('🔥 UserDashboardPage - Rendering main dashboard');

  return (
    <div className="min-h-screen bg-gray-50 p-4 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/10 rounded-full  "></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-400/10 rounded-full  " style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-400/5 rounded-full  " style={{animationDelay: '4s'}}></div>
      </div>
      
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 relative z-10">
        {/* Statistics and Transactions */}
        <div className="lg:col-span-2 space-y-1">






          {/* Detailed Reports Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 fade-in-up">
            {/* معاملات الشهر */}
            <Card className="bg-purple-50 border-2 border-purple-200/50 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 group relative overflow-hidden   transform">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-300/20 to-transparent rounded-full -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform duration-200"></div>
              <CardHeader className="pb-1 px-2 pt-2 relative z-10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-extrabold text-purple-800 flex items-center gap-1">
                    <div className="relative">
                      <div className="w-3 h-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full  shadow-lg"></div>
                      <div className="absolute inset-0 w-3 h-3 bg-purple-400 rounded-full  opacity-75"></div>
                    </div>
                    تقارير الشهر
                  </CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setResetType('monthly');
                        setIsResetDialogOpen(true);
                      }}
                      className="h-6 w-6 p-0 bg-gradient-to-r from-purple-100 to-purple-200 text-purple-700 hover:from-purple-200 hover:to-purple-300 hover:text-purple-800 rounded-xl transition-all duration-300  hover:rotate-12 shadow-md hover:shadow-lg"
                      title="تصفير معاملات الشهر"
                    >
                      <Trash2 className="h-2 w-2" />
                    </Button>
                    <div className="p-2 bg-gradient-to-r from-purple-100 to-purple-200 rounded-xl">
                      <ArrowUpDown className="h-2 w-2 text-purple-600" />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-0.5 pt-0 px-1 pb-1 relative z-10">
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-purple-50/60 rounded-md  hover:from-white/80 hover:to-purple-50/80 transition-all duration-300 border border-purple-100/50">
                  <span className="text-[10px] font-semibold text-purple-700">عدد المعاملات:</span>
                  <span className="font-extrabold text-[10px] text-purple-900 bg-gradient-to-r from-purple-100 to-purple-200 px-1 py-0.5 rounded-md shadow-sm">{calculateMonthlyStats(selectedWallet).totalTransactions}</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-purple-50/60 rounded-md  hover:from-white/80 hover:to-purple-50/80 transition-all duration-300 border border-purple-100/50">
                  <span className="text-[10px] font-semibold text-purple-700">إجمالي المبالغ:</span>
                  <span className="font-extrabold text-[10px] text-purple-900 bg-gradient-to-r from-purple-100 to-purple-200 px-1 py-0.5 rounded-md shadow-sm">{calculateMonthlyStats(selectedWallet).totalAmount.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-purple-50/60 rounded-md  hover:from-white/80 hover:to-purple-50/80 transition-all duration-300 border border-purple-100/50">
                  <span className="text-[10px] font-semibold text-purple-700">المسحوب:</span>
                  <span className="font-extrabold text-[10px] text-purple-900 bg-gradient-to-r from-purple-100 to-purple-200 px-1 py-0.5 rounded-md shadow-sm">{calculateMonthlyStats(selectedWallet).totalWithdrawn.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-purple-50/60 rounded-md  hover:from-white/80 hover:to-purple-50/80 transition-all duration-300 border border-purple-100/50">
                  <span className="text-[10px] font-semibold text-purple-700">المرسل:</span>
                  <span className="font-extrabold text-[10px] text-purple-900 bg-gradient-to-r from-purple-100 to-purple-200 px-1 py-0.5 rounded-md shadow-sm">{calculateMonthlyStats(selectedWallet).totalSent.toFixed(2)} ج.م</span>
                </div>
              </CardContent>
            </Card>

            {/* معاملات اليوم */}
            <Card className="bg-blue-50 border-2 border-blue-200/50 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 group relative overflow-hidden   transform">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-300/20 to-transparent rounded-full -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform duration-200"></div>
              <CardHeader className="pb-1 px-2 pt-2 relative z-10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-extrabold text-blue-800 flex items-center gap-1">
                    <div className="relative">
                      <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full  shadow-lg"></div>
                      <div className="absolute inset-0 w-3 h-3 bg-blue-400 rounded-full  opacity-75"></div>
                    </div>
                    تقارير اليوم
                  </CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setResetType('daily');
                        setIsResetDialogOpen(true);
                      }}
                      className="h-6 w-6 p-0 bg-gradient-to-r from-blue-100 to-blue-200 text-blue-700 hover:from-blue-200 hover:to-blue-300 hover:text-blue-800 rounded-xl transition-all duration-300  hover:rotate-12 shadow-md hover:shadow-lg"
                      title="تصفير معاملات اليوم"
                    >
                      <Trash2 className="h-2 w-2" />
                    </Button>
                    <div className="p-2 bg-gradient-to-r from-blue-100 to-blue-200 rounded-xl">
                      <ArrowUpDown className="h-2 w-2 text-blue-600" />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-0.5 pt-0 px-1 pb-1 relative z-10">
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-blue-50/60 rounded-md  hover:from-white/80 hover:to-blue-50/80 transition-all duration-300 border border-blue-100/50">
                  <span className="text-[10px] font-semibold text-blue-700">عدد المعاملات:</span>
                  <span className="font-extrabold text-[10px] text-blue-900 bg-gradient-to-r from-blue-100 to-blue-200 px-1 py-0.5 rounded-md shadow-sm">{calculateDailyStats(selectedWallet).totalTransactions}</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-blue-50/60 rounded-md  hover:from-white/80 hover:to-blue-50/80 transition-all duration-300 border border-blue-100/50">
                  <span className="text-[10px] font-semibold text-blue-700">إجمالي المبالغ:</span>
                  <span className="font-extrabold text-[10px] text-blue-900 bg-gradient-to-r from-blue-100 to-blue-200 px-1 py-0.5 rounded-md shadow-sm">{calculateDailyStats(selectedWallet).totalAmount.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-blue-50/60 rounded-md  hover:from-white/80 hover:to-blue-50/80 transition-all duration-300 border border-blue-100/50">
                  <span className="text-[10px] font-semibold text-blue-700">المسحوب:</span>
                  <span className="font-extrabold text-[10px] text-blue-900 bg-gradient-to-r from-blue-100 to-blue-200 px-1 py-0.5 rounded-md shadow-sm">{calculateDailyStats(selectedWallet).totalWithdrawn.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between items-center p-0.5 bg-gradient-to-r from-white/60 to-blue-50/60 rounded-md  hover:from-white/80 hover:to-blue-50/80 transition-all duration-300 border border-blue-100/50">
                  <span className="text-[10px] font-semibold text-blue-700">المرسل:</span>
                  <span className="font-extrabold text-[10px] text-blue-900 bg-gradient-to-r from-blue-100 to-blue-200 px-1 py-0.5 rounded-md shadow-sm">{calculateDailyStats(selectedWallet).totalSent.toFixed(2)} ج.م</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Balance Bar */}
          <Card className="bg-white border-2 border-gray-200/50 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 group relative overflow-hidden   transform fade-in-up mb-6">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-blue-500/5 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
            <div className="absolute top-0 left-0 w-40 h-40 bg-gradient-to-br from-emerald-300/10 to-transparent rounded-full -translate-y-20 -translate-x-20 group-hover:scale-150 transition-transform duration-200"></div>
            <div className="absolute bottom-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-300/10 to-transparent rounded-full translate-y-20 translate-x-20 group-hover:scale-150 transition-transform duration-200"></div>
            <CardContent className="p-3 relative z-10">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 border-2 border-emerald-200/50 p-1 rounded-xl shadow-lg hover:shadow-md transition-all duration-200 group/cash relative overflow-hidden ">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover/cash:opacity-100 transition-opacity duration-300"></div>
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-0.5">
                      <div className="p-0.5 bg-gradient-to-r from-emerald-100 to-emerald-200 rounded-lg shadow-sm">
                        <DollarSign className="h-1.5 w-1.5 text-emerald-600" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-emerald-800">القيمة في الدرج</span>
                        <span className="text-[10px] font-extrabold text-emerald-700 bg-gradient-to-r from-emerald-100 to-emerald-200 px-1 py-0.5 rounded-lg shadow-sm">
                          {cashBalance.toLocaleString('en-US')} جنيه
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 bg-gradient-to-r from-green-100 to-green-200 text-green-700 hover:from-green-200 hover:to-green-300 hover:text-green-800 rounded-xl transition-all duration-300 hover:scale-110 shadow-md hover:shadow-lg"
                        onClick={() => setIsAddCashDialogOpen(true)}
                      >
                        <Plus className="h-2 w-2" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 bg-gradient-to-r from-red-100 to-red-200 text-red-700 hover:from-red-200 hover:to-red-300 hover:text-red-800 rounded-xl transition-all duration-300  hover:rotate-12 shadow-md hover:shadow-lg"
                        onClick={() => setIsResetCashDialogOpen(true)}
                      >
                        <Trash2 className="h-2 w-2" />
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="bg-blue-50 border-2 border-blue-200/50 p-1 rounded-xl shadow-lg hover:shadow-md transition-all duration-200 group/wallet relative overflow-hidden ">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover/wallet:opacity-100 transition-opacity duration-300"></div>
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-0.5">
                      <div className="p-0.5 bg-gradient-to-r from-blue-100 to-blue-200 rounded-lg shadow-sm">
                        <Wallet className="h-1.5 w-1.5 text-blue-600" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-blue-800">إجمالي المحفظة</span>
                        <span className="text-[10px] font-extrabold text-blue-700 bg-gradient-to-r from-blue-100 to-blue-200 px-1 py-0.5 rounded-lg shadow-sm">
                          {Object.values(walletBalances).reduce((sum, balance) => sum + balance, 0).toLocaleString('en-US')} جنيه
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 bg-gradient-to-r from-green-100 to-green-200 text-green-700 hover:from-green-200 hover:to-green-300 hover:text-green-800 rounded-xl transition-all duration-300 hover:scale-110 shadow-md hover:shadow-lg"
                        onClick={() => setIsAddWalletTotalDialogOpen(true)}
                        title="إضافة أموال لإجمالي المحفظة"
                      >
                        <Plus className="h-2 w-2" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 bg-gradient-to-r from-red-100 to-red-200 text-red-700 hover:from-red-200 hover:to-red-300 hover:text-red-800 rounded-xl transition-all duration-300  hover:rotate-12 shadow-md hover:shadow-lg"
                        onClick={() => {
                          setIsResetWalletTotalDialogOpen(true);
                          setResetWalletTotalPinInput('');
                        }}
                        title="تصفير إجمالي المحفظة"
                      >
                        <Trash2 className="h-2 w-2" />
                      </Button>

                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transactions List */}
          <Card className="card-modern fade-in-up">
            <CardHeader className="pb-2 px-3 pt-3">
              <CardTitle className="text-sm font-bold">المعاملات الأخيرة</CardTitle>
              
              {/* شريط البحث والتصفية */}
               <div className="flex items-center gap-1 mt-2 relative">
                 {/* طبقة خلفية متحركة */}
                 <div className="absolute inset-0 bg-gradient-to-r from-blue-50/30 via-purple-50/30 to-pink-50/30 rounded-lg blur-sm opacity-0 group-hover:opacity-100 transition-all duration-200"></div>
                 
                 {/* حقل البحث برقم الهاتف */}
                 <div className="flex items-center gap-1 flex-1 bg-gradient-to-r from-gray-50 to-blue-50/50 rounded px-2 py-1 border border-gray-200/60 hover:border-blue-300/60 transition-all duration-300 hover:shadow-md hover:shadow-blue-100/50 group relative overflow-hidden">
                   <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-all duration-200"></div>
                   <Search className="h-1 w-1 text-gray-400 group-hover:text-blue-600 transition-all duration-300 relative z-10" />
                   <Input
                     placeholder="بحث..."
                     value={searchPhone}
                     onChange={(e) => setSearchPhone(e.target.value)}
                     className="h-5 text-[10px] border-0 bg-transparent focus:ring-0 focus:outline-none text-gray-700 placeholder:text-gray-400 relative z-10"
                   />
                   <div className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 w-0 group-hover:w-full transition-all duration-200"></div>
                 </div>
                 
                 {/* أيقونة الآلة الحاسبة */}
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-6 w-6 p-0 rounded-full bg-gradient-to-br from-gray-50 to-blue-50/50 text-gray-400 hover:from-blue-100 hover:to-purple-100 hover:text-blue-600 border border-gray-200/60 hover:border-blue-300/60 transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-blue-100/50 group relative overflow-hidden"
                   onClick={() => setIsCalculatorOpen(true)}
                   title="آلة حاسبة"
                 >
                   <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                   <Calculator className="h-1 w-1 relative z-10 group-hover:rotate-12 transition-transform duration-300" />
                 </Button>
                 
                 {/* أيقونة كرسة بيانات المبيعات */}
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-6 w-6 p-0 rounded-full bg-gradient-to-br from-gray-50 to-green-50/50 text-gray-400 hover:from-green-100 hover:to-emerald-100 hover:text-green-600 border border-gray-200/60 hover:border-green-300/60 transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-green-100/50 group relative overflow-hidden"
                   onClick={() => setIsSalesDataOpen(true)}
                   title="بيانات المبيعات اليومية"
                 >
                   <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                   <BarChart className="h-1 w-1 relative z-10 group-hover:scale-110 transition-transform duration-300" />
                 </Button>
                 
                 {/* أيقونة منتقي التاريخ والوقت */}
                 <Button
                   variant="ghost"
                   size="sm"
                   className={`h-6 w-6 p-0 rounded-full border transition-all duration-300 hover:scale-105 hover:shadow-md group relative overflow-hidden ${
                     selectedDate || selectedTime 
                       ? 'bg-gradient-to-br from-blue-100 to-purple-100 text-blue-600 border-blue-300/60 shadow-sm shadow-blue-100/50' 
                       : 'bg-gradient-to-br from-gray-50 to-blue-50/50 text-gray-400 hover:from-blue-100 hover:to-purple-100 hover:text-blue-600 border-gray-200/60 hover:border-blue-300/60 hover:shadow-blue-100/50'
                   }`}
                   onClick={() => setIsDatePickerOpen(true)}
                   title="اختيار التاريخ والوقت"
                 >
                   <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                   <Calendar className="h-1 w-1 relative z-10 group-hover:rotate-12 transition-transform duration-300" />
                   {(selectedDate || selectedTime) && (
                     <div className="absolute -top-0.5 -right-0.5 h-1 w-1 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full "></div>
                   )}
                 </Button>
                 
                 {/* أيقونة الواتساب */}
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-6 w-6 p-0 rounded-full bg-gradient-to-br from-green-50 to-emerald-50/50 text-green-500 hover:from-green-100 hover:to-emerald-100 hover:text-green-600 border border-green-200/60 hover:border-green-300/60 transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-green-100/50 group relative overflow-hidden"
                   onClick={() => {
                     const phoneNumber = "01000392539";
                     const message = `مرحباً، أحتاج للتواصل معكم بخصوص رقم الهاتف: ${phoneNumber}`;
                     const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
                     window.open(whatsappUrl, '_blank');
                   }}
                   title="تواصل عبر الواتساب"
                 >
                   <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                   <MessageCircle className="h-1 w-1 relative z-10 group-hover:scale-110 transition-transform duration-300" />
                 </Button>
                 
                 {/* زر مسح التصفية */}
                 {(searchPhone || selectedDate || selectedTime) && (
                   <Button
                     variant="ghost"
                     size="sm"
                     className="h-6 px-2 text-[10px] text-gray-500 hover:text-red-500 bg-gradient-to-br from-gray-50 to-red-50/50 hover:from-red-100 hover:to-pink-100 border border-gray-200/60 hover:border-red-300/60 rounded-full transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-red-100/50 group relative overflow-hidden"
                     onClick={() => {
                       setSearchPhone('');
                       setSelectedDate('');
                       setSelectedTime('');
                     }}
                   >
                     <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
                     <span className="relative z-10 group-hover:rotate-90 transition-transform duration-300">×</span>
                   </Button>
                 )}
               </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-5 h-10 text-sm bg-gradient-to-r from-gray-50 via-blue-50/30 to-purple-50/30 border border-gray-200/60 rounded-md p-1 shadow-sm relative overflow-hidden">
                  {/* طبقة خلفية متحركة */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-0 hover:opacity-100 transition-all duration-200"></div>
                  
                  <TabsTrigger 
                    value="all" 
                    className="text-sm relative z-10 rounded transition-all duration-300  data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-200/50 hover:bg-blue-50/80 hover:text-blue-700 group"
                  >
                    <span className="relative z-10">الكل</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded"></div>
                  </TabsTrigger>
                  
                  <TabsTrigger 
                    value="send" 
                    className="text-sm relative z-10 rounded transition-all duration-300  data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-green-200/50 hover:bg-green-50/80 hover:text-green-700 group"
                  >
                    <span className="relative z-10">مرسل</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded"></div>
                  </TabsTrigger>
                  
                  <TabsTrigger 
                    value="receive" 
                    className="text-sm relative z-10 rounded transition-all duration-300  data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-purple-200/50 hover:bg-purple-50/80 hover:text-purple-700 group"
                  >
                    <span className="relative z-10">مستقبل</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-violet-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded"></div>
                  </TabsTrigger>
                  
                  <TabsTrigger 
                    value="withdraw" 
                    className="text-sm relative z-10 rounded transition-all duration-300  data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-amber-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-orange-200/50 hover:bg-orange-50/80 hover:text-orange-700 group"
                  >
                    <span className="relative z-10">سحب</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-amber-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded"></div>
                  </TabsTrigger>
                  
                  <TabsTrigger 
                    value="deleted" 
                    className="text-sm relative z-10 rounded transition-all duration-300  data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-500 data-[state=active]:to-rose-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-red-200/50 hover:bg-red-50/80 hover:text-red-700 group"
                  >
                    <span className="relative z-10">محذوف</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-rose-500/10 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded"></div>
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="all" className="mt-2">
                  {filteredTransactions.length === 0 ? (
                    <div className="text-center py-4 text-gray-500 fade-in-up tab-stagger-item text-[10px]">
                      لا توجد معاملات محفوظة بعد
                    </div>
                  ) : (
                    <div className="space-y-1 fade-in-up tab-content-smooth">
                      {filteredTransactions.map((transaction, index) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-3 bg-white rounded-lg border hover:shadow-md cursor-pointer transition-all duration-200"
                          onClick={() => handleTransactionClick(transaction)}
                        >
                          <div className="flex items-center gap-1">
                            {getStatusIcon(transaction.status)}
                            <div>
                              <p className="font-medium text-sm">
                                {transaction.type === 'withdraw' 
                                  ? `سحب من المحفظة - ${transaction.senderPhone}`
                                  : `${transaction.senderPhone} → ${transaction.receiverPhone}`
                                }
                              </p>
                              <p className="text-sm text-gray-500">
                                {transaction.createdAt.toLocaleString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">
                              {transaction.type === 'withdraw' ? '-' : ''}{transaction.amount} جنيه
                            </p>
                            {transaction.withdrawnAmount && (
                              <p className="text-sm text-red-600">
                                مسحوب: {transaction.withdrawnAmount} جنيه
                              </p>
                            )}
                            {transaction.sentAmount && (
                              <p className="text-sm text-green-600">
                                مرسل: {transaction.sentAmount} جنيه
                              </p>
                            )}
                            <Badge 
                              variant={transaction.status === 'completed' ? 'default' : 'secondary'} 
                              className={`text-sm ${transaction.type === 'withdraw' ? 'bg-green-100 text-green-800' : ''}`}
                            >
                              {transaction.type === 'withdraw' ? 'سحب' : getStatusText(transaction.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="send" className="mt-2">
                  {transactions.filter(t => t.type === 'send').length === 0 ? (
                    <div className="text-center py-4 text-gray-500 fade-in-up tab-stagger-item text-[10px]">
                      لا توجد معاملات إرسال محفوظة بعد
                    </div>
                  ) : (
                    <div className="space-y-1 fade-in-up tab-content-smooth">
                      {transactions.filter(t => t.type === 'send').map((transaction, index) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-3 bg-white rounded-lg border hover:shadow-md cursor-pointer transition-all duration-200"
                          onClick={() => handleTransactionClick(transaction)}
                        >
                          <div className="flex items-center gap-1">
                            {getStatusIcon(transaction.status)}
                            <div>
                              <p className="font-medium text-sm">
                                {transaction.senderPhone} → {transaction.receiverPhone}
                              </p>
                              <p className="text-sm text-gray-500">
                                {transaction.createdAt.toLocaleString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">{transaction.amount} جنيه</p>
                            {transaction.sentAmount && (
                              <p className="text-sm text-green-600">
                                مرسل: {transaction.sentAmount} جنيه
                              </p>
                            )}
                            <Badge variant={transaction.status === 'completed' ? 'default' : 'secondary'} className="text-sm">
                              {getStatusText(transaction.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="receive" className="mt-2">
                  {transactions.filter(t => t.type === 'receive').length === 0 ? (
                    <div className="text-center py-4 text-gray-500 fade-in-up tab-stagger-item text-[10px]">
                      لا توجد معاملات استقبال محفوظة بعد
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {transactions.filter(t => t.type === 'receive').map((transaction, index) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
                          onClick={() => handleTransactionClick(transaction)}
                        >
                          <div className="flex items-center gap-1">
                            {getStatusIcon(transaction.status)}
                            <div>
                              <p className="font-medium text-sm">
                                {transaction.senderPhone} → {transaction.receiverPhone}
                              </p>
                              <p className="text-sm text-gray-500">
                                {transaction.createdAt.toLocaleString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">+{transaction.amount} جنيه</p>
                            <Badge variant={transaction.status === 'completed' ? 'default' : 'secondary'} className="text-[10px]">
                              {getStatusText(transaction.status)}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="withdraw" className="mt-2">
                  {transactions.filter(t => t.type === 'withdraw').length === 0 ? (
                    <div className="text-center py-4 text-gray-500 fade-in-up tab-stagger-item text-[10px]">
                      لا توجد معاملات سحب محفوظة بعد
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {transactions.filter(t => t.type === 'withdraw').map((transaction, index) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
                          onClick={() => handleTransactionClick(transaction)}
                        >
                          <div className="flex items-center gap-1">
                            {getStatusIcon(transaction.status)}
                            <div>
                              <p className="font-medium text-sm">
                                سحب من المحفظة - {transaction.senderPhone}
                              </p>
                              <p className="text-sm text-gray-500">
                                {transaction.createdAt.toLocaleString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-sm">-{transaction.amount} جنيه</p>
                            {transaction.withdrawnAmount && (
                              <p className="text-sm text-red-600">
                                مسحوب: {transaction.withdrawnAmount} جنيه
                              </p>
                            )}
                            <Badge variant="secondary" className="text-[10px] bg-green-100 text-green-800">
                              سحب
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="deleted" className="mt-2">
                  {deletedTransactions.length === 0 ? (
                    <div className="text-center py-4 text-gray-500 fade-in-up tab-stagger-item text-[10px]">
                      لا توجد معاملات محذوفة
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {deletedTransactions.map((transaction, index) => (
                        <div 
                          key={transaction.id} 
                          className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200"
                        >
                          <div className="flex items-center gap-1">
                            {getStatusIcon(transaction.status)}
                            <div>
                              <p className="font-medium text-sm text-red-700">
                                {transaction.type === 'withdraw' 
                                  ? `سحب من المحفظة - ${transaction.senderPhone}`
                                  : `${transaction.senderPhone} → ${transaction.receiverPhone}`
                                }
                              </p>
                              <p className="text-sm text-red-500">
                                {transaction.createdAt.toLocaleString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right mr-2">
                              <p className="font-bold text-sm text-red-700">
                                {transaction.type === 'withdraw' ? '-' : ''}{transaction.amount} جنيه
                              </p>
                              <Badge variant="secondary" className="text-[10px] bg-red-100 text-red-800">
                                محذوف
                              </Badge>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-green-600 hover:bg-green-100 h-8 px-3"
                              onClick={() => restoreTransaction(transaction.id)}
                            >
                              استرجاع
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-100 h-8 px-3"
                              onClick={() => permanentlyDeleteTransaction(transaction.id)}
                            >
                              <Trash2 className="h-1 w-1" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Transaction Form */}
        <div className="space-y-1 fade-in-right">
          <Card className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/50 border border-blue-200/40 rounded-lg shadow-lg hover:shadow-lg transition-all duration-200 group relative overflow-hidden ">
            {/* Animated background elements */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-indigo-500/3 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-400/10 to-transparent rounded-full  "></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-indigo-400/10 to-transparent rounded-full  " style={{animationDelay: '1s'}}></div>
            
            <CardHeader className="pb-3 px-6 pt-4 relative z-10">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-gray-800">
                  <div className="relative">
                    <CheckCircle className="h-1 w-1 text-emerald-500 " />
                    <div className="absolute inset-0 h-1 w-1 bg-emerald-400 rounded-full opacity-20 "></div>
                  </div>
                  <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    إجراء معاملة جديدة
                  </span>
                </CardTitle>

                <div className="flex items-center gap-3">
                  {isOnFreeTrial && (
                    <div className="flex items-center gap-1 bg-gradient-to-r from-emerald-50 to-green-50 hover:from-emerald-100 hover:to-green-100 border border-emerald-200 text-emerald-800 text-sm transition-all duration-300 hover:scale-105 h-9 px-3 rounded-xl shadow-sm">
                      <span className="text-sm font-semibold whitespace-nowrap">تجربة: {freeTrialDaysRemaining} أيام</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 bg-gradient-to-r from-gray-50 to-slate-50 hover:from-gray-100 hover:to-slate-100 border border-gray-200 transition-all duration-300 hover:scale-105 h-9 px-3 rounded-xl shadow-sm">
                    <ProfileIcon />
                    <div className="h-4 w-px bg-gray-300"></div>
                    <PinManagementDropdown userId={user?.uid} />
                  </div>
                </div>
                {hasLocalDataToSync && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1 bg-gradient-to-r from-cyan-50 to-blue-50 hover:from-cyan-100 hover:to-blue-100 border-cyan-200 text-cyan-800 text-xs transition-all duration-300 hover:scale-105 hover:shadow-lg h-9 px-3 rounded-xl "
                    onClick={syncLocalDataWithFirebase}
                    title="مزامنة البيانات المحفوظة محلياً مع الخادم"
                  >
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span className="text-xs font-semibold whitespace-nowrap">مزامنة</span>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1 bg-gradient-to-r from-red-50 to-rose-50 hover:from-red-100 hover:to-rose-100 border-red-200 text-red-800 text-xs transition-all duration-300 hover:scale-105 hover:shadow-lg h-9 px-3 rounded-xl "
                  onClick={async () => {
                    try {
                      await signOut();
                      toast({
                        title: "تم تسجيل الخروج بنجاح",
                        description: "شكراً لاستخدامك النظام",
                      });
                    } catch (error) {
                      toast({
                        title: "خطأ في تسجيل الخروج",
                        description: "حدث خطأ أثناء تسجيل الخروج",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <LogOut className="h-3 w-3" />
                  <span className="text-xs font-semibold whitespace-nowrap">خروج</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 px-6 pb-6 relative z-10">
              {/* Transaction Type Selection */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-gradient-to-r from-gray-50 to-slate-50 rounded-2xl border border-gray-200/50 fade-in-up ">
                <Button
                  variant={transactionType === 'transfer' ? 'default' : 'ghost'}
                  onClick={() => handleTransactionTypeChange('transfer')}
                  className={`text-sm font-medium transition-all duration-300 hover:scale-105 h-10 rounded-xl ${
                    transactionType === 'transfer'
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg hover:shadow-md hover:from-blue-600 hover:to-indigo-700'
                      : 'text-gray-600 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 hover:text-blue-700 hover:border-blue-200'
                  }`}
                >
                  <ArrowUpDown className="h-1 w-1 mr-1" />
                  تحويل
                </Button>
                <Button
                  variant={transactionType === 'withdraw' ? 'default' : 'ghost'}
                  onClick={() => handleTransactionTypeChange('withdraw')}
                  className={`text-sm font-medium transition-all duration-300 hover:scale-105 h-10 rounded-xl ${
                    transactionType === 'withdraw'
                      ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg hover:shadow-md hover:from-emerald-600 hover:to-green-700'
                      : 'text-gray-600 hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50 hover:text-emerald-700 hover:border-emerald-200'
                  }`}
                >
                  <ArrowDownLeft className="h-1 w-1 mr-1" />
                  سحب
                </Button>
              </div>

              {/* Wallet Selection */}
              {wallets.length > 0 && (
                <div className="fade-in-up">
                  <label className="text-sm font-semibold text-gray-700 mb-2 block flex items-center gap-2">
                    <Wallet className="h-1 w-1 text-blue-600" />
                    اختيار المحفظة
                  </label>
                  <Select value={selectedWallet} onValueChange={handleWalletChange}>
                    <SelectTrigger className="w-full h-12 text-sm bg-gradient-to-r from-white to-gray-50 border-2 border-gray-200 hover:border-blue-400 focus:border-blue-500 rounded-xl transition-all duration-300 hover:shadow-md focus:shadow-lg ">
                      <SelectValue placeholder="اختر محفظة للمعاملة" className="text-gray-600" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-2 border-gray-200 shadow-md ">
                      {wallets.map((wallet) => (
                        <SelectItem key={wallet.id} value={wallet.id} className="rounded-lg hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200">
                          <div className="flex items-center gap-1 py-1">
                            <div className="p-1 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-lg">
                              <Wallet className="h-1 w-1 text-blue-600" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-gray-800">{wallet.name}</span>
                              <span className="text-[10px] text-gray-500">({wallet.phone})</span>
                            </div>
                            {wallet.isDefault && (
                              <Badge variant="secondary" className="text-[10px] bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-700 border-emerald-200">افتراضي</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                      
                      {/* Add Wallet Button */}
                      <div className="border-t border-gray-200 mt-1 pt-1">
                        <div 
                          className="flex items-center gap-2 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 cursor-pointer rounded-lg transition-all duration-200"
                          onClick={() => setIsWalletManagementOpen(true)}
                        >
                          <div className="p-1 bg-blue-100 rounded-lg">
                            <Plus className="h-3 w-3 text-blue-600" />
                          </div>
                          <span className="font-medium">إضافة محفظة جديدة</span>
                        </div>
                      </div>

                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Combined Progress Bar for Monthly Limits - Per Wallet */}
              {selectedWallet && wallets.length > 0 && (() => {
                const selectedWalletObj = wallets.find(w => w.id === selectedWallet);
                const walletUsage = calculateWalletMonthlyUsage(selectedWallet);
                
                if (!selectedWalletObj) return null;
                
                return (
                  <div className="fade-in-up mb-2">
                    <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-1 rounded-md border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300">
                      {/* Wallet Name Header */}
                      <div className="text-[10px] text-gray-600 font-medium mb-1 text-center">
                        حدود المحفظة: {selectedWalletObj.name}
                      </div>
                      
                      {/* Combined Progress Bar */}
                      <div className="w-full bg-gray-200 rounded-full h-1 overflow-hidden flex">
                        {/* Withdrawal Half */}
                        <div className="w-1/2 bg-red-200 relative">
                          <div 
                            className="bg-gradient-to-r from-red-400 to-red-600 h-1 transition-all duration-200 ease-out shadow-sm"
                            style={{ width: `${Math.min((walletUsage.totalWithdrawn / selectedWalletObj.monthlyWithdrawalLimit) * 100, 100)}%` }}
                          ></div>
                        </div>
                        {/* Transfer Half */}
                        <div className="w-1/2 bg-blue-200 relative">
                          <div 
                            className="bg-gradient-to-r from-blue-400 to-blue-600 h-1 transition-all duration-200 ease-out shadow-sm"
                            style={{ width: `${Math.min((walletUsage.totalTransferred / selectedWalletObj.monthlyTransferLimit) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                      
                      {/* Footer with remaining amounts */}
                      <div className="flex justify-between items-center mt-0.5">
                        <div className="text-[10px] text-red-600 font-medium">
                          متبقي سحب: {Math.max(selectedWalletObj.monthlyWithdrawalLimit - walletUsage.totalWithdrawn, 0).toLocaleString('en-US')} جنيه
                        </div>
                        <div className="text-[10px] text-blue-600 font-medium">
                          متبقي تحويل: {Math.max(selectedWalletObj.monthlyTransferLimit - walletUsage.totalTransferred, 0).toLocaleString('en-US')} جنيه
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="fade-in-up">
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  {transactionType === 'transfer' ? 'رقم المرسل' : 'رقم المستقبل'}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-1 w-1 text-gray-400" />
                  <Input
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="01030302038"
                    className="pl-10 h-10 text-sm transition-all duration-300 hover:border-blue-400 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="fade-in-up">
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  {transactionType === 'transfer' ? 'رقم المستقبل' : 'رقم الراسل'}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-1 w-1 text-gray-400" />
                  <Input
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value)}
                    placeholder="أدخل رقم الراسل"
                    className="pl-10 h-10 text-sm transition-all duration-300 hover:border-blue-400 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="fade-in-up">
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  {transactionType === 'transfer' ? 'المبلغ (جنيه)' : 'مبلغ السحب (جنيه)'}
                </label>
                <div className="relative">
                  {transactionType === 'withdraw' ? (
                  <ArrowDownLeft className="absolute left-3 top-1/2 transform -translate-y-1/2 h-1 w-1 text-green-500" />
                ) : (
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-1 w-1 text-gray-400" />
                )}
                  <Input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={transactionType === 'transfer' ? 'أدخل المبلغ' : 'أدخل مبلغ السحب'}
                    type="number"
                    className="pl-10 h-10 text-sm transition-all duration-300 hover:border-blue-400 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className={`text-center text-sm p-3 rounded fade-in-up ${
                transactionType === 'transfer' 
                  ? 'text-gray-600 bg-gray-50' 
                  : 'text-green-600 bg-green-50 border border-green-200'
              }`}>
                {transactionType === 'transfer' ? (
                  <>
                    محفظة (اختيارية)
                    <br />
                    <span className="text-sm">اضغط على العلامة</span>
                  </>
                ) : (
                  <>
                    💰 سحب من الرصيد المتاح
                    <br />
                    {amount && parseFloat(amount) > 0 && (
                      <div className="mt-1 text-sm space-y-1">
                        <div>المبلغ: {amount} جنيه</div>
                        <div>العمولة: {calculateWithdrawalCommission(parseFloat(amount))} جنيه</div>
                        <div className="font-bold border-t pt-1">الإجمالي: {getWithdrawalTotal()} جنيه</div>
                      </div>
                    )}
                    <span className="text-sm block mt-1">عمولة السحب: 10 جنيه لكل 1000 جنيه</span>
                  </>
                )}
              </div>

              <Button 
                onClick={handleTransaction}
                className={`w-full font-medium h-10 text-sm btn-bounce hover-glow transition-all duration-300 ${
                  transactionType === 'transfer'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {transactionType === 'transfer' ? 'تأكيد التحويل' : 'تأكيد السحب'}
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 fade-in-up card-float">
            <CardContent className="p-3 text-center">
              <div className="text-red-600 font-medium text-[10px] mb-1">
                ⚠️ تحذير من التحويل
              </div>
              <div className="text-[10px] text-red-700">
                لا يمكن إلغاء أي عملية بعد تأكيدها للمحافظة على الأمان
              </div>
            </CardContent>
          </Card>
        </div>


      </div>

      {/* Wallet Management Modal */}
      <WalletManagement 
        isOpen={isWalletManagementOpen} 
        onClose={() => setIsWalletManagementOpen(false)}
        onWalletUpdate={async () => {
          // Reload wallets when they are updated - try Firebase first, then localStorage
          try {
            if (user?.uid) {
              const firebaseWallets = await merchantWalletService.getWallets(user.uid);
              if (firebaseWallets && firebaseWallets.length > 0) {
                const formattedWallets = firebaseWallets.map((wallet: any) => ({
                  ...wallet,
                  monthlyWithdrawalUsage: wallet.monthlyWithdrawalUsage || 0,
                  monthlyTransferUsage: wallet.monthlyTransferUsage || 0,
                  lastResetDate: wallet.lastResetDate || new Date().toISOString().split('T')[0]
                }));
                setWallets(formattedWallets);
                return;
              }
            }
          } catch (error) {
            console.error('Error loading wallets from Firebase:', error);
          }
          
          // Fallback to localStorage
          const savedWallets = localStorage.getItem(getWalletsKey());
          if (savedWallets) {
            const parsedWallets = JSON.parse(savedWallets);
            setWallets(parsedWallets);
          }
        }}
      />

      {/* Transaction Details Modal */}
      <TransactionDetailsModal
        isOpen={isTransactionDetailsOpen}
        onClose={() => setIsTransactionDetailsOpen(false)}
        transaction={selectedTransaction}
        onDelete={handleDeleteTransaction}
      />

      {/* Secret Pin Dialog for Reset */}
      <SecretPinDialog
        open={isResetDialogOpen}
        onOpenChange={setIsResetDialogOpen}
        onSuccess={handleResetSuccess}
        title={getResetDialogTitle()}
        description={getResetDialogDescription()}
        userId={user?.uid}
      />

      {/* Edit Cash Balance Dialog */}
      <EditBalanceDialog
        open={isEditCashDialogOpen}
        onOpenChange={setIsEditCashDialogOpen}
        onSuccess={handleEditCashSuccess}
        title="تعديل الرصيد النقدي في الدرج"
        description="أدخل الرقم السري والمبلغ الجديد لتعديل الرصيد النقدي في الدرج"
        currentBalance={cashBalance}
        balanceLabel="الرصيد النقدي"
        userId={user?.uid}
      />

      {/* Edit Wallet Balance Dialog */}
      <EditBalanceDialog
        open={isEditWalletDialogOpen}
        onOpenChange={setIsEditWalletDialogOpen}
        onSuccess={() => {}}
        title="تعديل رصيد المحفظة"
        description="أدخل الرقم السري والمبلغ الجديد لتعديل رصيد المحفظة"
        currentBalance={editingWalletId ? (walletBalances[editingWalletId] || 0) : 0}
        balanceLabel={`رصيد ${wallets.find(w => w.id === editingWalletId)?.name || 'المحفظة'}`}
        userId={user?.uid}
      />

      {/* Add To Wallet Dialog */}
      <AddToWalletDialog
        open={isAddToWalletDialogOpen}
        onOpenChange={setIsAddToWalletDialogOpen}
        onSuccess={handleAddToWalletSuccess}
        title="إضافة أو خصم مبلغ من رصيد المحفظة"
        description="أدخل الرقم السري والمبلغ المراد إضافته أو خصمه من رصيد المحفظة"
        currentBalance={editingWalletId ? (walletBalances[editingWalletId] || 0) : 0}
        balanceLabel={`رصيد ${wallets.find(w => w.id === editingWalletId)?.name || 'المحفظة'}`}
        userId={user?.uid}
      />

      {/* Change Pin Dialog */}
      <ChangePinDialog
        open={isChangePinDialogOpen}
        onOpenChange={setIsChangePinDialogOpen}
        userId={user?.uid}
      />

      {/* Change Cash Pin Dialog */}
      <ChangeCashPinDialog
        open={isChangeCashPinDialogOpen}
        onOpenChange={setIsChangeCashPinDialogOpen}
        userId={user?.uid}
      />

      {/* Change Wallet Total Pin Dialog */}
      <ChangeWalletTotalPinDialog
        open={isChangeWalletTotalPinDialogOpen}
        onOpenChange={setIsChangeWalletTotalPinDialogOpen}
      />

      {/* Cash Amount Dialog */}
      <Dialog open={isCashAmountDialogOpen} onOpenChange={setIsCashAmountDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">تعديل الدرج النقدية</DialogTitle>
          </DialogHeader>
          <div className="space-y-1 py-4">
            <div className="space-y-1">
              <Label htmlFor="amount" className="text-right block">
                المبلغ
              </Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="amount"
                  type="number"
                  placeholder="أدخل المبلغ"
                  value={cashAmountInput}
                  onChange={(e) => setCashAmountInput(e.target.value)}
                  className="text-right flex-1"
                  dir="rtl"
                  min="0"
                />
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-2"
                    onClick={() => {
                      // التحقق من الرقم السري
                      if (!verifyCashDrawerPin(cashPinInput)) {
                        toast({
                          title: "خطأ",
                          description: "الرقم السري غير صحيح",
                          variant: "destructive",
                        });
                        return;
                      }

                      // التحقق من صحة المبلغ
                      const amount = parseFloat(cashAmountInput);
                      if (isNaN(amount) || amount <= 0) {
                        toast({
                          title: "خطأ",
                          description: "يرجى إدخال مبلغ صحيح",
                          variant: "destructive",
                        });
                        return;
                      }

                      // إضافة المبلغ
                      const newBalance = cashBalance + amount;
                      setCashBalance(newBalance);
                      
                      // حفظ فوري في Firebase مع timestamp
                      const updateData = {
                        cashBalance: newBalance,
                        lastUpdated: new Date().toISOString()
                      };
                      
                      // حفظ محلي فوري للحماية من فقدان البيانات
                      const localDataKey = `userData_${user?.uid}`;
                      localStorage.setItem(localDataKey, JSON.stringify(updateData));
                      
                      // حفظ في Firebase
                      userDataService.updateUserData(user?.uid || 'user-1', updateData)
                        .then(() => {
                          console.log('✅ تم حفظ رصيد الدرج النقدي في Firebase بنجاح');
                          // حذف النسخة المحلية بعد الحفظ الناجح
                          localStorage.removeItem(localDataKey);
                        })
                        .catch(error => {
                          console.error('❌ خطأ في حفظ الرصيد في Firebase:', error);
                          // الاحتفاظ بالنسخة المحلية في حالة فشل Firebase
                        });

                      toast({
                        title: "تم بنجاح",
                        description: `تم إضافة ${amount} جنيه إلى الدرج النقدية وحفظه في السحابة`,
                      });

                      setIsCashAmountDialogOpen(false);
                      setCashAmountInput('');
                      setCashPinInput('');
                    }}
                  >
                    <Plus className="h-1 w-1 mr-1" />
                    إضافة
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-2"
                    onClick={() => {
                      // التحقق من الرقم السري
                      if (!verifyCashDrawerPin(cashPinInput)) {
                        toast({
                          title: "خطأ",
                          description: "الرقم السري غير صحيح",
                          variant: "destructive",
                        });
                        return;
                      }

                      // التحقق من صحة المبلغ
                      const amount = parseFloat(cashAmountInput);
                      if (isNaN(amount) || amount <= 0) {
                        toast({
                          title: "خطأ",
                          description: "يرجى إدخال مبلغ صحيح",
                          variant: "destructive",
                        });
                        return;
                      }

                      // خصم المبلغ
                      const newBalance = cashBalance - amount;
                      setCashBalance(newBalance);
                      
                      // حفظ فوري في Firebase مع timestamp
                      const updateData = {
                        cashBalance: newBalance,
                        lastUpdated: new Date().toISOString()
                      };
                      
                      // حفظ محلي فوري للحماية من فقدان البيانات
                      const localDataKey = `userData_${user?.uid}`;
                      localStorage.setItem(localDataKey, JSON.stringify(updateData));
                      
                      // حفظ في Firebase
                      userDataService.updateUserData(user?.uid || 'user-1', updateData)
                        .then(() => {
                          console.log('✅ تم حفظ رصيد الدرج النقدي في Firebase بنجاح');
                          // حذف النسخة المحلية بعد الحفظ الناجح
                          localStorage.removeItem(localDataKey);
                        })
                        .catch(error => {
                          console.error('❌ خطأ في حفظ الرصيد في Firebase:', error);
                          // الاحتفاظ بالنسخة المحلية في حالة فشل Firebase
                        });

                      toast({
                        title: "تم بنجاح",
                        description: `تم خصم ${amount} جنيه من الدرج النقدية وحفظه في السحابة`,
                      });

                      setIsCashAmountDialogOpen(false);
                      setCashAmountInput('');
                      setCashPinInput('');
                    }}
                  >
                    <Minus className="h-1 w-1 mr-1" />
                    خصم
                  </Button>
                </div>
              </div>
              <p className="text-[10px] text-gray-500 text-right">
                الرصيد الحالي: {cashBalance.toLocaleString()} جنيه
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="pin" className="text-right block">
                الرقم السري
              </Label>
              <Input
                id="pin"
                type="password"
                placeholder="أدخل الرقم السري"
                value={cashPinInput}
                onChange={(e) => setCashPinInput(e.target.value)}
                className="text-right"
                dir="rtl"
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsCashAmountDialogOpen(false);
                setCashAmountInput('');
                setCashPinInput('');
              }}
            >
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>



      {/* Reset Wallet Total Dialog */}
      <Dialog open={isResetWalletTotalDialogOpen} onOpenChange={setIsResetWalletTotalDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right text-red-600">تصفير إجمالي المحفظة</DialogTitle>
          </DialogHeader>
          <div className="space-y-1 py-4">
            <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
              <p className="text-red-800 font-medium mb-2">تحذير!</p>
              <p className="text-red-700 text-sm">
                سيتم تصفير جميع أرصدة المحافظ إلى صفر. هذا الإجراء لا يمكن التراجع عنه.
              </p>
              <p className="text-red-600 text-sm mt-2">
                الرصيد الحالي: {Object.values(walletBalances).reduce((sum, balance) => sum + balance, 0).toLocaleString()} جنيه
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="resetWalletTotalPin" className="text-right block">
                الرقم السري للتأكيد
              </Label>
              <Input
                id="resetWalletTotalPin"
                type="password"
                placeholder="أدخل الرقم السري"
                value={resetWalletTotalPinInput}
                onChange={(e) => setResetWalletTotalPinInput(e.target.value)}
                className="text-right"
                dir="rtl"
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsResetWalletTotalDialogOpen(false);
                setResetWalletTotalPinInput('');
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                // التحقق من الرقم السري
                if (!verifyWalletTotalPin(resetWalletTotalPinInput)) {
                  toast({
                    title: "خطأ",
                    description: "الرقم السري غير صحيح",
                    variant: "destructive",
                  });
                  return;
                }

                try {
                  // تصفير جميع أرصدة المحافظ
                  const updatedBalances: {[key: string]: number} = {};
                  Object.keys(walletBalances).forEach(walletId => {
                    updatedBalances[walletId] = 0;
                  });

                  // تحديث الحالة وحفظ في localStorage و Firebase
                  setWalletBalances(updatedBalances);
                  localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
                  
                  // حفظ في Firebase
                  await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: updatedBalances });
                  
                  // إجبار إعادة رسم المكون
                  setTimeout(() => {
                    setWalletBalances({...updatedBalances});
                  }, 100);

                  toast({
                    title: "تم التصفير بنجاح",
                    description: "تم تصفير جميع أرصدة المحافظ إلى صفر",
                  });

                  // إغلاق النافذة وتنظيف الحقول
                  setIsResetWalletTotalDialogOpen(false);
                  setResetWalletTotalPinInput('');
                } catch (error) {
                  console.error('خطأ في حفظ أرصدة المحافظ في Firebase:', error);
                  toast({
                    title: "خطأ",
                    description: "حدث خطأ أثناء حفظ البيانات",
                    variant: "destructive",
                  });
                }
               }}
             >
              تصفير المحفظة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة إضافة الأموال لإجمالي المحفظة */}
      <Dialog open={isAddWalletTotalDialogOpen} onOpenChange={setIsAddWalletTotalDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right text-green-600 flex items-center gap-2 justify-end">
              <Plus className="h-4 w-4" />
              إضافة أموال لإجمالي المحفظة
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-green-800 font-medium mb-2">إضافة أموال</p>
              <p className="text-green-700 text-sm">
                سيتم إضافة المبلغ المحدد إلى إجمالي المحفظة بشكل متناسب على جميع المحافظ.
              </p>
              <p className="text-green-600 text-sm mt-2">
                الرصيد الحالي: {Object.values(walletBalances).reduce((sum, balance) => sum + balance, 0).toLocaleString()} جنيه
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addWalletTotalAmount" className="text-right block">
                  المبلغ المراد إضافته
                </Label>
                <Input
                  id="addWalletTotalAmount"
                  type="number"
                  placeholder="أدخل المبلغ"
                  value={addWalletTotalAmountInput}
                  onChange={(e) => setAddWalletTotalAmountInput(e.target.value)}
                  className="text-right"
                  dir="rtl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="addWalletTotalPin" className="text-right block">
                  الرقم السري للتأكيد
                </Label>
                <Input
                  id="addWalletTotalPin"
                  type="password"
                  placeholder="أدخل الرقم السري"
                  value={addWalletTotalPinInput}
                  onChange={(e) => setAddWalletTotalPinInput(e.target.value)}
                  className="text-right"
                  dir="rtl"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsAddWalletTotalDialogOpen(false);
                setAddWalletTotalAmountInput('');
                setAddWalletTotalPinInput('');
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="default"
              className="bg-green-600 hover:bg-green-700"
              disabled={isAddingWalletTotal}
              onClick={async () => {
                // التحقق من صحة المدخلات
                const amount = parseFloat(addWalletTotalAmountInput);
                if (!amount || amount <= 0) {
                  toast({
                    title: "خطأ",
                    description: "يرجى إدخال مبلغ صحيح",
                    variant: "destructive",
                  });
                  return;
                }

                // التحقق من الرقم السري
                if (!verifyWalletTotalPin(addWalletTotalPinInput)) {
                  toast({
                    title: "خطأ",
                    description: "الرقم السري غير صحيح",
                    variant: "destructive",
                  });
                  return;
                }

                setIsAddingWalletTotal(true);

                try {
                  // حساب إجمالي الرصيد الحالي
                  const currentTotal = Object.values(walletBalances).reduce((sum, balance) => sum + balance, 0);
                  
                  // إذا كان الرصيد الحالي صفر، توزيع المبلغ بالتساوي
                  if (currentTotal === 0) {
                    const walletIds = Object.keys(walletBalances);
                    const amountPerWallet = amount / walletIds.length;
                    const updatedBalances: {[key: string]: number} = {};
                    
                    walletIds.forEach(walletId => {
                      updatedBalances[walletId] = amountPerWallet;
                    });

                    // تحديث الحالة وحفظ في localStorage
                    setWalletBalances(updatedBalances);
                    localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
                    
                    // حفظ في Firebase
                    await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: updatedBalances });
                  } else {
                    // توزيع المبلغ بناءً على النسب الحالية
                    const updatedBalances: {[key: string]: number} = {};
                    
                    Object.entries(walletBalances).forEach(([walletId, balance]) => {
                      const ratio = balance / currentTotal;
                      const additionalAmount = amount * ratio;
                      updatedBalances[walletId] = balance + additionalAmount;
                    });

                    // تحديث الحالة وحفظ في localStorage
                    setWalletBalances(updatedBalances);
                    localStorage.setItem(getWalletBalancesKey(), JSON.stringify(updatedBalances));
                    
                    // حفظ في Firebase
                    await userDataService.updateUserData(user?.uid || 'user-1', { walletBalances: updatedBalances });
                  }
                  
                  // إجبار إعادة رسم المكون
                  setTimeout(() => {
                    setWalletBalances(prev => ({...prev}));
                  }, 100);

                  toast({
                    title: "تم إضافة الأموال بنجاح",
                    description: `تم إضافة ${amount.toLocaleString()} جنيه إلى إجمالي المحفظة`,
                  });

                  // إغلاق النافذة وتنظيف الحقول
                  setIsAddWalletTotalDialogOpen(false);
                  setAddWalletTotalAmountInput('');
                  setAddWalletTotalPinInput('');
                } catch (error) {
                  console.error('خطأ في حفظ أرصدة المحافظ في Firebase:', error);
                  toast({
                    title: "خطأ",
                    description: "حدث خطأ أثناء حفظ البيانات",
                    variant: "destructive",
                  });
                } finally {
                  setIsAddingWalletTotal(false);
                }
              }}
            >
              {isAddingWalletTotal ? "جاري الإضافة..." : "إضافة الأموال"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة تصفير الرصيد النقدي */}
      <Dialog open={isResetCashDialogOpen} onOpenChange={setIsResetCashDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-1 w-1" />
              تصفير الرصيد النقدي
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-700">
                ⚠️ تحذير: سيتم تصفير الرصيد النقدي في الدرج إلى صفر. هذا الإجراء لا يمكن التراجع عنه.
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="resetCashPin">الرقم السري لدرج النقدية</Label>
              <Input
                id="resetCashPin"
                type="password"
                placeholder="أدخل الرقم السري"
                value={resetCashPinInput}
                onChange={(e) => setResetCashPinInput(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsResetCashDialogOpen(false);
                setResetCashPinInput('');
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!resetCashPinInput) {
                  toast({
                    title: "خطأ",
                    description: "يرجى إدخال الرقم السري",
                    variant: "destructive",
                  });
                  return;
                }

                if (!verifyCashDrawerPin(resetCashPinInput)) {
                  toast({
                    title: "خطأ",
                    description: "الرقم السري غير صحيح",
                    variant: "destructive",
                  });
                  return;
                }

                try {
                  // تصفير الرصيد النقدي
                  setCashBalance(0);
                  
                  // حفظ في Firebase
                  await userDataService.updateUserData(user?.uid || 'user-1', { cashBalance: 0 });

                  toast({
                    title: "تم التصفير بنجاح",
                    description: "تم تصفير الرصيد النقدي في الدرج إلى صفر",
                  });

                  // إغلاق النافذة وتنظيف الحقول
                  setIsResetCashDialogOpen(false);
                  setResetCashPinInput('');
                } catch (error) {
                  console.error('خطأ في حفظ الرصيد في Firebase:', error);
                  toast({
                    title: "خطأ",
                    description: "حدث خطأ أثناء حفظ البيانات",
                    variant: "destructive",
                  });
                }
              }}
            >
              تصفير الرصيد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة إضافة الأموال للدرج */}
      <Dialog open={isAddCashDialogOpen} onOpenChange={setIsAddCashDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-green-600 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              إضافة أموال للدرج
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-700">
                💰 سيتم إضافة المبلغ المحدد إلى الرصيد النقدي في الدرج
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="addCashAmount">المبلغ المراد إضافته</Label>
              <Input
                id="addCashAmount"
                type="number"
                placeholder="أدخل المبلغ"
                value={addCashAmountInput}
                onChange={(e) => setAddCashAmountInput(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addCashPin">الرقم السري لدرج النقدية</Label>
              <Input
                id="addCashPin"
                type="password"
                placeholder="أدخل الرقم السري"
                value={addCashPinInput}
                onChange={(e) => setAddCashPinInput(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddCashDialogOpen(false);
                setAddCashAmountInput('');
                setAddCashPinInput('');
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="default"
              className="bg-green-600 hover:bg-green-700"
              disabled={isAddingCash}
              onClick={async () => {
                // التحقق من صحة البيانات
                if (!addCashAmountInput || parseFloat(addCashAmountInput) <= 0) {
                  toast({
                    title: "خطأ",
                    description: "يرجى إدخال مبلغ صحيح أكبر من صفر",
                    variant: "destructive",
                  });
                  return;
                }

                if (!addCashPinInput) {
                  toast({
                    title: "خطأ",
                    description: "يرجى إدخال الرقم السري",
                    variant: "destructive",
                  });
                  return;
                }

                if (!verifyCashDrawerPin(addCashPinInput)) {
                  toast({
                    title: "خطأ",
                    description: "الرقم السري غير صحيح",
                    variant: "destructive",
                  });
                  return;
                }

                setIsAddingCash(true);

                try {
                  const amountToAdd = parseFloat(addCashAmountInput);
                  const newCashBalance = cashBalance + amountToAdd;
                  
                  // تحديث الرصيد محلياً
                  setCashBalance(newCashBalance);
                  
                  // حفظ في localStorage
                  localStorage.setItem('cashBalance', newCashBalance.toString());
                  
                  // حفظ في Firebase
                  await userDataService.updateUserData(user?.uid || 'user-1', { 
                    cashBalance: newCashBalance 
                  });

                  toast({
                    title: "تم إضافة الأموال بنجاح",
                    description: `تم إضافة ${amountToAdd.toFixed(2)} جنيه إلى الدرج`,
                  });

                  // إغلاق النافذة وتنظيف الحقول
                  setIsAddCashDialogOpen(false);
                  setAddCashAmountInput('');
                  setAddCashPinInput('');
                } catch (error) {
                  console.error('خطأ في حفظ الرصيد في Firebase:', error);
                  
                  // في حالة فشل حفظ Firebase، نعيد الرصيد للقيمة السابقة
                  setCashBalance(cashBalance);
                  localStorage.setItem('cashBalance', cashBalance.toString());
                  
                  toast({
                    title: "خطأ",
                    description: "حدث خطأ أثناء حفظ البيانات، يرجى المحاولة مرة أخرى",
                    variant: "destructive",
                  });
                } finally {
                  setIsAddingCash(false);
                }
              }}
            >
              {isAddingCash ? "جاري الإضافة..." : "إضافة الأموال"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* نافذة تحديد التاريخ والوقت */}
      <Dialog open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">اختيار التاريخ والوقت للبحث</DialogTitle>
          </DialogHeader>
          <div className="space-y-1 py-4">
            <div className="space-y-1">
              <Label htmlFor="search-date" className="text-right block">التاريخ</Label>
              <Input
                id="search-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-right"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="search-time" className="text-right block">الوقت (اختياري)</Label>
              <Input
                id="search-time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="text-right"
                placeholder="اختر الوقت للبحث في ساعة محددة"
              />
              <p className="text-[10px] text-gray-500 text-right">
                إذا لم تختر وقتاً محدداً، سيتم البحث في كامل اليوم
              </p>
            </div>
          </div>
          <DialogFooter className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedDate('');
                setSelectedTime('');
                setIsDatePickerOpen(false);
              }}
            >
              مسح
            </Button>
            <Button onClick={() => setIsDatePickerOpen(false)}>
              تطبيق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>



      {/* نافذة تنبيه المستخدمين غير المفعلين */}
      <UserActivationModal 
        isOpen={showActivationModal && !isCheckingActivation}
        onClose={() => setShowActivationModal(false)}
        onTrialStarted={handleTrialStarted}
      />

      {/* الآلة الحاسبة */}
      <CalculatorDialog 
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />

      {/* نافذة بيانات المبيعات */}
      <SalesDataDialog 
        isOpen={isSalesDataOpen}
        onClose={() => setIsSalesDataOpen(false)}
      />
    </div>
  );
};

export default UserDashboardPage;