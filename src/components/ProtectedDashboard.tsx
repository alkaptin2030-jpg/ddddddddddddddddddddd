import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardPage from '../pages/DashboardPage';

const ProtectedDashboard = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // التحقق من حالة تسجيل الدخول
    const checkAuth = () => {
      const authStatus = localStorage.getItem('dashboardAuth');
      const userData = localStorage.getItem('dashboardUser');
      
      if (authStatus === 'true' && userData) {
        try {
          const user = JSON.parse(userData);
          const loginTime = new Date(user.loginTime);
          const now = new Date();
          const hoursDiff = (now.getTime() - loginTime.getTime()) / (1000 * 60 * 60);
          
          // انتهاء صلاحية الجلسة بعد 24 ساعة
          if (hoursDiff < 24) {
            setIsAuthenticated(true);
          } else {
            // انتهت صلاحية الجلسة
            localStorage.removeItem('dashboardAuth');
            localStorage.removeItem('dashboardUser');
            navigate('/dashboard/login');
          }
        } catch (error) {
          console.error('Error parsing user data:', error);
          navigate('/dashboard/login');
        }
      } else {
        navigate('/dashboard/login');
      }
      
      setIsLoading(false);
    };

    checkAuth();
  }, [navigate]);

  if (isLoading) {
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

  return <DashboardPage />;
};

export default ProtectedDashboard;