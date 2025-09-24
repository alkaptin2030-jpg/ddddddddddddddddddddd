import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { User, Store, Phone, MapPin, ArrowRight, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
// تم إزالة TrialOfferModal
import { profileService } from '@/integrations/firebase/services';

const UserAccountSetupPage = () => {
  const [searchParams] = useSearchParams();
  const userName = searchParams.get('user_name') || '';
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useFirebaseAuth();
  
  const [formData, setFormData] = useState({
    shopName: '',
    shopAddress: '',
    phoneNumber: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [accountSetupComplete, setAccountSetupComplete] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
  }, [user, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!formData.shopName.trim()) {
      setError('اسم المتجر مطلوب');
      return false;
    }
    if (!formData.phoneNumber.trim()) {
      setError('رقم الهاتف مطلوب');
      return false;
    }
    if (!formData.shopAddress.trim()) {
      setError('عنوان المتجر مطلوب');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    
    try {
      // إنشاء profile للتاجر مع بيانات المتجر
      if (user) {
        await profileService.create({
          id: user.uid,
          name: userName,
          email: user.email || '',
          role: 'merchant',
          shopName: formData.shopName,
          shopAddress: formData.shopAddress,
          phoneNumber: formData.phoneNumber,
          description: formData.description,
          approved: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          // حقول التجربة المجانية
          trialStarted: false,
          trialStartDate: null,
          trialEndDate: null,
          trialExpired: false
        });
      }
      
      toast({
        title: "تم إعداد الحساب بنجاح",
        description: `مرحباً ${userName}! تم إعداد متجرك "${formData.shopName}" بنجاح`,
      });
      
      // إظهار نافذة التجربة المجانية بدلاً من التوجيه المباشر
      setAccountSetupComplete(true);
      setShowTrialModal(true);
      
    } catch (error: any) {
      console.error('Account setup error:', error);
      setError('حدث خطأ أثناء إعداد الحساب');
      toast({
        title: "خطأ في إعداد الحساب",
        description: "حدث خطأ أثناء إعداد الحساب، يرجى المحاولة مرة أخرى",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrial = async () => {
    // تم إزالة منطق التجربة المجانية
    setShowTrialModal(false);
    navigate('/user/login');
  };

  const handleSkipTrial = () => {
    setShowTrialModal(false);
    navigate('/pending-approval');
  };

  if (!user) {
    return null; // سيتم التوجيه إلى صفحة المصادقة
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8 fade-in-up">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-4 shadow-lg">
            <Store className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">مرحباً {userName}!</h1>
          <p className="text-gray-600">دعنا نقوم بإعداد حساب متجرك</p>
        </div>

        {/* Setup Form */}
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm card-glow fade-in-up">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
              <User className="h-6 w-6 text-blue-600" />
              إعداد حساب التاجر
            </CardTitle>
            <p className="text-gray-600 text-sm mt-2">
              أدخل بيانات متجرك لإكمال إعداد الحساب
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {error && (
              <Alert variant="destructive" className="fade-in-up">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Shop Name */}
              <div className="space-y-2 fade-in-up">
                <Label htmlFor="shopName" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Store className="h-4 w-4 text-blue-600" />
                  اسم المتجر
                </Label>
                <Input
                  id="shopName"
                  name="shopName"
                  type="text"
                  placeholder="أدخل اسم متجرك"
                  value={formData.shopName}
                  onChange={handleInputChange}
                  required
                  className="h-12 transition-all duration-300 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Phone Number */}
              <div className="space-y-2 fade-in-up">
                <Label htmlFor="phoneNumber" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Phone className="h-4 w-4 text-blue-600" />
                  رقم الهاتف
                </Label>
                <Input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  placeholder="أدخل رقم هاتف المتجر"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  required
                  className="h-12 transition-all duration-300 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Shop Address */}
              <div className="space-y-2 fade-in-up">
                <Label htmlFor="shopAddress" className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  عنوان المتجر
                </Label>
                <Input
                  id="shopAddress"
                  name="shopAddress"
                  type="text"
                  placeholder="أدخل عنوان المتجر"
                  value={formData.shopAddress}
                  onChange={handleInputChange}
                  required
                  className="h-12 transition-all duration-300 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Description */}
              <div className="space-y-2 fade-in-up">
                <Label htmlFor="description" className="text-sm font-medium text-gray-700">
                  وصف المتجر (اختياري)
                </Label>
                <textarea
                  id="description"
                  name="description"
                  placeholder="أدخل وصفاً مختصراً عن متجرك"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                />
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium transition-all duration-300 btn-bounce hover-glow fade-in-up"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    جاري إعداد الحساب...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    إكمال إعداد الحساب
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </Button>
            </form>

            {/* Info */}
            <div className="text-center pt-4 border-t border-gray-200 fade-in-up">
              <p className="text-sm text-gray-600">
                بعد إكمال الإعداد، ستتمكن من الوصول إلى لوحة تحكم التاجر وإدارة متجرك
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 fade-in-up">
          <p className="text-xs text-gray-500">
            © 2024 كاشي لينك. جميع الحقوق محفوظة.
          </p>
        </div>
      </div>

      {/* تم إزالة TrialOfferModal */}
    </div>
  );
};

export default UserAccountSetupPage;