import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Edit, ToggleLeft, ToggleRight, Trash2, Wallet } from "lucide-react";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { useToast } from "@/hooks/use-toast";
import { WalletFormDialog } from "./WalletFormDialog";
import { merchantWalletService } from "@/integrations/firebase/services";
import { walletLimitsService } from "@/utils/walletLimitsService";

interface Wallet {
  id: string;
  provider: string;
  msisdn: string;
  label?: string;
  isActive: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsage?: number;
  monthlyUsage?: number;
  transferLimit?: number;
  withdrawLimit?: number;
  transferUsage?: number;
  withdrawUsage?: number;
}

export function WalletsManagement() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [addButtonVisible, setAddButtonVisible] = useState(true);
  const { user } = useFirebaseAuth();
  const { toast } = useToast();



  useEffect(() => {
    if (user?.uid) {
      fetchWallets();
    }
  }, [user?.uid]);

  const fetchWallets = async () => {
    try {
      if (!user?.uid) {
        setWallets([]);
        setLoading(false);
        return;
      }
      
      setLoading(true);
      
      // تحميل المحافظ من Firebase مباشرة
      const walletsData = await merchantWalletService.getByMerchantId(user.uid);
      
      // تحميل بيانات الاستخدام لكل محفظة
      const walletsWithUsage = await Promise.all(
        walletsData.map(async (wallet) => {
          try {
            const usage = await walletLimitsService.getUsage(wallet.id);
            return {
              ...wallet,
              dailyUsage: wallet.dailyUsage || 0,
              monthlyUsage: wallet.monthlyUsage || 0,
              transferUsage: usage?.transferUsage || 0,
              withdrawUsage: usage?.withdrawUsage || 0
            };
          } catch (error) {
            console.error(`Error loading usage for wallet ${wallet.id}:`, error);
            return {
              ...wallet,
              dailyUsage: wallet.dailyUsage || 0,
              monthlyUsage: wallet.monthlyUsage || 0,
              transferUsage: 0,
              withdrawUsage: 0
            };
          }
        })
      );

      setWallets(walletsWithUsage);
        
    } catch (error) {
      console.error('Error fetching wallets from Firebase:', error);
      toast({
        title: "خطأ",
        description: "فشل في تحميل المحافظ من الخادم. يرجى المحاولة مرة أخرى.",
        variant: "destructive"
      });
      setWallets([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleWalletStatus = async (walletId: string, isActive: boolean) => {
    try {
      await merchantWalletService.update(walletId, { isActive: !isActive });

      // تحديث الحالة المحلية
      const updatedWallets = wallets.map(w => 
        w.id === walletId ? { ...w, isActive: !w.isActive } : w
      );
      setWallets(updatedWallets);

      toast({
        title: "تم التحديث",
        description: `تم ${!isActive ? 'تفعيل' : 'إلغاء تفعيل'} المحفظة بنجاح`
      });
    } catch (error) {
      console.error('Error toggling wallet status:', error);
      toast({
        title: "خطأ",
        description: "فشل في تحديث حالة المحفظة",
        variant: "destructive"
      });
    }
  };

  const deleteWallet = async (walletId: string, msisdn: string) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف المحفظة ${msisdn}؟\n\nهذا الإجراء لا يمكن التراجع عنه.`
    );
    
    if (!confirmed) return;
    
    try {
      await merchantWalletService.delete(walletId);
      
      // تحديث القائمة المحلية
      const updatedWallets = wallets.filter(w => w.id !== walletId);
      setWallets(updatedWallets);
      
      toast({
        title: "تم الحذف",
        description: "تم حذف المحفظة بنجاح",
      });
    } catch (error) {
      console.error('Error deleting wallet:', error);
      toast({
        title: "خطأ",
        description: "فشل في حذف المحفظة",
        variant: "destructive"
      });
    }
  };

  const getProgressColor = (usage: number, limit: number) => {
    if (limit === 0) return "bg-muted";
    const percentage = (usage / limit) * 100;
    if (percentage >= 100) return "bg-destructive";
    if (percentage >= 80) return "bg-warning";
    return "bg-success";
  };

  const getProviderColor = (provider: string) => {
    switch (provider) {
      case 'vodafone_cash': return 'bg-red-600';
      case 'etisalat_cash': return 'bg-green-600';
      case 'orange_cash': return 'bg-orange-600';
      case 'instapay': return 'bg-blue-600';
      default: return 'bg-gray-600';
    }
  };

  const getProviderBorderColor = (provider: string) => {
    switch (provider) {
      case 'vodafone_cash': return '#dc2626';
      case 'etisalat_cash': return '#16a34a';
      case 'orange_cash': return '#ea580c';
      case 'instapay': return '#2563eb';
      default: return '#6b7280';
    }
  };

  const getProviderDisplayName = (provider: string) => {
    switch (provider) {
      case 'vodafone_cash': return 'فودافون كاش';
      case 'etisalat_cash': return 'اتصالات كاش';
      case 'orange_cash': return 'أورانج كاش';
      case 'instapay': return 'إنستاباي';
      default: return provider.replace('_', ' ');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        <p className="text-muted-foreground animate-pulse">جاري تحميل المحافظ...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">محافظي</h2>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchWallets}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            تحديث
          </Button>
        </div>
        {addButtonVisible && (
          <Button onClick={() => {
            setDialogOpen(true);
            setAddButtonVisible(false);
          }} className="btn-primary">
            <Plus className="ml-2 h-4 w-4" />
            إضافة محفظة جديدة
          </Button>
        )}
      </div>

      <div className="grid gap-6">
        {wallets.map((wallet) => (
          <Card key={wallet.id} className="card-glass hover:shadow-lg transition-all duration-300 border-l-4" style={{borderLeftColor: getProviderBorderColor(wallet.provider)}}>
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <Badge className={`${getProviderColor(wallet.provider)} text-white font-medium px-3 py-1`}>
                        {getProviderDisplayName(wallet.provider)}
                      </Badge>
                      <div className={`w-3 h-3 rounded-full ${wallet.isActive ? 'bg-green-500' : 'bg-gray-400'}`} title={wallet.isActive ? 'نشط' : 'غير نشط'}></div>
                    </div>
                    <CardTitle className="text-xl font-bold text-primary">{wallet.msisdn}</CardTitle>
                    {wallet.label && (
                      <span className="text-sm text-muted-foreground font-medium">({wallet.label})</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingWallet(wallet);
                      setDialogOpen(true);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleWalletStatus(wallet.id, wallet.isActive)}
                  >
                    {wallet.isActive ? (
                      <ToggleRight className="h-5 w-5 text-success" />
                    ) : (
                      <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteWallet(wallet.id, wallet.msisdn)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-6">
                <div className="bg-muted/30 rounded-lg p-4">
                  <div className="flex justify-between items-center text-sm mb-3">
                    <span className="font-medium text-muted-foreground">الاستخدام اليومي</span>
                    <span className="font-bold">{wallet.dailyUsage?.toLocaleString()} / {wallet.dailyLimit > 0 ? wallet.dailyLimit.toLocaleString() : '∞'} جنيه</span>
                  </div>
                  <Progress
                    value={wallet.dailyLimit > 0 ? Math.min((wallet.dailyUsage || 0) / wallet.dailyLimit * 100, 100) : 0}
                    className={`h-3 ${getProgressColor(wallet.dailyUsage || 0, wallet.dailyLimit)}`}
                  />
                  <div className="text-xs text-muted-foreground mt-1 text-right">
                    {wallet.dailyLimit > 0 ? ((wallet.dailyUsage || 0) / wallet.dailyLimit * 100).toFixed(1) : 0}% مستخدم
                  </div>
                </div>
                <div className="bg-muted/30 rounded-lg p-4">
                  <div className="flex justify-between items-center text-sm mb-3">
                    <span className="font-medium text-muted-foreground">الاستخدام الشهري</span>
                    <span className="font-bold">{wallet.monthlyUsage?.toLocaleString()} / {wallet.monthlyLimit > 0 ? wallet.monthlyLimit.toLocaleString() : '∞'} جنيه</span>
                  </div>
                  <Progress
                    value={wallet.monthlyLimit > 0 ? Math.min((wallet.monthlyUsage || 0) / wallet.monthlyLimit * 100, 100) : 0}
                    className={`h-3 ${getProgressColor(wallet.monthlyUsage || 0, wallet.monthlyLimit)}`}
                  />
                  <div className="text-xs text-muted-foreground mt-1 text-right">
                    {wallet.monthlyLimit > 0 ? ((wallet.monthlyUsage || 0) / wallet.monthlyLimit * 100).toFixed(1) : 0}% مستخدم
                  </div>
                </div>
                
                {/* حدود التحويل */}
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex justify-between items-center text-sm mb-3">
                    <span className="font-medium text-blue-700">حد التحويل</span>
                    <span className="font-bold text-blue-900">{wallet.transferUsage?.toLocaleString() || 0} / {wallet.transferLimit?.toLocaleString() || 200000} جنيه</span>
                  </div>
                  <Progress
                    value={wallet.transferLimit ? Math.min((wallet.transferUsage || 0) / wallet.transferLimit * 100, 100) : 0}
                    className="h-3 bg-blue-100"
                  />
                  <div className="text-xs text-blue-600 mt-1 text-right">
                    {wallet.transferLimit ? ((wallet.transferUsage || 0) / wallet.transferLimit * 100).toFixed(1) : 0}% مستخدم
                  </div>
                </div>
                
                {/* حدود السحب */}
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <div className="flex justify-between items-center text-sm mb-3">
                    <span className="font-medium text-green-700">حد السحب</span>
                    <span className="font-bold text-green-900">{wallet.withdrawUsage?.toLocaleString() || 0} / {wallet.withdrawLimit?.toLocaleString() || 200000} جنيه</span>
                  </div>
                  <Progress
                    value={wallet.withdrawLimit ? Math.min((wallet.withdrawUsage || 0) / wallet.withdrawLimit * 100, 100) : 0}
                    className="h-3 bg-green-100"
                  />
                  <div className="text-xs text-green-600 mt-1 text-right">
                    {wallet.withdrawLimit ? ((wallet.withdrawUsage || 0) / wallet.withdrawLimit * 100).toFixed(1) : 0}% مستخدم
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {wallets.length === 0 && (
          <Card className="card-glass">
            <CardContent className="text-center py-16">
              <div className="bg-muted/30 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <Plus className="w-12 h-12 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">لا توجد محافظ</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                ابدأ بإضافة محفظتك الأولى لتتمكن من استقبال المدفوعات من عملائك
              </p>
              {addButtonVisible && (
                <Button 
                  onClick={() => {
                    setDialogOpen(true);
                    setAddButtonVisible(false);
                  }} 
                  size="lg"
                  className="btn-primary px-8"
                >
                  <Plus className="w-5 h-5 ml-2" />
                  إضافة محفظة جديدة
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <WalletFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingWallet(null);
            setAddButtonVisible(true);
          }
        }}
        wallet={editingWallet}
        onSuccess={(newWallet) => {
           console.log('onSuccess called with:', newWallet);
           console.log('editingWallet:', editingWallet);
           
           if (newWallet && !editingWallet) {
             console.log('Adding new wallet to list');
             // إضافة المحفظة الجديدة فوراً للقائمة
             setWallets(prevWallets => {
               const updated = [...prevWallets, newWallet];
               console.log('Updated wallets list:', updated);
               return updated;
             });
           } else {
             console.log('Refreshing wallets from Firebase');
             // في حالة التحديث، إعادة تحميل البيانات من Firebase
             fetchWallets();
           }
           setDialogOpen(false);
           setEditingWallet(null);
           setAddButtonVisible(true);
         }}
      />
    </div>
  );
}