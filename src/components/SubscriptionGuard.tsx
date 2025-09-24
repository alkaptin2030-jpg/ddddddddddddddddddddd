import React from 'react';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, Crown } from 'lucide-react';

interface SubscriptionGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const SubscriptionGuard: React.FC<SubscriptionGuardProps> = ({ 
  children, 
  fallback 
}) => {
  const { isSubscriptionActive, userSubscription, loading } = useFirebaseAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isSubscriptionActive) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-orange-600" />
            </div>
            <CardTitle className="text-xl font-bold text-gray-900">
              اشتراك غير مفعل
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-gray-600">
              يجب تفعيل اشتراكك للوصول إلى هذه الميزة
            </p>
            
            {userSubscription?.subscription && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="w-5 h-5 text-gray-500 mr-2" />
                  <span className="text-sm text-gray-600">
                    خطة: {userSubscription.subscription.plan === 'monthly' ? 'شهرية' : 
                           userSubscription.subscription.plan === 'yearly' ? 'سنوية' : 'مدى الحياة'}
                  </span>
                </div>
                {userSubscription.subscription.endDate && (
                  <p className="text-sm text-red-600">
                    انتهت في: {new Date(userSubscription.subscription.endDate.seconds * 1000).toLocaleDateString('ar-EG')}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Button 
                onClick={() => window.location.reload()} 
                className="w-full"
                variant="outline"
              >
                تحديث الصفحة
              </Button>
              <Button 
                onClick={() => window.location.href = '/contact'} 
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                تواصل مع الدعم
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

// مكون لعرض معلومات الاشتراك
export const SubscriptionInfo: React.FC = () => {
  const { userSubscription, isSubscriptionActive } = useFirebaseAuth();

  if (!userSubscription?.subscription) {
    return null;
  }

  const { subscription } = userSubscription;
  const isLifetime = subscription.plan === 'lifetime';
  
  return (
    <div className="bg-white border rounded-lg p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className={`w-3 h-3 rounded-full ${isSubscriptionActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <div>
            <h3 className="font-medium text-gray-900">
              {subscription.plan === 'monthly' ? 'اشتراك شهري' : 
               subscription.plan === 'yearly' ? 'اشتراك سنوي' : 'اشتراك مدى الحياة'}
            </h3>
            <p className="text-sm text-gray-600">
              {isSubscriptionActive ? 'مفعل' : 'منتهي الصلاحية'}
            </p>
          </div>
        </div>
        
        {isLifetime && (
          <Crown className="w-6 h-6 text-yellow-500" />
        )}
      </div>
      
      {!isLifetime && subscription.endDate && (
        <div className="mt-3 text-sm text-gray-600">
          <p>
            ينتهي في: {new Date(subscription.endDate.seconds * 1000).toLocaleDateString('ar-EG')}
          </p>
          {isSubscriptionActive && (
            <p className="text-green-600">
              متبقي: {Math.ceil((subscription.endDate.seconds * 1000 - Date.now()) / (1000 * 60 * 60 * 24))} يوم
            </p>
          )}
        </div>
      )}
    </div>
  );
};