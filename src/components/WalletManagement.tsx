import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Wallet, Plus, Edit, Trash2, Phone, DollarSign, X, Settings, Info, Star, StarOff, CreditCard, TrendingUp, TrendingDown, Save, IdCard, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import { merchantWalletService, transactionService } from '@/integrations/firebase/services';
import WalletsViewPage from './WalletsViewPage';
import WalletDetailsPage from './WalletDetailsPage';

interface Wallet {
  id: string;
  name: string;
  phone: string;
  nationalId?: string; // الرقم القومي للخط
  isDefault: boolean;
  monthlyWithdrawalLimit: number;
  monthlyTransferLimit: number;
  monthlyWithdrawalUsage?: number; // المبلغ المسحوب هذا الشهر
  monthlyTransferUsage?: number; // المبلغ المحول هذا الشهر
  lastResetDate?: string; // تاريخ آخر إعادة تعيين للعدادات
  walletProvider?: string; // شركة المحفظة
}

interface WalletManagementProps {
  isOpen: boolean;
  onClose: () => void;
  onWalletUpdate?: () => void;
}

// بيانات شركات المحفظة مع معلومات أصحاب الخطوط
const walletProviders = [
  {
    id: 'vodafone',
    name: 'فودافون كاش',
    ownerName: 'أحمد محمد علي',
    nationalId: '29012345678901'
  },
  {
    id: 'etisalat',
    name: 'اتصالات كاش',
    ownerName: 'فاطمة حسن محمود',
    nationalId: '28506789012345'
  },
  {
    id: 'orange',
    name: 'أورنج كاش',
    ownerName: 'محمد أحمد السيد',
    nationalId: '29309876543210'
  },
  {
    id: 'we_pay',
    name: 'وي باي',
    ownerName: 'نورا عبد الرحمن',
    nationalId: '29112345678901'
  },
  {
    id: 'smart_wallet',
    name: 'سمارت ولت',
    ownerName: 'خالد محمد عبد الله',
    nationalId: '28809876543210'
  },
  {
    id: 'access_pay',
    name: 'أكسس باي',
    ownerName: 'مريم أحمد حسن',
    nationalId: '29456789012345'
  },
  {
    id: 'insta_pay',
    name: 'انستا باي',
    ownerName: 'عمر سعد محمد',
    nationalId: '29012345678901'
  }
];

const WalletManagement: React.FC<WalletManagementProps> = ({ isOpen, onClose, onWalletUpdate }) => {
  const { toast } = useToast();
  const { user } = useFirebaseAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isAddingWallet, setIsAddingWallet] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [walletName, setWalletName] = useState('');
  const [walletPhone, setWalletPhone] = useState('');
  const [walletNationalId, setWalletNationalId] = useState('');
  const [walletProvider, setWalletProvider] = useState('');
  const [monthlyWithdrawalLimit, setMonthlyWithdrawalLimit] = useState('200000');
  const [monthlyTransferLimit, setMonthlyTransferLimit] = useState('200000');
  const [isDefault, setIsDefault] = useState(false);
  const [withdrawalCommissionRate, setWithdrawalCommissionRate] = useState('10');
  const [showProviderInfo, setShowProviderInfo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showWalletsView, setShowWalletsView] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);

  // دالة للحصول على مفتاح localStorage المرتبط بالمستخدم
  const getWalletsKey = () => `wallets_${user?.uid || 'default'}`;

  // دالة لفحص وإعادة تعيين العدادات الشهرية
  const checkAndResetMonthlyUsage = (wallet: Wallet): Wallet => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    if (!wallet.lastResetDate) {
      // إذا لم يكن هناك تاريخ إعادة تعيين، قم بتعيين التاريخ الحالي
      return {
        ...wallet,
        monthlyWithdrawalUsage: wallet.monthlyWithdrawalUsage || 0,
        monthlyTransferUsage: wallet.monthlyTransferUsage || 0,
        lastResetDate: currentDate.toISOString().split('T')[0]
      };
    }
    
    const lastResetDate = new Date(wallet.lastResetDate);
    const lastResetMonth = lastResetDate.getMonth();
    const lastResetYear = lastResetDate.getFullYear();
    
    // إذا كان الشهر أو السنة مختلفة، قم بإعادة تعيين العدادات
    if (currentMonth !== lastResetMonth || currentYear !== lastResetYear) {
      return {
        ...wallet,
        monthlyWithdrawalUsage: 0,
        monthlyTransferUsage: 0,
        lastResetDate: currentDate.toISOString().split('T')[0]
      };
    }
    
    return wallet;
  };

  // دالة لحساب الاستخدام الشهري للمحفظة من Firebase
  const calculateWalletMonthlyUsage = async (walletId: string, transactions: any[]) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyTransactions = transactions.filter(transaction => {
      const transactionDate = new Date(transaction.timestamp);
      return transactionDate.getMonth() === currentMonth && 
             transactionDate.getFullYear() === currentYear &&
             transaction.fromWallet === walletId;
    });

    const withdrawalUsage = monthlyTransactions
      .filter(t => t.type === 'withdrawal')
      .reduce((sum, t) => sum + t.amount, 0);

    const transferUsage = monthlyTransactions
      .filter(t => t.type === 'transfer')
      .reduce((sum, t) => sum + t.amount, 0);

    return { withdrawalUsage, transferUsage };
  };

  // دالة لتحديث استخدام المحفظة
  const updateWalletUsage = async (walletId: string) => {
    try {
      // جلب المعاملات من Firebase
      const transactions = await transactionService.getByUserId(user?.uid || '');
      const { withdrawalUsage, transferUsage } = await calculateWalletMonthlyUsage(walletId, transactions);
      
      setWallets(prevWallets => 
        prevWallets.map(wallet => {
          if (wallet.id === walletId) {
            const updatedWallet = checkAndResetMonthlyUsage(wallet);
            return {
              ...updatedWallet,
              monthlyWithdrawalUsage: withdrawalUsage,
              monthlyTransferUsage: transferUsage
            };
          }
          return checkAndResetMonthlyUsage(wallet);
        })
      );
    } catch (error) {
      console.error('Error updating wallet usage:', error);
    }
  };

  useEffect(() => {
    // Load wallets from Firebase for the current user
    const loadWallets = async () => {
      // التحقق من وجود المستخدم وحالة المصادقة
      if (!user?.uid) {
        console.log('No user authenticated, skipping wallet loading');
        setIsLoading(false);
        return;
      }
      
      console.log('Loading wallets for user:', user.uid);
      setIsLoading(true);
      
      try {
        // التحقق من حالة المصادقة قبل الطلبات مع انتظار أطول
        const { auth } = await import('@/firebase');
        
        // انتظار حتى يتم تحميل حالة المصادقة بالكامل
        let retryCount = 0;
        const maxRetries = 5;
        
        while (!auth.currentUser && retryCount < maxRetries) {
          console.log(`Waiting for auth state... attempt ${retryCount + 1}`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          retryCount++;
        }
        
        if (!auth.currentUser) {
          console.error('User not authenticated in Firebase Auth after retries');
          throw new Error('not authenticated');
        }
        
        console.log('Firebase Auth User:', auth.currentUser.uid);
        console.log('Context User:', user.uid);
        
        console.log('Fetching wallets from Firebase...');
        const firebaseWallets = await merchantWalletService.getByMerchantId(user.uid);
        console.log('Fetched wallets:', firebaseWallets);
        
        console.log('Fetching transactions from Firebase...');
        const transactions = await transactionService.getByUserId(user.uid);
        console.log('Fetched transactions:', transactions);
        
        const formattedWallets = await Promise.all(firebaseWallets.map(async w => {
          const { withdrawalUsage, transferUsage } = await calculateWalletMonthlyUsage(w.id, transactions);
          
          return {
            id: w.id,
            name: w.label || 'محفظة بدون اسم',
            phone: w.msisdn,
            isDefault: false, // يمكن تحديد المحفظة الافتراضية لاحقاً
            monthlyWithdrawalLimit: w.withdrawLimit || 200000,
            monthlyTransferLimit: w.transferLimit || 200000,
            monthlyWithdrawalUsage: withdrawalUsage,
            monthlyTransferUsage: transferUsage,
            lastResetDate: new Date().toISOString().split('T')[0]
          };
        }));
        
        // تطبيق فحص إعادة التعيين على جميع المحافظ
        const walletsWithResetCheck = formattedWallets.map(checkAndResetMonthlyUsage);
        setWallets(walletsWithResetCheck);
        console.log('Wallets loaded successfully:', walletsWithResetCheck);
        
      } catch (error) {
        console.error('Error loading wallets:', error);
        
        // تسجيل الخطأ للمطورين فقط دون إظهار رسائل مربكة للمستخدمين
        console.log('تم تحميل المحافظ من البيانات المحفوظة محلياً');
        
        // Fallback to localStorage for backward compatibility
        const savedWallets = localStorage.getItem(getWalletsKey());
        if (savedWallets) {
          const parsedWallets = JSON.parse(savedWallets);
          setWallets(parsedWallets.map((w: any) => ({
            ...w,
            phone: w.phone || w.phoneNumber,
            monthlyWithdrawalLimit: w.monthlyWithdrawalLimit || 200000,
            monthlyTransferLimit: w.monthlyTransferLimit || 200000
          })));
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadWallets();

    // Load withdrawal commission rate from localStorage
    const savedWithdrawalCommissionRate = localStorage.getItem('withdrawalCommissionRate');
    if (savedWithdrawalCommissionRate) {
      setWithdrawalCommissionRate(savedWithdrawalCommissionRate);
    }
  }, [user?.uid]);

  const resetForm = () => {
    setWalletName('');
    setWalletPhone('');
    setWalletNationalId('');
    setWalletProvider('');
    setMonthlyWithdrawalLimit('200000');
    setMonthlyTransferLimit('200000');
    setIsDefault(false);
    setEditingWallet(null);
    setIsAddingWallet(false);
  };

  const saveWithdrawalCommissionRate = () => {
    const rate = parseFloat(withdrawalCommissionRate);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال معدل عمولة صحيح (0-100 جنيه لكل 1000 جنيه)",
        variant: "destructive",
      });
      return;
    }

    localStorage.setItem('withdrawalCommissionRate', withdrawalCommissionRate);
    toast({
      title: "تم الحفظ",
      description: `تم تحديث معدل عمولة السحب إلى ${withdrawalCommissionRate} جنيه لكل 1000 جنيه`,
    });
  };

  const startEdit = (wallet: Wallet) => {
    setWalletName(wallet.name);
    setWalletPhone(wallet.phone);
    setMonthlyWithdrawalLimit(wallet.monthlyWithdrawalLimit.toString());
    setMonthlyTransferLimit(wallet.monthlyTransferLimit.toString());
    setIsDefault(wallet.isDefault);
    setEditingWallet(wallet);
    setIsAddingWallet(true);
  };

  const saveWallet = async () => {
    if (!walletName.trim() || !walletPhone.trim() || !walletProvider.trim()) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (!user?.uid) {
      toast({
        title: "خطأ",
        description: "يجب تسجيل الدخول أولاً",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      if (editingWallet) {
        // Update existing wallet in Firebase
        await merchantWalletService.update(editingWallet.id, {
          label: walletName.trim(),
          msisdn: walletPhone.trim(),
          withdrawLimit: parseInt(monthlyWithdrawalLimit),
          transferLimit: parseInt(monthlyTransferLimit)
        });

        // Update existing wallet in local state
        const updatedWallets = wallets.map(w => 
          w.id === editingWallet.id 
            ? { 
                ...w, 
                name: walletName.trim(), 
                phone: walletPhone.trim(),
                nationalId: walletNationalId.trim(),
                walletProvider: walletProvider,
                monthlyWithdrawalLimit: parseInt(monthlyWithdrawalLimit),
                monthlyTransferLimit: parseInt(monthlyTransferLimit)
              }
            : w
        );
        
        setWallets(updatedWallets);
        
        // Also save to localStorage for backward compatibility
        localStorage.setItem(getWalletsKey(), JSON.stringify(updatedWallets));
        
        toast({
          title: "تم التحديث",
          description: "تم تحديث المحفظة بنجاح",
        });

      } else {
        // Create new wallet in Firebase
        const newWalletData = {
          merchantUserId: user.uid,
          provider: walletProvider as const,
          msisdn: walletPhone.trim(),
          label: walletName.trim(),
          isActive: true,
          dailyLimit: 200000,
          monthlyLimit: 200000,
          withdrawLimit: parseInt(monthlyWithdrawalLimit),
          transferLimit: parseInt(monthlyTransferLimit),
          dailyUsage: 0,
          monthlyUsage: 0,
          transferUsage: 0,
          withdrawUsage: 0
        };

        const newWalletId = await merchantWalletService.create(newWalletData);
        
        // Add to local state with reset usage counters
        const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
        const walletToAdd = {
          id: newWalletId,
          name: walletName.trim(),
          phone: walletPhone.trim(),
          nationalId: walletNationalId.trim(),
          walletProvider: walletProvider,
          isDefault: isDefault,
          monthlyWithdrawalLimit: parseInt(monthlyWithdrawalLimit),
          monthlyTransferLimit: parseInt(monthlyTransferLimit),
          monthlyWithdrawalUsage: 0, // بدء من الصفر للمحفظة الجديدة
          monthlyTransferUsage: 0, // بدء من الصفر للمحفظة الجديدة
          lastResetDate: currentDate // تسجيل تاريخ الإنشاء
        };
        
        const newWallets = [...wallets, walletToAdd];
        setWallets(newWallets);
        
        // Also save to localStorage for backward compatibility
        localStorage.setItem(getWalletsKey(), JSON.stringify(newWallets));
        
        toast({
          title: "تم الإنشاء",
          description: "تم إنشاء المحفظة بنجاح",
        });
      }
      
      if (onWalletUpdate) {
        onWalletUpdate();
      }

      resetForm();
      setIsAddingWallet(false);
      setEditingWallet(null);
    } catch (error) {
      console.error('Error saving wallet:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حفظ المحفظة",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditWallet = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setWalletName(wallet.name);
    setWalletPhone(wallet.phone);
    setWalletNationalId(wallet.nationalId || '');
    setWalletProvider(wallet.walletProvider || '');
    setMonthlyWithdrawalLimit(wallet.monthlyWithdrawalLimit.toString());
    setMonthlyTransferLimit(wallet.monthlyTransferLimit.toString());
    setIsDefault(wallet.isDefault);
    setIsAddingWallet(true);
  };

  const handleUpdateWallet = () => {
    if (!editingWallet || !walletName || !walletPhone) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    const updatedWallets = wallets.map(w => 
      w.id === editingWallet.id 
        ? { ...w, name: walletName, phone: walletPhone, monthlyWithdrawalLimit: parseInt(monthlyWithdrawalLimit), monthlyTransferLimit: parseInt(monthlyTransferLimit) }
        : w
    );

    setWallets(updatedWallets);
    localStorage.setItem(getWalletsKey(), JSON.stringify(updatedWallets));
    setEditingWallet(null);
    resetForm();

    // Call the update callback if provided
    if (onWalletUpdate) {
      onWalletUpdate();
    }

    toast({
      title: "تم تحديث المحفظة",
      description: "تم تحديث بيانات المحفظة بنجاح",
    });
  };

  const handleDeleteWallet = async (walletId: string) => {
    const walletToDelete = wallets.find(w => w.id === walletId);
    
    if (walletToDelete?.isDefault) {
      toast({
        title: "تحذير",
        description: "لا يمكن حذف المحفظة الافتراضية",
        variant: "destructive",
      });
      return;
    }

    if (!user?.uid) {
      toast({
        title: "خطأ",
        description: "يجب تسجيل الدخول أولاً",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Delete from Firebase
      await merchantWalletService.delete(walletId);
      
      // Update local state
      const updatedWallets = wallets.filter(w => w.id !== walletId);
      setWallets(updatedWallets);
      
      // Also update localStorage for backward compatibility
      localStorage.setItem(getWalletsKey(), JSON.stringify(updatedWallets));
      
      if (onWalletUpdate) {
        onWalletUpdate();
      }

      toast({
        title: "تم الحذف",
        description: "تم حذف المحفظة بنجاح",
      });
    } catch (error) {
      console.error('Error deleting wallet:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حذف المحفظة",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetDefault = (walletId: string) => {
    const updatedWallets = wallets.map(w => ({
      ...w,
      isDefault: w.id === walletId
    }));

    setWallets(updatedWallets);
    localStorage.setItem(getWalletsKey(), JSON.stringify(updatedWallets));
    
    // Call the update callback if provided
    if (onWalletUpdate) {
      onWalletUpdate();
    }

    toast({
      title: "تم تحديث المحفظة الافتراضية",
      description: "تم تعيين المحفظة كافتراضية بنجاح",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="flex items-center gap-1 text-sm">
            <Wallet className="h-3 w-3" />
            إدارة المحافظ
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {/* Add New Wallet Button */}
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">المحافظ المتاحة ({wallets.length})</h3>
            <div className="flex gap-2">
              <Button
                onClick={() => setShowWalletsView(true)}
                className="flex items-center gap-1 h-6 px-2 text-xs"
                size="sm"
                variant="outline"
              >
                <Eye className="h-3 w-3" />
                الاطلاع على المحافظ
              </Button>
              <Button
                onClick={() => setIsAddingWallet(true)}
                className="flex items-center gap-1 h-6 px-2 text-xs"
                size="sm"
              >
                <Plus className="h-3 w-3" />
                إضافة محفظة جديدة
              </Button>
            </div>
          </div>

          {/* Add/Edit Wallet Form */}
          {(isAddingWallet || editingWallet) && (
            <Card className="border-2 border-blue-200 bg-blue-50">
              <CardHeader className="pb-1">
                <CardTitle className="text-sm">
                  {editingWallet ? 'تعديل المحفظة' : 'إضافة محفظة جديدة'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-1">
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    شركة المحفظة
                  </label>
                  <div className="flex gap-1 items-center">
                    <Select value={walletProvider} onValueChange={setWalletProvider}>
                      <SelectTrigger className="h-6 text-xs flex-1">
                        <SelectValue placeholder="اختر شركة المحفظة" />
                      </SelectTrigger>
                      <SelectContent>
                        {walletProviders.map((provider) => (
                          <SelectItem key={provider.id} value={provider.id} className="text-xs">
                            <div className="flex items-center justify-between w-full">
                              <span>{provider.name}</span>
                              <button
                                type="button"
                                className="h-4 w-4 p-0 ml-2 flex items-center justify-center hover:bg-blue-100 rounded"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setShowProviderInfo(provider.id);
                                }}
                              >
                                <Info className="h-3 w-3 text-blue-500 hover:text-blue-700" />
                              </button>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    اسم المحفظة
                  </label>
                  <Input
                    value={walletName}
                    onChange={(e) => setWalletName(e.target.value)}
                    placeholder="مثال: محفظة العمل"
                    className="h-6 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    رقم الهاتف
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                    <Input
                      value={walletPhone}
                      onChange={(e) => setWalletPhone(e.target.value)}
                      placeholder="01030302038"
                      className="pl-6 h-6 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    الرقم القومي للخط
                  </label>
                  <div className="relative">
                    <IdCard className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                    <Input
                      value={walletNationalId}
                      onChange={(e) => setWalletNationalId(e.target.value)}
                      placeholder="29012345678901"
                      maxLength={14}
                      className="pl-6 h-6 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    الحد الشهري للسحب (جنيه)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                    <Input
                      type="number"
                      value={monthlyWithdrawalLimit}
                      onChange={(e) => setMonthlyWithdrawalLimit(e.target.value)}
                      placeholder="200000"
                      className="pl-6 h-6 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">
                    الحد الشهري للتحويل (جنيه)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                    <Input
                      type="number"
                      value={monthlyTransferLimit}
                      onChange={(e) => setMonthlyTransferLimit(e.target.value)}
                      placeholder="200000"
                      className="pl-6 h-6 text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded w-3 h-3"
                  />
                  <label htmlFor="isDefault" className="text-xs font-medium text-gray-700">
                    تعيين كمحفظة افتراضية
                  </label>
                </div>

                {/* Commission Settings Section */}
                <div className="border-t pt-2 mt-2">
                  <div className="flex items-center gap-1 mb-2">
                    <Settings className="h-3 w-3 text-gray-600" />
                    <label className="text-xs font-medium text-gray-700">
                      إعدادات العمولة
                    </label>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-gray-700 mb-1 block">
                      معدل عمولة السحب (جنيه لكل 1000 جنيه)
                    </label>
                    <div className="flex gap-1">
                      <div className="relative flex-1">
                        <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                        <Input
                          type="number"
                          value={withdrawalCommissionRate}
                          onChange={(e) => setWithdrawalCommissionRate(e.target.value)}
                          placeholder="10"
                          min="0"
                          max="100"
                          step="0.1"
                          className="pl-6 h-6 text-xs"
                        />
                      </div>
                      <Button
                        onClick={saveWithdrawalCommissionRate}
                        variant="outline"
                        className="h-6 px-2 text-xs"
                        size="sm"
                      >
                        حفظ
                      </Button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      المعدل الحالي: {withdrawalCommissionRate} جنيه لكل 1000 جنيه
                    </p>
                  </div>
                </div>

                <div className="flex gap-1">
                  <Button
                    onClick={saveWallet}
                    className="flex-1 h-6 text-xs"
                    size="sm"
                  >
                    {editingWallet ? 'تحديث المحفظة' : 'إضافة المحفظة'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={resetForm}
                    className="h-6 text-xs"
                    size="sm"
                  >
                    إلغاء
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Wallets List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {wallets.map((wallet) => (
              <Card key={wallet.id} className={`${wallet.isDefault ? 'border-green-300 bg-green-50' : ''}`}>
                <CardHeader className="pb-1">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-1">
                      <Wallet className="h-3 w-3" />
                      {wallet.name}
                    </CardTitle>
                    {wallet.isDefault && (
                      <Badge variant="default" className="bg-green-600 text-xs px-1 py-0">
                        افتراضية
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-1 pt-0">
                  <div className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-gray-500" />
                    <span className="text-xs">{wallet.phone}</span>
                  </div>
                  {wallet.walletProvider && (
                    <div className="text-xs text-blue-600 mt-1">
                      {walletProviders.find(p => p.id === wallet.walletProvider)?.name || wallet.walletProvider}
                    </div>
                  )}
                  
                  {/* شريط تقدم الحدود الشهرية لكل محفظة */}
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-1 rounded-md border border-gray-200 shadow-sm">
                    {/* شريط تقدم مدمج للسحب والتحويل */}
                    <div className="w-full bg-gray-200 rounded-full h-1 overflow-hidden flex">
                      {/* نصف السحب */}
                      <div className="w-1/2 bg-red-200 relative">
                        <div 
                          className="bg-gradient-to-r from-red-400 to-red-600 h-1 transition-all duration-700 ease-out shadow-sm"
                          style={{ 
                            width: `${Math.min(((wallet.monthlyWithdrawalUsage || 0) / wallet.monthlyWithdrawalLimit) * 100, 100)}%` 
                          }}
                        ></div>
                      </div>
                      {/* نصف التحويل */}
                      <div className="w-1/2 bg-blue-200 relative">
                        <div 
                          className="bg-gradient-to-r from-blue-400 to-blue-600 h-1 transition-all duration-700 ease-out shadow-sm"
                          style={{ 
                            width: `${Math.min(((wallet.monthlyTransferUsage || 0) / wallet.monthlyTransferLimit) * 100, 100)}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                    
                    {/* تفاصيل المبالغ المتبقية */}
                    <div className="flex justify-between items-center mt-0.5">
                      <div className="text-xs text-red-600 font-medium">
                        متبقي سحب: {Math.max(wallet.monthlyWithdrawalLimit - (wallet.monthlyWithdrawalUsage || 0), 0)} جنيه
                      </div>
                      <div className="text-xs text-blue-600 font-medium">
                        متبقي تحويل: {Math.max(wallet.monthlyTransferLimit - (wallet.monthlyTransferUsage || 0), 0)} جنيه
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditWallet(wallet)}
                      className="flex-1 h-5 text-xs px-1"
                    >
                      <Edit className="h-2 w-2 mr-0.5" />
                      تعديل
                    </Button>
                    
                    {!wallet.isDefault && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetDefault(wallet.id)}
                          className="flex-1 h-5 text-xs px-1"
                        >
                          جعلها افتراضية
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteWallet(wallet.id)}
                          className="h-5 px-1"
                        >
                          <Trash2 className="h-2 w-2" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {wallets.length === 0 && (
            <div className="text-center py-4 text-gray-500 text-xs">
              لا توجد محافظ متاحة. قم بإضافة محفظة جديدة للبدء.
            </div>
          )}
        </div>

        {/* نافذة معلومات صاحب المحفظة */}
      {showProviderInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800">معلومات صاحب المحفظة</h3>
              <button
                onClick={() => setShowProviderInfo(null)}
                className="h-8 w-8 p-0 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>
            
            {(() => {
              const provider = walletProviders.find(p => p.id === showProviderInfo);
              return provider ? (
                <div className="space-y-4">
                  <div className="text-center mb-6">
                    <div className="bg-blue-100 p-3 rounded-lg inline-block">
                      <h4 className="font-bold text-blue-700 text-lg">{provider.name}</h4>
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
                    <div className="space-y-4">
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="flex items-center mb-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                          <span className="font-semibold text-gray-700">اسم صاحب المحفظة:</span>
                        </div>
                        <p className="text-gray-900 font-medium text-lg mr-4">{provider.ownerName}</p>
                      </div>
                      
                      <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="flex items-center mb-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                          <span className="font-semibold text-gray-700">الرقم القومي:</span>
                        </div>
                        <p className="text-gray-900 font-mono text-lg mr-4 tracking-wider">{provider.nationalId}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                    <div className="flex items-center">
                      <Info className="h-4 w-4 text-yellow-600 mr-2" />
                      <span className="text-sm text-yellow-800 font-medium">
                        هذه البيانات مسجلة رسمياً في النظام لهذه المحفظة
                      </span>
                    </div>
                  </div>
                </div>
              ) : null;
            })()}
          </div>
        </div>
      )}
      </DialogContent>

      {/* صفحة عرض المحافظ */}
      <WalletsViewPage
        isOpen={showWalletsView}
        onClose={() => setShowWalletsView(false)}
        onWalletSelect={(wallet) => {
          setSelectedWallet(wallet);
          setShowWalletsView(false);
        }}
      />

      {/* صفحة تفاصيل المحفظة */}
      <WalletDetailsPage
        wallet={selectedWallet}
        isOpen={!!selectedWallet}
        onClose={() => setSelectedWallet(null)}
        onBack={() => {
          setSelectedWallet(null);
          setShowWalletsView(true);
        }}
      />
    </Dialog>
  );
};

export default WalletManagement;