import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Crown, 
  Star, 
  Zap, 
  Sparkles, 
  ArrowLeft,
  Calendar,
  Infinity,
  Clock,
  MessageCircle
} from 'lucide-react';
import { useWhatsAppSettings, createWhatsAppLink as createWhatsAppLinkUtil } from '../utils/whatsappService';

const SubscriptionsPage: React.FC = () => {
  const { settings } = useWhatsAppSettings();
  
  // دالة لإنشاء رابط الواتساب مع رسالة مخصصة
  const createWhatsAppLink = (planName: string, price: string, features: string[]) => {
    if (!settings) return '#';
    
    const message = `مرحباً! أريد الاشتراك في باقة ${planName} بسعر ${price}

المميزات المشمولة:
${features.map(feature => `✅ ${feature}`).join('\n')}

أرجو التواصل معي لإتمام عملية الاشتراك.`;
    
    return createWhatsAppLinkUtil(settings.phoneNumber, message);
  };
  const plans = [
    {
      id: 'monthly',
      name: 'الباقة الشهرية',
      price: '100 جنيه',
      period: 'شهرياً',
      description: 'مثالية للمبتدئين والتجار الصغار',
      icon: Calendar,
      color: 'from-blue-500 to-cyan-500',
      popular: false,
      features: [
        'إدارة محافظ متعددة',
        'تتبع المعاملات اليومية',
        'تقارير شهرية',
        'دعم فني أساسي',
        'واجهة سهلة الاستخدام'
      ]
    },
    {
      id: 'yearly',
      name: 'الباقة السنوية',
      price: '700 جنيه',
      period: 'سنوياً',
      description: 'الأفضل للتجار المحترفين - وفر 42%',
      icon: Star,
      color: 'from-purple-500 to-pink-500',
      popular: true,
      features: [
        'إدارة محافظ متعددة',
        'تتبع المعاملات المتقدم',
        'تقارير تفصيلية',
        'دعم فني متقدم',
        'تحليلات مالية',
        'نسخ احتياطية تلقائية'
      ]
    },
    {
      id: 'lifetime',
      name: 'الباقة مدى الحياة',
      price: '3500 جنيه',
      period: 'دفعة واحدة',
      description: 'استثمار واحد لحياة كاملة من الخدمات',
      icon: Crown,
      color: 'from-yellow-500 to-orange-500',
      popular: false,
      features: [
        'جميع مميزات الباقة السنوية',
        'محافظ غير محدودة',
        'دعم فني مدى الحياة',
        'تحديثات مجانية مدى الحياة',
        'أولوية في الدعم الفني',
        'مميزات حصرية جديدة'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors">
              <ArrowLeft className="h-5 w-5" />
              <span className="font-medium">العودة للصفحة الرئيسية</span>
            </Link>
            <div className="text-2xl font-bold gradient-hero bg-clip-text text-transparent">
              CashyLink
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center relative">
        {/* Background Animation */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-32 h-32 bg-blue-200 rounded-full blur-3xl opacity-30 animate-pulse"></div>
          <div className="absolute top-40 right-20 w-40 h-40 bg-purple-200 rounded-full blur-3xl opacity-30 animate-pulse" style={{animationDelay: '1s'}}></div>
          <div className="absolute bottom-20 left-1/3 w-36 h-36 bg-pink-200 rounded-full blur-3xl opacity-30 animate-pulse" style={{animationDelay: '2s'}}></div>
        </div>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-6 py-3 rounded-full text-sm font-medium mb-8 animate-fade-in-up">
            <Sparkles className="h-5 w-5" />
            اختر الباقة المناسبة لك
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-8 gradient-hero bg-clip-text text-transparent animate-fade-in-up" style={{animationDelay: '0.2s'}}>
            باقات الاشتراك
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto leading-relaxed animate-fade-in-up" style={{animationDelay: '0.4s'}}>
            اختر الباقة التي تناسب احتياجاتك وابدأ رحلتك مع CashyLink اليوم
          </p>

          {/* Trust Indicators */}
          <div className="flex flex-wrap justify-center items-center gap-8 text-muted-foreground animate-fade-in-up" style={{animationDelay: '0.6s'}}>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span>ضمان استرداد المال</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span>إلغاء في أي وقت</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span>دعم فني متميز</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="container mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {plans.map((plan, index) => {
            const IconComponent = plan.icon;
            return (
              <Card 
                key={plan.id} 
                className={`relative overflow-hidden transform hover:scale-105 transition-all duration-500 ${
                  plan.popular ? 'ring-2 ring-primary shadow-2xl' : 'shadow-xl hover:shadow-2xl'
                } animate-fade-in-up`}
                style={{animationDelay: `${index * 0.2}s`}}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-0 right-0">
                    <div className="bg-gradient-to-r from-primary to-purple-600 text-white text-center py-2 text-sm font-bold">
                      الأكثر شعبية ⭐
                    </div>
                  </div>
                )}

                <CardHeader className={`bg-gradient-to-br ${plan.color} text-white relative ${plan.popular ? 'pt-12' : 'pt-8'}`}>
                  <div className="absolute top-4 right-4">
                    <IconComponent className="h-8 w-8 text-white/80" />
                  </div>
                  
                  <CardTitle className="text-2xl font-bold mb-2">{plan.name}</CardTitle>
                  <CardDescription className="text-white/90 text-base">
                    {plan.description}
                  </CardDescription>
                  
                  <div className="mt-6">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold">{plan.price}</span>
                      <span className="text-white/80">جنيه</span>
                    </div>
                    <div className="text-white/80 text-sm mt-1">
                      {plan.id === 'lifetime' ? 'دفعة واحدة' : `لكل ${plan.period}`}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-8">
                  <ul className="space-y-4">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter className="p-8 pt-0">
                  <a 
                    href={createWhatsAppLink(plan.name, plan.price, plan.features)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full py-6 text-lg font-bold transform hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 ${
                      plan.popular 
                        ? 'shadow-2xl' 
                        : 'shadow-lg'
                    }`}
                  >
                    <MessageCircle className="h-6 w-6" />
                    {plan.id === 'lifetime' ? (
                      'اشترك مدى الحياة عبر الواتساب'
                    ) : (
                      'اشترك عبر الواتساب'
                    )}
                  </a>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* Additional Info */}
        <div className="mt-16 text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 max-w-4xl mx-auto shadow-xl">
            <h3 className="text-2xl font-bold mb-6 text-foreground">
              لديك أسئلة حول الباقات؟
            </h3>
            <p className="text-muted-foreground mb-8 text-lg">
              فريقنا جاهز لمساعدتك في اختيار الباقة المناسبة لاحتياجاتك
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" size="lg" className="font-bold">
                تواصل معنا
              </Button>
              <Button variant="ghost" size="lg" className="font-bold">
                مقارنة الباقات
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SubscriptionsPage;