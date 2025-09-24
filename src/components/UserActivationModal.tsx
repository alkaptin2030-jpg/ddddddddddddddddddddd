import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, Shield, Clock, Gift } from 'lucide-react';
import { FreeTrialService } from '@/utils/freeTrialService';
import { useAuth } from '@/contexts/AuthContext';

interface UserActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrialStarted?: () => void;
}

const UserActivationModal: React.FC<UserActivationModalProps> = ({ isOpen, onClose, onTrialStarted }) => {
  const { user } = useAuth();
  const [isStartingTrial, setIsStartingTrial] = useState(false);
  const [hasUsedTrial, setHasUsedTrial] = useState(false);
  const [trialMessage, setTrialMessage] = useState('');

  useEffect(() => {
    const checkTrialStatus = async () => {
      if (user?.uid) {
        const trialData = await FreeTrialService.getTrialData(user.uid);
        setHasUsedTrial(trialData.hasUsedFreeTrial);
      }
    };

    if (isOpen) {
      checkTrialStatus();
    }
  }, [isOpen, user]);

  const handleStartFreeTrial = async () => {
    if (!user?.uid) return;

    setIsStartingTrial(true);
    try {
      const result = await FreeTrialService.startFreeTrial(user.uid);
      
      if (result.success) {
        // الانتقال المباشر دون تأخير أو رسائل
        onTrialStarted?.();
        onClose();
      } else {
        setTrialMessage(result.message);
      }
    } catch (error) {
      setTrialMessage('حدث خطأ أثناء تفعيل التجربة المجانية');
    } finally {
      setIsStartingTrial(false);
    }
  };

  return (
    <>
      {/* طبقة ضبابية خفيفة وشفافة */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40"
          style={{ 
            background: 'rgba(0, 0, 0, 0.15)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            pointerEvents: 'auto'
          }}
        />
      )}
      
      {/* الرسالة المنبثقة */}
      <Dialog open={isOpen} onOpenChange={() => {}}>
        <DialogContent 
          className="sm:max-w-lg z-50 border-0 shadow-2xl"
          style={{ 
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'auto',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 250, 252, 0.95) 100%)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.3)'
          }}
        >
          <DialogHeader className="text-center pb-2">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div 
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    filter: 'blur(8px)',
                    opacity: 0.3
                  }}
                />
                <div className="relative bg-gradient-to-br from-orange-400 to-orange-600 p-4 rounded-full">
                  <Shield className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent text-center">
              تفعيل الحساب مطلوب
            </DialogTitle>
          </DialogHeader>
          
          <div className="text-center py-6 px-2">
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 mb-6 border border-orange-100">
              <p className="text-gray-700 text-lg leading-relaxed font-medium">
                حسابك في انتظار التفعيل من قبل المسؤول
              </p>
              <p className="text-gray-600 text-base mt-3 leading-relaxed">
                يرجى التواصل مع مسؤول الموقع لتفعيل حسابك والبدء في استخدام جميع الميزات المتاحة
              </p>
            </div>
            
            {!hasUsedTrial && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 mb-4 border border-green-200">
                <div className="flex items-center justify-center mb-2">
                  <Gift className="h-5 w-5 text-green-600 ml-2" />
                  <span className="text-green-700 font-semibold">تجربة مجانية لمدة 3 أيام</span>
                </div>
                <p className="text-green-600 text-sm text-center">
                  احصل على وصول كامل لجميع الميزات لمدة 3 أيام مجاناً
                </p>
              </div>
            )}

            {trialMessage && (
              <div className={`rounded-xl p-4 mb-4 text-center ${
                trialMessage.includes('تم تفعيل') 
                  ? 'bg-green-50 border border-green-200 text-green-700' 
                  : 'bg-red-50 border border-red-200 text-red-700'
              }`}>
                <p className="font-medium">{trialMessage}</p>
              </div>
            )}
            
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 mb-4">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              </div>
              <span className="mr-2">في انتظار التفعيل</span>
            </div>
          </div>
          
          <div className="flex flex-col space-y-3 pb-2">
            {!hasUsedTrial && !trialMessage.includes('تم تفعيل') && (
              <Button 
                onClick={handleStartFreeTrial}
                disabled={isStartingTrial}
                className="relative bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 text-white px-10 py-4 rounded-2xl font-bold text-xl shadow-2xl hover:shadow-3xl transition-all duration-500 transform hover:scale-110 hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden group"
                style={{
                  boxShadow: '0 15px 35px rgba(99, 102, 241, 0.4), 0 5px 15px rgba(0, 0, 0, 0.1)'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute -top-1 -left-1 w-3 h-3 bg-yellow-400 rounded-full animate-ping"></div>
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                {isStartingTrial ? (
                  <div className="flex items-center relative z-10">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white ml-3"></div>
                    <span className="bg-gradient-to-r from-white to-gray-100 bg-clip-text text-transparent">جاري التفعيل...</span>
                  </div>
                ) : (
                  <div className="flex items-center relative z-10">
                    <Gift className="h-6 w-6 ml-3 animate-bounce" />
                    <span className="bg-gradient-to-r from-white to-gray-100 bg-clip-text text-transparent">🎉 ابدأ التجربة المجانية</span>
                  </div>
                )}
              </Button>
            )}
            
            <Button 
              onClick={onClose}
              variant="outline"
              className="border-2 border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-800 px-10 py-3 rounded-xl font-semibold text-lg transition-all duration-300 transform hover:scale-105"
            >
              {hasUsedTrial ? 'فهمت' : 'إغلاق'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default UserActivationModal;