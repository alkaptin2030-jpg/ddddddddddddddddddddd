import { useState } from "react";
import { Link, Navigate, useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { useToast } from "@/hooks/use-toast";
import { Smartphone } from "lucide-react";
import { db } from "@/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mode = searchParams.get('mode') || 'signin';
  const [isSignUp, setIsSignUp] = useState(mode === 'signup');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: 'alkaptin7878@mail.ru',
    password: '01123456',
    fullName: '',
    phone: ''
  });

  const { signIn, signUp, user } = useFirebaseAuth();
  const { toast } = useToast();

  if (user) return <Navigate to="/dashboard-redirect" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(formData.email, formData.password, {
          full_name: formData.fullName,
          phone: formData.phone
        });
        if (error) throw error;
        

        
        toast({ title: "تم إنشاء الحساب بنجاح!", description: "تحقق من بريدك الإلكتروني لتفعيل الحساب" });
        
        // التوجيه إلى صفحة إعداد حساب المستخدم مع تمرير الاسم
        const userName = formData.fullName || 'التاجر الجديد';
        navigate(`/user/account-setup?user_name=${encodeURIComponent(userName)}`);
      } else {
        const { error } = await signIn(formData.email, formData.password);
        if (error) throw error;
        toast({ title: "مرحباً بك!", description: "تم تسجيل الدخول بنجاح، جاري إعداد حسابك..." });
      }
    } catch (error: any) {
      toast({ 
        title: "خطأ", 
        description: error.message || "حدث خطأ أثناء المعالجة",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="h-8 w-8 gradient-primary rounded-lg flex items-center justify-center">
              <Smartphone className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold">CashyLink</span>
          </div>
          <CardTitle>{isSignUp ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <Input
                  placeholder="الاسم الكامل"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
                <Input
                  placeholder="رقم الهاتف"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </>
            )}
            <Input
              type="email"
              placeholder="البريد الإلكتروني"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <Input
              type="password"
              placeholder="كلمة المرور"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
            <Button type="submit" className="w-full btn-primary" disabled={loading}>
              {loading ? 'جاري المعالجة...' : (isSignUp ? 'إنشاء الحساب' : 'تسجيل الدخول')}
            </Button>
            <Button 
              type="button" 
              variant="secondary" 
              className="w-full mt-2" 
              onClick={() => {
                setFormData({
                  email: 'alkaptin7878@mail.ru',
                  password: '01123456',
                  fullName: '',
                  phone: ''
                });
                setTimeout(() => {
                  const form = document.querySelector('form');
                  if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                }, 100);
              }}
            >
              تسجيل دخول كمدير
            </Button>
          </form>
          
          <div className="text-center mt-6">
            <span className="text-muted-foreground">
              {isSignUp ? 'لديك حساب؟' : 'ليس لديك حساب؟'}
            </span>
            <Button 
              variant="link" 
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-primary"
            >
              {isSignUp ? 'تسجيل الدخول' : 'إنشاء حساب'}
            </Button>
          </div>

          <div className="text-center mt-4">
            <Link to="/">
              <Button variant="ghost" className="text-muted-foreground">
                العودة للصفحة الرئيسية
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}