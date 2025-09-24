import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Wallet, Phone, DollarSign, Star, CreditCard, TrendingUp, TrendingDown, ArrowLeft, IdCard, Building } from 'lucide-react';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import { merchantWalletService, transactionService } from '@/integrations/firebase/services';

interface Wallet {
  id: string;
  name: string;
  phone: string;
  nationalId?: string;
  isDefault: boolean;
  monthlyWithdrawalLimit: number;
  monthlyTransferLimit: number;
  monthlyWithdrawalUsage?: number;
  monthlyTransferUsage?: number;
  lastResetDate?: string;
  walletProvider?: string;
}

interface WalletsViewPageProps {
  isOpen: boolean;
  onClose: () => void;
  onWalletSelect: (wallet: Wallet) => void;
}

// بيانات شركات المحفظة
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

const WalletsViewPage: React.FC<WalletsViewPageProps> = ({ isOpen, onClose, onWalletSelect }) => {
  const { user } = useFirebaseAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // دالة للحصول على مفتاح localStorage المرتبط بالمستخدم
  const getWalletsKey = () => `wallets_${user?.uid || 'default'}`;

  // دالة لحساب الاستخدام الشهري للمحفظة
  const calculateWalletMonthlyUsage = async (walletId: string, transactions: any[]) => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.createdAt);
      return transactionDate.getMonth() === currentMonth && 
             transactionDate.getFullYear() === currentYear &&
             t.walletId === walletId;
    });

    const withdrawalUsage = monthlyTransactions
      .filter(t => t.type === 'withdrawal')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const transferUsage = monthlyTransactions
      .filter(t => t.type === 'transfer')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    return { withdrawalUsage, transferUsage };
  };

  // دالة لفحص وإعادة تعيين العدادات الشهرية
  const checkAndResetMonthlyUsage = (wallet: Wallet): Wallet => {
    const today = new Date().toISOString().split('T')[0];
    const lastReset = wallet.lastResetDate;
    
    if (!lastReset) {
      return {
        ...wallet,
        monthlyWithdrawalUsage: 0,
        monthlyTransferUsage: 0,
        lastResetDate: today
      };
    }

    const lastResetDate = new Date(lastReset);
    const currentDate = new Date();
    
    // فحص إذا كان الشهر قد تغير
    if (lastResetDate.getMonth() !== currentDate.getMonth() || 
        lastResetDate.getFullYear() !== currentDate.getFullYear()) {
      return {
        ...wallet,
        monthlyWithdrawalUsage: 0,
        monthlyTransferUsage: 0,
        lastResetDate: today
      };
    }

    return wallet;
  };

  // تحميل المحافظ
  useEffect(() => {
    if (!user?.uid || !isOpen) return;

    const loadWallets = async () => {
      setIsLoading(true);
      try {
        const firebaseWallets = await merchantWalletService.getByMerchantId(user.uid);
        const transactions = await transactionService.getByUserId(user.uid);
        
        const formattedWallets = await Promise.all(firebaseWallets.map(async w => {
          const { withdrawalUsage, transferUsage } = await calculateWalletMonthlyUsage(w.id, transactions);
          
          return {
            id: w.id,
            name: w.label || 'محفظة بدون اسم',
            phone: w.msisdn,
            nationalId: w.nationalId || '',
            isDefault: false,
            monthlyWithdrawalLimit: w.withdrawLimit || 200000,
            monthlyTransferLimit: w.transferLimit || 200000,
            monthlyWithdrawalUsage: withdrawalUsage,
            monthlyTransferUsage: transferUsage,
            lastResetDate: new Date().toISOString().split('T')[0],
            walletProvider: w.walletProvider || ''
          };
        }));
        
        const walletsWithResetCheck = formattedWallets.map(checkAndResetMonthlyUsage);
        setWallets(walletsWithResetCheck);
        
      } catch (error) {
        console.error('Error loading wallets:', error);
        
        // Fallback to localStorage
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
  }, [user?.uid, isOpen]);

  // دالة للحصول على معلومات شركة المحفظة
  const getProviderInfo = (providerId: string) => {
    return walletProviders.find(p => p.id === providerId);
  };

  // دالة لحساب النسبة المئوية للاستخدام
  const getUsagePercentage = (used: number, limit: number) => {
    return limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  };

  // دالة لتنسيق الأرقام
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ar-EG').format(num);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-4">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Wallet className="h-5 w-5" />
            الاطلاع على جميع المحافظ
            <Badge variant="secondary" className="mr-2">
              {wallets.length} محفظة
            </Badge>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center items-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">جاري تحميل المحافظ...</p>
            </div>
          </div>
        ) : wallets.length === 0 ? (
          <div className="text-center py-8">
            <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">لا توجد محافظ مضافة حتى الآن</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {wallets.map((wallet) => {
              const providerInfo = getProviderInfo(wallet.walletProvider || '');
              const withdrawalPercentage = getUsagePercentage(
                wallet.monthlyWithdrawalUsage || 0,
                wallet.monthlyWithdrawalLimit
              );
              const transferPercentage = getUsagePercentage(
                wallet.monthlyTransferUsage || 0,
                wallet.monthlyTransferLimit
              );

              return (
                <Card 
                  key={wallet.id} 
                  className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-300"
                  onClick={() => onWalletSelect(wallet)}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4" />
                        <span>{wallet.name}</span>
                      </div>
                      {wallet.isDefault && (
                        <Badge variant="default" className="text-xs">
                          <Star className="h-3 w-3 mr-1" />
                          افتراضية
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  
                  <CardContent className="space-y-3">
                    {/* معلومات أساسية */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3 w-3 text-gray-500" />
                        <span className="font-mono">{wallet.phone}</span>
                      </div>
                      
                      {wallet.nationalId && (
                        <div className="flex items-center gap-2 text-sm">
                          <IdCard className="h-3 w-3 text-gray-500" />
                          <span className="font-mono">{wallet.nationalId}</span>
                        </div>
                      )}
                      
                      {providerInfo && (
                        <div className="flex items-center gap-2 text-sm">
                          <Building className="h-3 w-3 text-gray-500" />
                          <span>{providerInfo.name}</span>
                        </div>
                      )}
                    </div>

                    {/* حدود السحب */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <TrendingDown className="h-3 w-3 text-red-500" />
                          السحب الشهري
                        </span>
                        <span className="font-mono">
                          {formatNumber(wallet.monthlyWithdrawalUsage || 0)} / {formatNumber(wallet.monthlyWithdrawalLimit)}
                        </span>
                      </div>
                      <Progress 
                        value={withdrawalPercentage} 
                        className="h-2"
                      />
                    </div>

                    {/* حدود التحويل */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-green-500" />
                          التحويل الشهري
                        </span>
                        <span className="font-mono">
                          {formatNumber(wallet.monthlyTransferUsage || 0)} / {formatNumber(wallet.monthlyTransferLimit)}
                        </span>
                      </div>
                      <Progress 
                        value={transferPercentage} 
                        className="h-2"
                      />
                    </div>

                    {/* زر عرض التفاصيل */}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        onWalletSelect(wallet);
                      }}
                    >
                      عرض التفاصيل الكاملة
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={onClose} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WalletsViewPage;