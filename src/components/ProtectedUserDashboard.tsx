import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import UserDashboardPage from '../pages/UserDashboardPage';
// تم إزالة TrialOfferModal
import { useToast } from '@/hooks/use-toast';

const ProtectedUserDashboard = () => {
  const navigate = useNavigate();
  const { user, profile, loading, refreshProfile } = useFirebaseAuth();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    console.log('ProtectedUserDashboard - useEffect triggered', { 
      loading, 
      user: user ? 'exists' : 'null', 
      profile: profile ? { role: profile.role, approved: profile.approved } : 'null' 
    });
    
    if (!loading) {
      if (!user) {
        console.log('ProtectedUserDashboard - No user, redirecting to login');
        // إعادة التوجيه إلى صفحة تسجيل دخول المستخدم
        navigate('/user/login');
      } else if (profile) {
        console.log('ProtectedUserDashboard - Profile found:', { role: profile.role, approved: profile.approved });
        // التحقق من حالة الموافقة للمستخدمين العاديين
        if (profile.role === "user" && profile.approved === false) {
          console.log('ProtectedUserDashboard - User not approved, redirecting to pending approval');
          // المستخدم غير مفعل، توجيه إلى صفحة انتظار الموافقة
          navigate('/pending-approval');
          return;
        }
        console.log('ProtectedUserDashboard - User approved, setting authenticated');
        setIsAuthenticated(true);
      }
    }
  }, [user, profile, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحقق من صلاحية الدخول...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // سيتم التوجيه إلى صفحة تسجيل الدخول
  }

  console.log('ProtectedUserDashboard - Render state:', { 
    isAuthenticated, 
    profileRole: profile?.role,
    profileApproved: profile?.approved
  });

  console.log('🔥 ProtectedUserDashboard - user:', user ? { uid: user.uid, email: user.email } : 'null');
  console.log('🔥 ProtectedUserDashboard - profile:', profile ? { userId: profile.userId, role: profile.role } : 'null');
  console.log('🔥 ProtectedUserDashboard - loading:', loading);
  console.log('🔥 ProtectedUserDashboard - About to render UserDashboardPage');

  return (
    <div className="relative">
      {/* لوحة التحكم */}
      <UserDashboardPage />
      
      {/* تم إزالة TrialOfferModal */}
    </div>
  );
};

export default ProtectedUserDashboard;