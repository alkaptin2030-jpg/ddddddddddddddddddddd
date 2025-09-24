import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFirebaseAuth } from '../../contexts/FirebaseAuthContext';
import { Clock, AlertCircle, Shield, CheckCircle, Gift } from 'lucide-react';
// تم إزالة trialService
import { toast } from 'sonner';

export default function PendingApprovalPage() {
  const { user, signOut } = useFirebaseAuth();
  const navigate = useNavigate();
  const [isActivatingTrial, setIsActivatingTrial] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleActivateTrial = async () => {
    // تم إزالة منطق التجربة المجانية
    toast.error('التجربة المجانية غير متاحة حالياً');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-yellow-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="h-12 w-12 bg-gradient-to-r from-orange-500 to-yellow-500 rounded-full flex items-center justify-center">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-gray-800">
            في انتظار الموافقة
          </CardTitle>
          <p className="text-muted-foreground mt-2">
            حسابك قيد المراجعة من قبل الإدارة
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status Info */}
          <div className="space-y-4">
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-orange-800 mb-1">
                    حالة الحساب: في انتظار الموافقة
                  </h3>
                  <p className="text-sm text-orange-700">
                    تم إنشاء حسابك بنجاح ولكنه يحتاج إلى موافقة من الإدارة قبل أن تتمكن من الوصول إلى لوحة التحكم.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-800 mb-1">
                    معلومات الحساب
                  </h3>
                  <p className="text-sm text-blue-700 mb-2">
                    البريد الإلكتروني: {user?.email}
                  </p>
                  <p className="text-sm text-blue-700">
                    تاريخ التسجيل: {new Date().toLocaleDateString('ar-EG')}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Gift className="h-6 w-6 text-green-600 mt-0.5" />
                <div className="space-y-3 flex-1">
                  <h3 className="font-medium text-green-800">
                    🎉 تجربة مجانية لمدة 7 أيام!
                  </h3>
                  <p className="text-sm text-green-700 leading-relaxed">
                    لا تنتظر الموافقة! ابدأ فوراً بتجربة مجانية لمدة 7 أيام كاملة مع الوصول إلى جميع الميزات.
                  </p>
                  <ul className="text-xs text-green-600 space-y-1">
                    <li>• إدارة المحافظ والمعاملات</li>
                    <li>• تقارير مفصلة</li>
                    <li>• دعم فني كامل</li>
                    <li>• جميع الميزات المتقدمة</li>
                  </ul>
                  <Button 
                    onClick={handleActivateTrial}
                    disabled={isActivatingTrial}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg mt-3"
                  >
                    {isActivatingTrial ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>جاري التفعيل...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <Gift className="w-4 h-4" />
                        <span>ابدأ التجربة المجانية الآن</span>
                      </div>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-800 mb-1">
                    أو انتظر الموافقة الكاملة
                  </h3>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• سيتم مراجعة حسابك من قبل فريق الإدارة</li>
                    <li>• ستتلقى إشعاراً عند الموافقة على حسابك</li>
                    <li>• يمكنك تسجيل الدخول مرة أخرى بعد الموافقة</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button 
              onClick={() => window.location.reload()}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              تحديث الصفحة
            </Button>
            
            <Button 
              variant="outline"
              onClick={handleSignOut}
              className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              تسجيل الخروج
            </Button>
          </div>

          {/* Contact Info */}
          <div className="text-center pt-4 border-t border-gray-200">
            <p className="text-xs text-muted-foreground mb-2">
              هل تحتاج مساعدة؟
            </p>
            <p className="text-xs text-muted-foreground">
              تواصل مع الدعم الفني للحصول على المساعدة
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}