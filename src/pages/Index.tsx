import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";

const Index = () => {
  const { user, profile, loading } = useFirebaseAuth();
  const navigate = useNavigate();

  useEffect(() => {
    console.log('Index: useEffect triggered', { loading, user: user?.uid, profile: profile?.role });
    
    if (!loading) {
      if (!user) {
        console.log('Index: No user, navigating to landing');
        navigate("/landing");
      } else if (profile) {
        console.log('Index: Profile found, navigating based on role:', profile.role);
        
        // التحقق من حالة الموافقة للمستخدمين العاديين
        if (profile.role === "user") {
          if (profile.approved === false) {
            // المستخدم غير مفعل، إعادة توجيه إلى صفحة انتظار الموافقة
            navigate("/user/pending-approval");
            return;
          } else {
            // المستخدم مفعل، يمكنه الوصول للوحة التحكم
            navigate("/user/dashboard");
            return;
          }
        }
        
        if (profile.role === "merchant") {
          navigate("/merchant");
        } else {
          navigate("/landing");
          console.log('User role not supported:', profile.role);
        }
      } else {
        console.log('Index: User exists but no profile yet, waiting...');
      }
    }
  }, [user, profile, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin border-4 border-primary border-r-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="h-8 w-8 animate-spin border-4 border-primary border-r-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-muted-foreground">جاري إعداد الحساب...</p>
      </div>
    </div>
  );
};

export default Index;
