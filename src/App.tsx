import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { FirebaseAuthProvider } from "./contexts/FirebaseAuthContext";
import Index from "./pages/Index";
import LandingPage from "./pages/LandingPage";
import SubscriptionsPage from "./pages/SubscriptionsPage";
import AuthPage from "./pages/AuthPage";

import UserLoginPage from "./pages/UserLoginPage";
import UserRegisterPage from "./pages/UserRegisterPage";
import UserAccountSetupPage from "./pages/UserAccountSetupPage";
import DashboardLoginPage from "./pages/DashboardLoginPage";
import ProtectedDashboard from "./components/ProtectedDashboard";
import ProtectedUserDashboard from "./components/ProtectedUserDashboard";
import MerchantDashboard from "./pages/merchant/MerchantDashboard";
import PendingApprovalPage from "./pages/user/PendingApprovalPage";
import AdminLogin from "./pages/AdminLogin";
import ProtectedAdminDashboard from "./components/ProtectedAdminDashboard";
import AuthTestPage from "./pages/AuthTestPage";
import ProfileSettingsPage from "./pages/ProfileSettingsPage";
import NotFound from "./pages/NotFound";
import WhatsAppFloatingButton from "./components/WhatsAppFloatingButton";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <FirebaseAuthProvider>
      <AuthProvider>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard-redirect" element={<Index />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/auth" element={<AuthPage />} />

            <Route path="/user/login" element={<UserLoginPage />} />
            <Route path="/user/register" element={<UserRegisterPage />} />
            <Route path="/user/account-setup" element={<UserAccountSetupPage />} />
            <Route path="/user/pending-approval" element={<PendingApprovalPage />} />
            <Route path="/user/dashboard" element={<ProtectedUserDashboard />} />

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<ProtectedAdminDashboard />} />

            <Route path="/profile-settings" element={<ProfileSettingsPage />} />
            <Route path="/auth-test" element={<AuthTestPage />} />

            <Route path="/merchant/*" element={<MerchantDashboard />} />
            <Route path="/dashboard/login" element={<DashboardLoginPage />} />
            <Route path="/dashboard" element={<ProtectedDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          {/* أيقونة الواتساب العائمة - تظهر في جميع الصفحات */}
          <WhatsAppFloatingButton 
            message="مرحباً، أحتاج مساعدة في موقع Cashy Link"
          />
        </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </FirebaseAuthProvider>
  </QueryClientProvider>
);

export default App;
