import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpDown, Plus, CheckCircle, Clock, XCircle, Phone, DollarSign, Wallet, ArrowDownLeft, Trash2, Edit, LogOut, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import WalletManagement from '@/components/WalletManagement';
import TransactionDetailsModal from '@/components/TransactionDetailsModal';
import { SecretPinDialog } from '@/components/SecretPinDialog';
import { EditBalanceDialog } from '@/components/EditBalanceDialog';
import { ChangePinDialog } from '@/components/ChangePinDialog';
import { AddToWalletDialog } from '@/components/AddToWalletDialog';
import { transactionService, profileService } from '@/integrations/firebase/services';
import { doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'withdraw';
  senderPhone: string;
  receiverPhone: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
  withdrawnAmount?: number;
  sentAmount?: number;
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

const DashboardPage = () => {
  const { toast } = useToast();
  const { signOut, user } = useFirebaseAuth();
  const [senderPhone, setSenderPhone] = useState('01030302038');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState<'transfer' | 'withdraw'>('transfer');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [isWalletManagementOpen, setIsWalletManagementOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<string>('');
  const [wallets, setWallets] = useState<Array<{id: string, name: string, phone: string, isDefault: boolean}>>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isTransactionDetailsOpen, setIsTransactionDetailsOpen] = useState(false);
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [resetType, setResetType] = useState<'daily' | 'monthly'>('daily');
  const [deletedTransactions, setDeletedTransactions] = useState<Transaction[]>([]);
  const MONTHLY_WITHDRAWAL_LIMIT = 200000;
  const MONTHLY_TRANSFER_LIMIT = 200000;
  const [cashBalance, setCashBalance] = useState(0);
  const [walletBalances, setWalletBalances] = useState<{[key: string]: number}>({});
  const [isEditCashDialogOpen, setIsEditCashDialogOpen] = useState(false);
  const [isEditWalletDialogOpen, setIsEditWalletDialogOpen] = useState(false);
  const [isAddToWalletDialogOpen, setIsAddToWalletDialogOpen] = useState(false);
  const [isAddToWalletTotalDialogOpen, setIsAddToWalletTotalDialogOpen] = useState(false);
  const [isEditWalletTotalDialogOpen, setIsEditWalletTotalDialogOpen] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState<string>('');
  const [isChangePinDialogOpen, setIsChangePinDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // دالة لحفظ البيانات في Firebase
  const saveDataToFirebase = async (data: any) => {
    if (!user) return;
    
    try {
      const userProfile = await profileService.getById(user.uid);
      if (userProfile?.shopId) {
        const dataRef = doc(db, 'dashboardData', userProfile.shopId);
        await updateDoc(dataRef, data);
      }
    } catch (error) {
      console.error('Error saving to Firebase:', error);
      toast({
        title: "خطأ في الحفظ",
        description: "حدث خطأ أثناء حفظ البيانات في Firebase",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!user) return;
    
    const loadDataFromFirebase = async () => {
      setIsLoading(true);
      try {
        const userProfile = await profileService.getById(user.uid);
        if (userProfile?.shopId) {
          // تحميل الأرصدة من Firebase
          const dataRef = doc(db, 'dashboardData', userProfile.shopId);
          const dataSnap = await getDoc(dataRef);
          
          if (dataSnap.exists()) {
            const data = dataSnap.data();
            setCashBalance(data.cashBalance || 0);
            setWalletBalances(data.walletBalances || {
              'wallet-1': 5000,
              'wallet-2': 3000
            });
            setDeletedTransactions(data.deletedTransactions || []);
          } else {
            // إنشاء بيانات افتراضية
            const defaultData = {
              cashBalance: 0,
              walletBalances: {
                'wallet-1': 5000,
                'wallet-2': 3000
              },
              deletedTransactions: []
            };
            await setDoc(dataRef, defaultData);
            setCashBalance(defaultData.cashBalance);
            setWalletBalances(defaultData.walletBalances);
            setDeletedTransactions(defaultData.deletedTransactions);
          }
        }
      } catch (error) {
        console.error('Error loading data from Firebase:', error);
        // في حالة الخطأ، استخدم localStorage كاحتياط
        const savedCashBalance = localStorage.getItem('dashboardCashBalance');
        if (savedCashBalance) {
          setCashBalance(parseFloat(savedCashBalance));
        }
        
        const savedWalletBalances = localStorage.getItem('dashboardWalletBalances');
        if (savedWalletBalances) {
          setWalletBalances(JSON.parse(savedWalletBalances));
        } else {
          const defaultBalances = {
            'wallet-1': 5000,
            'wallet-2': 3000
          };
          setWalletBalances(defaultBalances);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadDataFromFirebase();
  }, [user]);

  // باقي الكود يبقى كما هو...
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (transactionType === 'transfer') {
      // Transfer logic
      if (!senderPhone || !receiverPhone || !amount) {
        toast({
          title: "خطأ",
          description: "يرجى ملء جميع الحقول المطلوبة",
          variant: "destructive",
        });
        return;
      }

      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: 'send',
        senderPhone,
        receiverPhone,
        amount: parseFloat(amount),
        status: 'pending',
        createdAt: new Date(),
        withdrawnAmount: 0,
        sentAmount: parseFloat(amount),
      };

      const updatedTransactions = [newTransaction, ...transactions];
      setTransactions(updatedTransactions);
      
      // حفظ في Firebase
      await saveDataToFirebase({ transactions: updatedTransactions });

      const commission = parseFloat(amount) * 0.02;
      const newCashBalance = cashBalance - commission;
      setCashBalance(newCashBalance);
      
      // حفظ الرصيد النقدي في Firebase
      await saveDataToFirebase({ cashBalance: newCashBalance });

      toast({
        title: "تم إرسال التحويل",
        description: "جاري معالجة التحويل...",
      });

      setTimeout(async () => {
        const completedTransaction = { ...newTransaction, status: 'completed' as const };
        const finalTransactions = [completedTransaction, ...transactions];
        setTransactions(finalTransactions);
        
        // حفظ في Firebase
        await saveDataToFirebase({ transactions: finalTransactions });

        toast({
          title: "تم التحويل بنجاح",
          description: `تم تحويل ${amount} جنيه إلى ${receiverPhone} وخصم عمولة ${commission} جنيه من الدرج`,
        });
      }, 2000);

      setSenderPhone('01030302038');
      setReceiverPhone('');
      setAmount('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-center">جاري تحميل البيانات...</p>
          </div>
        </div>
      )}
      
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">لوحة تحكم الإدارة</h1>
          <Button onClick={signOut} variant="outline" className="flex items-center gap-2">
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">الرصيد النقدي</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cashBalance.toLocaleString()} جنيه</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المحافظ</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Object.values(walletBalances).reduce((sum, balance) => sum + balance, 0).toLocaleString()} جنيه
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">المعاملات اليوم</CardTitle>
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{transactions.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي اليوم</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {transactions.reduce((sum, t) => sum + t.amount, 0).toLocaleString()} جنيه
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transaction Form */}
        <Card>
          <CardHeader>
            <CardTitle>إجراء معاملة جديدة</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">نوع المعاملة</label>
                  <Select value={transactionType} onValueChange={(value: 'transfer' | 'withdraw') => setTransactionType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="transfer">تحويل</SelectItem>
                      <SelectItem value="withdraw">سحب</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">رقم المرسل</label>
                  <Input
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                  />
                </div>
                
                {transactionType === 'transfer' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">رقم المستقبل</label>
                    <Input
                      type="tel"
                      value={receiverPhone}
                      onChange={(e) => setReceiverPhone(e.target.value)}
                      placeholder="01xxxxxxxxx"
                    />
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium mb-2">المبلغ</label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
              
              <Button type="submit" className="w-full">
                {transactionType === 'transfer' ? 'إرسال التحويل' : 'تنفيذ السحب'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card>
          <CardHeader>
            <CardTitle>المعاملات الأخيرة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {transactions.slice(0, 10).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {transaction.status === 'completed' && <CheckCircle className="h-5 w-5 text-green-500" />}
                      {transaction.status === 'pending' && <Clock className="h-5 w-5 text-yellow-500" />}
                      {transaction.status === 'failed' && <XCircle className="h-5 w-5 text-red-500" />}
                    </div>
                    
                    <div>
                      <p className="font-medium">
                        {transaction.type === 'send' ? 'تحويل' : 'سحب'} - {transaction.amount.toLocaleString()} جنيه
                      </p>
                      <p className="text-sm text-gray-500">
                        من {transaction.senderPhone} إلى {transaction.receiverPhone}
                      </p>
                    </div>
                  </div>
                  
                  <Badge variant={
                    transaction.status === 'completed' ? 'default' :
                    transaction.status === 'pending' ? 'secondary' : 'destructive'
                  }>
                    {transaction.status === 'completed' ? 'مكتمل' :
                     transaction.status === 'pending' ? 'قيد المعالجة' : 'فشل'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;