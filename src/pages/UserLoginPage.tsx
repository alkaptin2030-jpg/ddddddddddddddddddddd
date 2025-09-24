import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";

const UserLoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const { signIn, resetPassword } = useFirebaseAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🔐 بدء عملية تسجيل الدخول:', { email, password: "***" });
    
    if (!email || !password) {
      toast.error("يرجى ملء جميع الحقول");
      return;
    }

    setIsLoading(true);
    
    try {
      console.log('🔐 استدعاء signIn...');
      const { error } = await signIn(email, password);
      console.log('🔐 SignIn result:', { error });
      
      if (error) {
        console.error("❌ خطأ في تسجيل الدخول:", error);
        toast.error(error.message || "حدث خطأ أثناء تسجيل الدخول");
      } else {
        console.log("✅ تم تسجيل الدخول بنجاح!");
        toast.success("تم تسجيل الدخول بنجاح!");
        // سيتم التوجيه التلقائي عبر Index.tsx بناءً على حالة الموافقة
        navigate("/dashboard-redirect");
      }
    } catch (error) {
      console.error("❌ خطأ غير متوقع:", error);
      toast.error("حدث خطأ غير متوقع");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      toast.error("يرجى إدخال البريد الإلكتروني أولاً");
      return;
    }

    setIsResetting(true);
    
    try {
      const { error } = await resetPassword(email);
      
      if (error) {
        toast.error(error.message || "حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور");
      } else {
        toast.success("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني");
      }
    } catch (error) {
      toast.error("حدث خطأ غير متوقع");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold text-gray-900">
            تسجيل دخول المستخدم
          </CardTitle>
          <CardDescription className="text-gray-600">
            أدخل بياناتك لتسجيل الدخول إلى حسابك
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-right block">
                البريد الإلكتروني
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="أدخل بريدك الإلكتروني"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-right"
                dir="rtl"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="text-right block">
                كلمة المرور
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="أدخل كلمة المرور"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="text-right pr-10"
                  dir="rtl"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetPassword}
                disabled={isResetting}
                className="text-blue-600 hover:text-blue-800 p-0 h-auto font-normal"
              >
                <Mail className="w-4 h-4 ml-1" />
                {isResetting ? "جاري الإرسال..." : "نسيت كلمة المرور؟"}
              </Button>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={isLoading}
            >
              {isLoading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
              <ArrowRight className="mr-2 h-4 w-4" />
            </Button>

            <Button 
              type="button" 
              variant="outline"
              className="w-full mt-2"
              disabled={isLoading}
              onClick={() => {
                setEmail("test@example.com");
                setPassword("123456");
                toast.info("تم ملء بيانات المستخدم التجريبي");
              }}
            >
              استخدام حساب تجريبي
            </Button>
          </form>

          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-600">
              ليس لديك حساب؟{" "}
              <Link 
                to="/user/register" 
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                إنشاء حساب جديد
              </Link>
            </p>
            <p className="text-sm">
              <Link 
                to="/" 
                className="text-gray-500 hover:text-gray-700"
              >
                العودة إلى الصفحة الرئيسية
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserLoginPage;