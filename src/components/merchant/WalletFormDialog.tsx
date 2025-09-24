import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { useToast } from "@/hooks/use-toast";
import { merchantWalletService } from "@/integrations/firebase/services";
import { Loader2 } from "lucide-react";

interface Wallet {
  id?: string;
  provider: string;
  msisdn: string;
  label?: string;
  isActive: boolean;
  dailyLimit: number;
  monthlyLimit: number;
  transferLimit: number;
  withdrawLimit: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallet?: Wallet | null;
  onSuccess: (newWallet?: Wallet) => void;
}

export function WalletFormDialog({ open, onOpenChange, wallet, onSuccess }: Props) {
  const [formData, setFormData] = useState({
    provider: wallet?.provider || '',
    msisdn: wallet?.msisdn || '',
    dailyLimit: wallet?.dailyLimit || 0,
    monthlyLimit: wallet?.monthlyLimit || 0,
    transferLimit: wallet?.transferLimit || 200000,
    withdrawLimit: wallet?.withdrawLimit || 200000
  });
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const { user } = useFirebaseAuth();
  const { toast } = useToast();

  // دالة للتحقق من تطابق المزود مع البادئة
  const providerMatches = (msisdn: string, provider: string) => {
    const prefix = msisdn.slice(0, 3);
    return (
      (provider === 'vodafone_cash' && prefix === '010') ||
      (provider === 'orange_cash' && prefix === '012') ||
      (provider === 'etisalat_cash' && prefix === '011') ||
      (provider === 'instapay' && prefix === '015')
    );
  };

  // دالة لتحويل رموز الأخطاء إلى رسائل واضحة
  const mapErrorMessage = (code: string) => {
    switch (code) {
      case 'INVALID_MSISDN':
        return 'رقم المحفظة غير صالح.';
      case 'PROVIDER_MISMATCH':
        return 'المزوّد لا يطابق مقدمة الرقم.';
      case 'ALREADY_EXISTS':
        return 'المحفظة مضافة قبل كده.';
      case 'RLS_DENIED':
        return 'ليست لديك صلاحية لإضافة المحفظة.';
      default:
        return 'خطأ غير متوقع.';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // التحقق من صحة رقم الهاتف
    if (!/^01\d{9}$/.test(formData.msisdn)) {
      setValidationError("اكتب رقم 11 رقم يبدأ بـ 01.");
      return;
    }

    // التحقق من تطابق المزود مع البادئة
    if (!providerMatches(formData.msisdn, formData.provider)) {
      setValidationError("مقدم الخدمة لا يتطابق مع مقدمة الرقم.");
      return;
    }

    setLoading(true);

    try {
      const data = {
        ...formData,
        merchantUserId: user?.uid,
        isActive: true,
        provider: formData.provider as any
      };

      console.log('Saving wallet data:', data);

      if (wallet?.id) {
        await merchantWalletService.update(wallet.id, data);
        console.log('Wallet updated successfully');
        onSuccess();
      } else {
        // حفظ المحفظة مباشرة في Firebase
        console.log('Creating new wallet...');
        const walletId = await merchantWalletService.create(data);
        console.log('Wallet created with ID:', walletId);
        
        // إنشاء المحفظة النهائية مع الـ ID الحقيقي
        const finalWallet: Wallet = {
          id: walletId,
          ...data,
          dailyUsage: 0,
          monthlyUsage: 0
        };
        
        console.log('Final wallet object:', finalWallet);
        // إرسال المحفظة النهائية
        onSuccess(finalWallet);
      }

      toast({
        title: "تم إضافة المحفظة",
        description: `تم ${wallet?.id ? 'تحديث' : 'إضافة'} المحفظة بنجاح`
      });
      
      // إغلاق المودال
      onOpenChange(false);
      
    } catch (error: any) {
      console.error('Error saving wallet:', error);
      
      // معالجة الأخطاء حسب النوع
      let errorMessage = "حصل خطأ أثناء الإضافة";
      
      if (error.code) {
        errorMessage = mapErrorMessage(error.code);
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "خطأ",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {wallet?.id ? 'تعديل المحفظة' : 'إضافة محفظة جديدة'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="provider">المزود</Label>
            <Select
              value={formData.provider}
              onValueChange={(value) => setFormData({ ...formData, provider: value })}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر المزود" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vodafone_cash">Vodafone Cash</SelectItem>
                <SelectItem value="etisalat_cash">Etisalat Cash</SelectItem>
                <SelectItem value="orange_cash">Orange Cash</SelectItem>
                <SelectItem value="instapay">InstaPay</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="msisdn">رقم الهاتف</Label>
            <Input
              id="msisdn"
              placeholder="01xxxxxxxxx"
              value={formData.msisdn}
              onChange={(e) => setFormData({ ...formData, msisdn: e.target.value })}
              disabled={loading}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dailyLimit">الحد اليومي (ج.م)</Label>
              <Input
                id="dailyLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.dailyLimit}
                onChange={(e) => setFormData({ ...formData, dailyLimit: parseFloat(e.target.value) || 0 })}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="monthlyLimit">الحد الشهري (ج.م)</Label>
              <Input
                id="monthlyLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.monthlyLimit}
                onChange={(e) => setFormData({ ...formData, monthlyLimit: parseFloat(e.target.value) || 0 })}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="transferLimit">حد التحويل (ج.م)</Label>
              <Input
                id="transferLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.transferLimit}
                onChange={(e) => setFormData({ ...formData, transferLimit: parseFloat(e.target.value) || 200000 })}
                disabled={loading}
                placeholder="200000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="withdrawLimit">حد السحب (ج.م)</Label>
              <Input
                id="withdrawLimit"
                type="number"
                min="0"
                step="0.01"
                value={formData.withdrawLimit}
                onChange={(e) => setFormData({ ...formData, withdrawLimit: parseFloat(e.target.value) || 200000 })}
                disabled={loading}
                placeholder="200000"
              />
            </div>
          </div>

          {validationError && (
            <div className="text-red-600 text-sm mt-2">
              {validationError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  جارِ الإضافة…
                </>
              ) : (
                wallet?.id ? 'تحديث المحفظة' : 'إضافة المحفظة'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}