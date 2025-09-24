import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Eye, EyeOff, AlertCircle, Settings } from 'lucide-react';
import { SecurityService } from '@/utils/securityService';
import { useToast } from '@/hooks/use-toast';

interface ChangePinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
}

export function ChangePinDialog({ open, onOpenChange, userId }: ChangePinDialogProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const hasExistingPin = SecurityService.hasSecretPin(userId);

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
      if (hasExistingPin) {
        if (!currentPin) {
          setError('يرجى إدخال الرقم السري الحالي');
          setIsLoading(false);
          return;
        }

        if (!SecurityService.verifySecretPin(currentPin, userId)) {
          setError('الرقم السري الحالي غير صحيح');
          setIsLoading(false);
          return;
        }
      }

      // حفظ الرقم السري الجديد
      SecurityService.setSecretPin(newPin, userId);

      // إظهار رسالة نجاح
      toast({
        title: hasExistingPin ? "تم تغيير الرقم السري" : "تم تعيين الرقم السري",
        description: hasExistingPin 
          ? "تم تغيير الرقم السري بنجاح" 
          : "تم تعيين الرقم السري بنجاح",
      });

      // إغلاق النافذة وإعادة تعيين الحقول
      handleClose();
    } catch (error) {
      setError('حدث خطأ أثناء حفظ الرقم السري');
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
            <Settings className="h-5 w-5" />
            {hasExistingPin ? "تغيير الرقم السري" : "تعيين الرقم السري"}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-muted-foreground text-right">
            {hasExistingPin 
              ? "أدخل الرقم السري الحالي والرقم السري الجديد لتغييره"
              : "أدخل الرقم السري الجديد الذي تريد استخدامه في عمليات التعديل"
            }
          </div>

          {/* الرقم السري الحالي (إذا كان موجوداً) */}
          {hasExistingPin && (
            <div className="space-y-2">
              <Label htmlFor="currentPin" className="text-right block">
                الرقم السري الحالي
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
              الرقم السري الجديد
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
              className="flex-1"
            >
              <Lock className="h-4 w-4 mr-2" />
              {isLoading ? "جاري الحفظ..." : (hasExistingPin ? "تغيير الرقم السري" : "تعيين الرقم السري")}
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
      </DialogContent>
    </Dialog>
  );
}