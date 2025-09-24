import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Save, User, Crown, Calendar, Clock, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import AvatarSelector from '@/components/AvatarSelector';
import { formatDate, getDaysRemaining, getPlanDisplayName, getSubscriptionStatusColor } from '@/utils/subscriptionService';

const ProfileSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, updateUserProfile, updateAvatarId, refreshProfile, userSubscription, isSubscriptionActive, checkSubscriptionStatus } = useFirebaseAuth();
  
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || '',
    phone: profile?.phone || '',
    avatarId: profile?.avatarId || ''
  });
  
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // تحديث بيانات الاشتراك عند تحميل الصفحة
  useEffect(() => {
    const refreshSubscriptionData = async () => {
      try {
        await checkSubscriptionStatus();
        console.log('تم تحديث بيانات الاشتراك عند تحميل صفحة البروفايل');
      } catch (error) {
        console.error('خطأ في تحديث بيانات الاشتراك:', error);
      }
    };

    refreshSubscriptionData();
  }, [checkSubscriptionStatus]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAvatarSelect = (avatarId: string) => {
    setFormData(prev => ({
      ...prev,
      avatarId
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // تحديث البيانات الأساسية
      await updateUserProfile({
        fullName: formData.fullName,
        phone: formData.phone
      });

      // تحديث صورة البروفيل إذا تم تغييرها
      if (formData.avatarId !== profile?.avatarId) {
        await updateAvatarId(formData.avatarId);
      }

      // إعادة تحميل بيانات البروفيل لضمان التحديث
      await refreshProfile();

      toast({
        title: "تم التحديث بنجاح",
        description: "تم حفظ إعدادات البروفيل بنجاح",
      });

      // تأخير قصير لضمان ظهور التحديث قبل العودة
      setTimeout(() => {
        navigate(-1);
      }, 500);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "خطأ في التحديث",
        description: "حدث خطأ أثناء حفظ الإعدادات",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshSubscription = async () => {
    setIsRefreshing(true);
    try {
      // تحديث البروفايل وبيانات الاشتراك معاً
      await refreshProfile();
      await checkSubscriptionStatus();
      
      console.log('تم تحديث بيانات الاشتراك يدوياً:', {
        userSubscription,
        isSubscriptionActive
      });
      
      toast({
        title: "تم تحديث بيانات الاشتراك",
        description: "تم تحديث معلومات اشتراكك بنجاح",
      });
    } catch (error) {
      console.error('Error refreshing subscription:', error);
      toast({
        title: "خطأ في التحديث",
        description: "حدث خطأ أثناء تحديث بيانات الاشتراك",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            العودة
          </Button>
          <h1 className="text-2xl font-bold text-gray-800">إعدادات البروفيل</h1>
        </div>

        {/* Profile Settings Card */}
        <Card className="shadow-lg mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              تحديث بيانات البروفيل
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Avatar Selection */}
              <div className="space-y-2">
                <Label>صورة البروفيل</Label>
                <div className="flex justify-center">
                  <AvatarSelector
                    selectedAvatarId={formData.avatarId}
                    onAvatarSelect={handleAvatarSelect}
                  />
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-2">
                <Label htmlFor="fullName">الاسم الكامل</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="أدخل اسمك الكامل"
                  className="text-right"
                />
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="أدخل رقم هاتفك"
                  className="text-right"
                />
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium transition-all duration-300"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    جاري الحفظ...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Save className="h-4 w-4" />
                    حفظ التغييرات
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Subscription Information Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-500" />
                معلومات الاشتراك
              </div>
              <Button
                onClick={handleRefreshSubscription}
                disabled={isRefreshing}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'جاري التحديث...' : 'تحديث'}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Subscription Status */}
            {isSubscriptionActive && userSubscription ? (
              <div>
                <div className="p-6 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Crown className="h-6 w-6 text-green-500" />
                      <h3 className="text-lg font-semibold text-gray-800">حالة الاشتراك</h3>
                    </div>
                    <div className="flex items-center gap-2 bg-green-100 px-3 py-1 rounded-full">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-green-700 font-medium text-sm">نشط</span>
                    </div>
                  </div>
                  
                  {/* Plan Type Display */}
                  <div className="mb-4 p-4 bg-white/70 rounded-lg border border-green-100">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 font-medium">نوع الباقة:</span>
                      <span className={`font-bold text-lg ${getSubscriptionStatusColor(userSubscription)}`}>
                        {getPlanDisplayName(userSubscription.planType)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-lg font-medium text-gray-700 leading-relaxed">
                    {userSubscription.planType === 'monthly' && (
                      <p>
                        اشتراكك الشهري يبدأ يوم <span className="font-bold text-green-600">{formatDate(userSubscription.startDate)}</span> وينتهي يوم <span className="font-bold text-green-600">{formatDate(userSubscription.endDate)}</span>
                      </p>
                    )}
                    
                    {userSubscription.planType === 'yearly' && (
                      <p>
                        اشتراكك السنوي يبدأ يوم <span className="font-bold text-green-600">{formatDate(userSubscription.startDate)}</span> وينتهي يوم <span className="font-bold text-green-600">{formatDate(userSubscription.endDate)}</span>
                      </p>
                    )}
                    
                    {userSubscription.planType === 'lifetime' && (
                      <p className="text-yellow-600 font-bold">
                        🎉 اشتراكك مدى الحياة - لا ينتهي أبداً
                      </p>
                    )}
                  </div>

                  {/* Additional Info for Active Subscriptions */}
                  {isSubscriptionActive && userSubscription.planType !== 'lifetime' && (
                    <div className="mt-4 p-3 bg-white/50 rounded-lg border border-green-100">
                      <p className="text-sm text-gray-600">
                        متبقي <span className="font-semibold text-green-600">{getDaysRemaining(userSubscription)}</span> يوم على انتهاء الاشتراك
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="p-6 rounded-lg bg-gradient-to-r from-red-50 to-orange-50 border border-red-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Crown className="h-6 w-6 text-red-500" />
                      <h3 className="text-lg font-semibold text-gray-800">حالة الاشتراك</h3>
                    </div>
                    <div className="flex items-center gap-2 bg-red-100 px-3 py-1 rounded-full">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <span className="text-red-700 font-medium text-sm">غير نشط</span>
                    </div>
                  </div>
                  
                  <div className="mb-4 p-4 bg-white/70 rounded-lg border border-red-100">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 font-medium">نوع الباقة:</span>
                      <span className="font-bold text-lg text-gray-500">
                        لا يوجد اشتراك
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-gray-600 text-lg font-medium">لا يوجد اشتراك مفعل</p>
                  <p className="text-gray-500 text-sm mt-2">تواصل مع الإدارة لتفعيل اشتراكك</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfileSettingsPage;