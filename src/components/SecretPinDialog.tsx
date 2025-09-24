import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { SecurityService } from '@/utils/securityService';

interface SecretPinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  title: string;
  description: string;
  userId?: string;
}

export function SecretPinDialog({ 
  open, 
  onOpenChange, 
  onSuccess, 
  title, 
  description,
  userId 
}: SecretPinDialogProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const hasSecretPin = SecurityService.hasSecretPin(userId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (hasSecretPin) {
        // التحقق من الرقم السري الموجود
        if (SecurityService.verifySecretPin(pin, userId)) {
          onSuccess();
          onOpenChange(false);
          setPin('');
        } else {
          setError('الرقم السري غير صحيح');
        }
      } else {
        // إنشاء رقم سري جديد
        if (pin.length < 4) {
          setError('الرقم السري يجب أن يكون 4 أرقام على الأقل');
          return;
        }
        
        if (pin !== confirmPin) {
          setError('الرقم السري وتأكيده غير متطابقين');
          return;
        }

        SecurityService.setSecretPin(pin, userId);
        onSuccess();
        onOpenChange(false);
        setPin('');
        setConfirmPin('');
      }
    } catch (error) {
      setError('حدث خطأ، يرجى المحاولة مرة أخرى');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPin('');
    setConfirmPin('');
    setError('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-center justify-center">
            <Lock className="h-5 w-5 text-red-600" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="text-center text-sm text-gray-600 mb-4">
          {description}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pin">
              {hasSecretPin ? 'أدخل الرقم السري' : 'إنشاء رقم سري جديد'}
            </Label>
            <div className="relative">
              <Input
                id="pin"
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="أدخل الرقم السري"
                className="pr-10"
                required
                minLength={4}
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {!hasSecretPin && (
            <div className="space-y-2">
              <Label htmlFor="confirmPin">تأكيد الرقم السري</Label>
              <div className="relative">
                <Input
                  id="confirmPin"
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="أعد إدخال الرقم السري"
                  className="pr-10"
                  required
                  minLength={4}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1"
              disabled={isLoading}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-red-600 hover:bg-red-700"
              disabled={isLoading}
            >
              {isLoading ? 'جاري التحقق...' : hasSecretPin ? 'تأكيد' : 'حفظ الرقم السري'}
            </Button>
          </div>
        </form>

        {!hasSecretPin && (
          <div className="text-xs text-gray-500 text-center mt-2">
            ⚠️ احفظ هذا الرقم السري جيداً، ستحتاجه لتصفير المعاملات
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}