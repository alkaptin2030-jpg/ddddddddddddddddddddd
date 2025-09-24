import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Eye, EyeOff, AlertCircle, Wallet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChangeWalletTotalPinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
}

export function ChangeWalletTotalPinDialog({ open, onOpenChange, userId }: ChangeWalletTotalPinDialogProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const WALLET_TOTAL_PIN_KEY = userId ? `wallet_total_pin_${userId}` : 'wallet_total_pin';
  
  const hasExistingPin = () => {
    return localStorage.getItem(WALLET_TOTAL_PIN_KEY) !== null;
  };

  const verifyCurrentPin = (pin: string) => {
    const savedPin = localStorage.getItem(WALLET_TOTAL_PIN_KEY);
    if (!savedPin) return false;
    
    try {
      const decodedPin = atob(savedPin);
      return decodedPin === pin;
    } catch {
      return false;
    }
  };

  const saveNewPin = (pin: string) => {
    const encodedPin = btoa(pin);
    localStorage.setItem(WALLET_TOTAL_PIN_KEY, encodedPin);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // التحقق من صحة البيانات المدخلة
      if (!newPin || newPin.length < 4) {
        setError('يجب أن يكون الرقم السري 4 أرقام على الأقل');
        setIsLoading(false);
        return;
      }

      if (newPin !== confirmPin) {
        setError('الرقم السري الجديد وتأكيده غير متطابقين');
        setIsLoading(false);
        return;
      }

      // إذا كان هناك رقم سري موجود، يجب التحقق منه أولاً
      if (hasExistingPin()) {
        if (!currentPin) {
          setError('يرجى إدخال الرقم السري الحالي لإجمالي المحفظة');
          setIsLoading(false);
          return;
        }

        if (!verifyCurrentPin(currentPin)) {
          setError('الرقم السري الحالي لإجمالي المحفظة غير صحيح');
          setIsLoading(false);
          return;
        }
      }

      // حفظ الرقم السري الجديد
      saveNewPin(newPin);

      // إظهار رسالة نجاح
      toast({
        title: hasExistingPin() ? "تم تغيير رقم إجمالي المحفظة" : "تم تعيين رقم إجمالي المحفظة",
        description: hasExistingPin() 
          ? "تم تغيير الرقم السري لإجمالي المحفظة بنجاح" 
          : "تم تعيين الرقم السري لإجمالي المحفظة بنجاح",
      });

      // إغلاق النافذة وإعادة تعيين الحقول
      handleClose();
    } catch (error) {
      setError('حدث خطأ أثناء حفظ الرقم السري لإجمالي المحفظة');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setError('');
    setShowCurrentPin(false);
    setShowNewPin(false);
    setShowConfirmPin(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-right">
            <Wallet className="h-5 w-5 text-blue-600" />
            {hasExistingPin() ? "تغيير رقم إجمالي المحفظة" : "تعيين رقم إجمالي المحفظة"}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-muted-foreground text-right">
            {hasExistingPin() 
              ? "أدخل الرقم السري الحالي والرقم السري الجديد لإجمالي المحفظة"
              : "أدخل الرقم السري الجديد الذي تريد استخدامه لحماية إجمالي المحفظة"
            }
          </div>

          {/* الرقم السري الحالي (إذا كان موجوداً) */}
          {hasExistingPin() && (
            <div className="space-y-2">
              <Label htmlFor="currentPin" className="text-right block">
                الرقم السري الحالي لإجمالي المحفظة
              </Label>
              <div className="relative">
                <Input
                  id="currentPin"
                  type={showCurrentPin ? "text" : "password"}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="أدخل الرقم السري الحالي"
                  className="pr-10"
                  dir="ltr"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute left-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowCurrentPin(!showCurrentPin)}
                >
                  {showCurrentPin ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* الرقم السري الجديد */}
          <div className="space-y-2">
            <Label htmlFor="newPin" className="text-right block">
              الرقم السري الجديد لإجمالي المحفظة
            </Label>
            <div className="relative">
              <Input
                id="newPin"
                type={showNewPin ? "text" : "password"}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="أدخل الرقم السري الجديد"
                className="pr-10"
                dir="ltr"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute left-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowNewPin(!showNewPin)}
              >
                {showNewPin ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* تأكيد الرقم السري الجديد */}
          <div className="space-y-2">
            <Label htmlFor="confirmPin" className="text-right block">
              تأكيد الرقم السري الجديد
            </Label>
            <div className="relative">
              <Input
                id="confirmPin"
                type={showConfirmPin ? "text" : "password"}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="أعد إدخال الرقم السري الجديد"
                className="pr-10"
                dir="ltr"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute left-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowConfirmPin(!showConfirmPin)}
              >
                {showConfirmPin ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* رسالة الخطأ */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {/* أزرار التحكم */}
          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Lock className="h-4 w-4 mr-2" />
              {isLoading ? "جاري الحفظ..." : (hasExistingPin() ? "تغيير رقم إجمالي المحفظة" : "تعيين رقم إجمالي المحفظة")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              إلغاء
            </Button>
          </div>
        </form>

        <div className="text-xs text-gray-500 text-center mt-2">
          💼 هذا الرقم السري خاص بحماية إجمالي المحفظة فقط
        </div>
      </DialogContent>
    </Dialog>
  );
}