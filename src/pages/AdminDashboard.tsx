import React, { useState, useEffect } from 'react';
import { Users, Activity, Settings, MessageCircle, Gift, Zap, CheckCircle, UserCheck, UserX, Clock, Shield, Menu, X, Calendar, FileText, LogOut, Bell, Search, AlertTriangle, Crown, Edit3, Save } from 'lucide-react';
import ProfileIcon from '../components/ProfileIcon';
import { activateUserSubscription, deactivateUserSubscription, getPlanDisplayName } from '../utils/subscriptionService';
import { generateSubscriptionNotifications } from '../utils/notificationService';
import { onSnapshot } from 'firebase/firestore';
import WhatsAppManagement from '../components/WhatsAppManagement';
import NotificationCenter from '../components/NotificationCenter';
import NotificationAlert from '../components/NotificationAlert';
import UserCard from '../components/UserCard';
import { SubscriptionPlan } from '../utils/subscriptionService';

const AdminDashboard = ({ 
  navigate, 
  auth, 
  devMode, 
  setDevMode, 
  error,
  setError, 
  authLoading, 
  setAuthLoading, 
  activeTab, 
  setActiveTab, 
  setNotificationCenterOpen, 
  setNotificationSettings, 
  setNotifications, 
  notificationCount, 
  setNotificationCount, 
  users, 
  setUsers, 
  filteredUsers, 
  setFilteredUsers, 
  loading,
  setLoading, 
  setEditingPlan, 
  isSavingContent, 
  setIsSavingContent, 
  lastUpdateInfo, 
  loadContentFromFirebase, 
  saveContentToFirebase 
}) => {
  // State variables
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPlan, setEditingPlanState] = useState(null);
  const [contentData, setContentData] = useState({});
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState(false);
  const [lastAutoUpdate, setLastAutoUpdate] = useState(null);
  const [isManualUpdating, setIsManualUpdating] = useState(false);
  const [notificationSettings, setNotificationSettingsState] = useState({ sound: true });
  const [notificationCenterOpen, setNotificationCenterOpenState] = useState(false);
  const [currentAlert, setCurrentAlert] = useState(null);

  // Effect to filter users based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user => 
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [users, searchTerm, setFilteredUsers]);

  // Functions
  const handleLogout = () => {
    if (auth?.signOut) {
      auth.signOut();
    }
    navigate('/admin/login');
  };

  const handleNotificationCenterToggle = () => {
    setNotificationCenterOpenState(prev => !prev);
  };

  // Missing function definitions
  const handleActivateSubscription = async (userId, planType) => {
    try {
      console.log('Activating subscription for user:', userId, 'with plan:', planType);
      await activateUserSubscription(userId, planType, 'admin-user-id'); // يمكن تحديث معرف الادمن لاحقاً
      
      // تحديث قائمة المستخدمين
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { 
                ...user, 
                isActive: true,
                subscription: {
                  planType,
                  startDate: new Date(),
                  endDate: planType === 'lifetime' ? null : new Date(Date.now() + (planType === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000),
                  isActive: true,
                  activatedBy: 'admin-user-id',
                  activatedAt: new Date()
                }
              }
            : user
        )
      );
      
      console.log('✅ تم تفعيل الاشتراك بنجاح');
    } catch (error) {
      console.error('❌ خطأ في تفعيل الاشتراك:', error);
    }
  };

  const handleDeactivateSubscription = async (userId) => {
    try {
      console.log('Deactivating subscription for user:', userId);
      await deactivateUserSubscription(userId);
      
      // تحديث قائمة المستخدمين
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { 
                ...user, 
                isActive: false,
                subscription: user.subscription ? { ...user.subscription, isActive: false } : undefined
              }
            : user
        )
      );
      
      console.log('✅ تم إلغاء تفعيل الاشتراك بنجاح');
    } catch (error) {
      console.error('❌ خطأ في إلغاء تفعيل الاشتراك:', error);
    }
  };

  const handleDeleteUser = (userId) => {
    console.log('Deleting user:', userId);
  };

  const saveContentChanges = async () => {
    console.log('Saving content changes');
  };

  const handleContentChange = (field, value) => {
    setContentData(prev => ({ ...prev, [field]: value }));
  };

  const addFeature = () => {
    console.log('Adding feature');
  };

  const handleFeatureChange = (index, value) => {
    console.log('Changing feature:', index, value);
  };

  const removeFeature = (index) => {
    console.log('Removing feature:', index);
  };

  const handleToggleAutoUpdate = () => {
    setAutoUpdateEnabled(prev => !prev);
  };

  const handleManualUpdate = () => {
    setIsManualUpdating(true);
    setTimeout(() => setIsManualUpdating(false), 2000);
  };

  const getAutoUpdaterStatus = () => {
    return autoUpdateEnabled ? 'مفعل' : 'معطل';
  };

  const handleToggleSound = () => {
    setNotificationSettingsState(prev => ({ ...prev, sound: !prev.sound }));
  };

  const handleCloseAlert = () => {
    setCurrentAlert(null);
  };

  const toggleUserStatus = (userId, newStatus) => {
    // Implementation for toggling user status
    console.log('Toggling user status:', userId, newStatus);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'غير محدد';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const sidebarItems = [
      { id: 'users', label: 'المستخدمين', icon: Users },
      { id: 'subscriptions', label: 'مواعيد الاشتراكات', icon: Calendar },
      { id: 'content', label: 'إدارة المحتوى', icon: FileText },
      { id: 'whatsapp', label: 'إدارة الواتساب', icon: MessageCircle },
      { id: 'analytics', label: 'الإحصائيات', icon: Activity },
      { id: 'settings', label: 'الإعدادات', icon: Settings },
    ];

  // شاشة التحميل أثناء التحقق من المصادقة
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحقق من المصادقة...</p>
          {import.meta.env.DEV && (
            <div className="mt-4">
              <button
                onClick={() => {
                  localStorage.setItem('admin_dev_mode', 'true');
                  setDevMode(true);
                  setAuthLoading(false);
                }}
                className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition-colors text-sm"
              >
                🔧 تفعيل وضع التطوير (تجاوز المصادقة)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // شاشة الخطأ مع خيارات متعددة
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
        <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <div className="text-red-600 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-4">حدث خطأ في لوحة التحكم</h2>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700 text-sm font-medium">{error}</p>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={() => {
                setError(null);
                setAuthLoading(true);
                window.location.reload();
              }}
              className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              🔄 إعادة تحميل الصفحة
            </button>
            
            <button
              onClick={() => {
                setError(null);
                navigate('/admin/login');
              }}
              className="w-full bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              🔑 العودة لتسجيل الدخول
            </button>
            
            {import.meta.env.DEV && (
              <button
                onClick={() => {
                  localStorage.setItem('admin_dev_mode', 'true');
                  setDevMode(true);
                  setError(null);
                  setAuthLoading(false);
                }}
                className="w-full bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition-colors"
              >
                🔧 تفعيل وضع التطوير
              </button>
            )}
            
            <button
              onClick={() => {
                console.log('🔍 Current error details:', error);
                console.log('🔍 Auth state:', auth.currentUser);
                console.log('🔍 Dev mode:', devMode);
                console.log('🔍 Environment:', import.meta.env);
              }}
              className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm"
            >
              🐛 طباعة تفاصيل الخطأ في وحدة التحكم
            </button>
          </div>
        </div>
      </div>
    );
  }

  // تسجيل الدخول في حالة عدم وجود مستخدم
  if (!devMode && !auth.currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">لوحة تحكم المدير</h1>
          <p className="text-gray-600 mb-6">يجب تسجيل الدخول للوصول إلى لوحة التحكم</p>
          
          <div className="space-y-3">
            <button
              onClick={() => navigate('/admin/login')}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              🔑 تسجيل الدخول
            </button>
            
            {import.meta.env.DEV && (
              <button
                onClick={() => {
                  localStorage.setItem('admin_dev_mode', 'true');
                  setDevMode(true);
                }}
                className="w-full bg-yellow-600 text-white px-6 py-3 rounded-lg hover:bg-yellow-700 transition-colors"
              >
                🔧 وضع التطوير (بدون مصادقة)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* القائمة الجانبية */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-white shadow-lg transition-all duration-300 flex flex-col`}>
        {/* رأس القائمة الجانبية */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <div className="flex items-center space-x-3 space-x-reverse">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">لوحة الإدارة</h2>
                  <p className="text-sm text-gray-500">نظام التحكم</p>
                </div>
              </div>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* عناصر القائمة */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg transition-colors ${
                      activeTab === item.id
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {sidebarOpen && <span className="font-medium">{item.label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* زر تسجيل الخروج */}
        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 space-x-reverse p-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium">تسجيل الخروج</span>}
          </button>
        </div>
      </div>

      {/* المحتوى الرئيسي */}
      <div className="flex-1 flex flex-col">
        {/* شريط العلوي */}
        <header className="bg-white shadow-sm border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 space-x-reverse">
              <h1 className="text-2xl font-bold text-gray-800">
                {activeTab === 'users' && 'إدارة المستخدمين'}
                {activeTab === 'subscriptions' && 'مواعيد الاشتراكات'}
                {activeTab === 'trials' && 'إدارة التجارب المجانية'}
                {activeTab === 'analytics' && 'الإحصائيات'}
                {activeTab === 'settings' && 'الإعدادات'}
              </h1>
              {devMode && (
                <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                  🔧 وضع التطوير
                </span>
              )}
            </div>
            <div className="flex items-center space-x-4 space-x-reverse">
              {/* زر الإشعارات */}
              <button
                onClick={handleNotificationCenterToggle}
                className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="مركز الإشعارات"
              >
                <Bell className="w-6 h-6" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                    {notificationCount > 99 ? '99+' : notificationCount}
                  </span>
                )}
              </button>
              
              <div className="text-sm text-gray-500">
                مرحباً، {devMode ? 'المطور' : 'المدير'}
              </div>
              <ProfileIcon />
            </div>
          </div>
        </header>

        {/* محتوى الصفحة */}
        <main className="flex-1 p-6">
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* إحصائيات سريعة */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">إجمالي المستخدمين</p>
                      <p className="text-2xl font-bold text-gray-800">{users.length}</p>
                    </div>
                    <Users className="w-8 h-8 text-blue-600" />
                  </div>
                </div>
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">المستخدمين النشطين</p>
                      <p className="text-2xl font-bold text-green-600">
                        {users.filter(user => user.isActive).length}
                      </p>
                    </div>
                    <UserCheck className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">المستخدمين المعطلين</p>
                      <p className="text-2xl font-bold text-red-600">
                        {users.filter(user => !user.isActive).length}
                      </p>
                    </div>
                    <UserX className="w-8 h-8 text-red-600" />
                  </div>
                </div>

              </div>

              {/* جدول المستخدمين */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">قائمة المستخدمين</h3>
                    <div className="relative">
                      <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="text"
                        placeholder="البحث عن مستخدم..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                      />
                    </div>
                  </div>
                  {searchTerm && (
                    <div className="text-sm text-gray-600">
                      عرض {filteredUsers.length} من أصل {users.length} مستخدم
                      {searchTerm && (
                        <button
                          onClick={() => setSearchTerm('')}
                          className="mr-2 text-purple-600 hover:text-purple-800 underline"
                        >
                          مسح البحث
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="p-8 text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                      <p className="mt-2 text-gray-500">جاري تحميل البيانات...</p>
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      {searchTerm ? 'لا توجد نتائج للبحث' : 'لا توجد بيانات مستخدمين'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredUsers.map((user) => (
                        <UserCard 
                          key={user.id} 
                          user={user} 
                          onActivateSubscription={handleActivateSubscription}
                          onToggleUserStatus={toggleUserStatus}
                          onDeactivateSubscription={handleDeactivateSubscription}
                          onDeleteUser={handleDeleteUser}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'subscriptions' && (
            <div className="space-y-6">
              {/* إحصائيات الاشتراكات */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">إجمالي الاشتراكات النشطة</p>
                      <p className="text-2xl font-bold text-green-600">
                        {users.filter(user => user.subscription?.isActive).length}
                      </p>
                    </div>
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">تنتهي خلال 7 أيام</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {users.filter(user => {
                          if (!user.subscription?.endDate || !user.subscription?.isActive) return false;
                          const endDate = user.subscription.endDate.toDate ? user.subscription.endDate.toDate() : new Date(user.subscription.endDate);
                          const now = new Date();
                          const diffTime = endDate.getTime() - now.getTime();
                          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                          return diffDays <= 7 && diffDays > 0;
                        }).length}
                      </p>
                    </div>
                    <AlertTriangle className="w-8 h-8 text-orange-600" />
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">منتهية الصلاحية</p>
                      <p className="text-2xl font-bold text-red-600">
                        {users.filter(user => {
                          if (!user.subscription?.endDate) return false;
                          const endDate = user.subscription.endDate.toDate ? user.subscription.endDate.toDate() : new Date(user.subscription.endDate);
                          return endDate < new Date();
                        }).length}
                      </p>
                    </div>
                    <Clock className="w-8 h-8 text-red-600" />
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">اشتراكات مدى الحياة</p>
                      <p className="text-2xl font-bold text-yellow-600">
                        {users.filter(user => user.subscription?.planType === SubscriptionPlan.LIFETIME).length}
                      </p>
                    </div>
                    <Crown className="w-8 h-8 text-yellow-600" />
                  </div>
                </div>
              </div>

              {/* جدول مواعيد الاشتراكات */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800">جدول مواعيد الاشتراكات</h3>
                  <p className="text-sm text-gray-600 mt-1">عرض جميع الاشتراكات مع تواريخ البداية والانتهاء</p>
                </div>
                
                <div className="overflow-x-auto">
                  {loading ? (
                    <div className="p-8 text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                      <p className="mt-2 text-gray-500">جاري تحميل البيانات...</p>
                    </div>
                  ) : (
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            المستخدم
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            نوع الاشتراك
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            تاريخ البداية
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            تاريخ الانتهاء
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            الحالة
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            الأيام المتبقية
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users
                          .filter(user => user.subscription?.planType)
                          .sort((a, b) => {
                            if (!a.subscription?.endDate || !b.subscription?.endDate) return 0;
                            const aDate = a.subscription.endDate.toDate ? a.subscription.endDate.toDate() : new Date(a.subscription.endDate);
                            const bDate = b.subscription.endDate.toDate ? b.subscription.endDate.toDate() : new Date(b.subscription.endDate);
                            return aDate.getTime() - bDate.getTime();
                          })
                          .map((user) => {
                            const subscription = user.subscription;
                            if (!subscription) return null;
                            
                            const startDate = subscription.startDate ? 
                              (subscription.startDate.toDate ? subscription.startDate.toDate() : new Date(subscription.startDate)) : null;
                            const endDate = subscription.endDate ? 
                              (subscription.endDate.toDate ? subscription.endDate.toDate() : new Date(subscription.endDate)) : null;
                            
                            let daysRemaining = null;
                            let statusColor = 'text-gray-600';
                            let statusText = 'غير محدد';
                            
                            if (subscription.planType === SubscriptionPlan.LIFETIME) {
                              statusText = 'مدى الحياة';
                              statusColor = 'text-yellow-600';
                            } else if (endDate) {
                              const now = new Date();
                              const diffTime = endDate.getTime() - now.getTime();
                              daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                              
                              if (daysRemaining < 0) {
                                statusText = 'منتهي';
                                statusColor = 'text-red-600';
                              } else if (daysRemaining <= 7) {
                                statusText = 'ينتهي قريباً';
                                statusColor = 'text-orange-600';
                              } else {
                                statusText = 'نشط';
                                statusColor = 'text-green-600';
                              }
                            }
                            
                            return (
                              <tr key={user.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="flex items-center">
                                    <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                                      <span className="text-white font-medium text-sm">
                                        {user.displayName ? user.displayName.charAt(0) : (user.email ? user.email.charAt(0).toUpperCase() : '?')}
                                      </span>
                                    </div>
                                    <div className="mr-4">
                                      <div className="text-sm font-medium text-gray-900">
                                        {user.displayName || 'غير محدد'}
                                      </div>
                                      <div className="text-sm text-gray-500">{user.email}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="flex items-center">
                                    {subscription.planType === SubscriptionPlan.LIFETIME && <Crown className="w-4 h-4 text-yellow-500 ml-2" />}
                                    {subscription.planType === SubscriptionPlan.YEARLY && <Gift className="w-4 h-4 text-blue-500 ml-2" />}
                                    {subscription.planType === SubscriptionPlan.MONTHLY && <Zap className="w-4 h-4 text-green-500 ml-2" />}
                                    <span className="text-sm font-medium text-gray-900">
                                      {getPlanDisplayName(subscription.planType)}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {startDate ? startDate.toLocaleDateString('ar-EG') : 'غير محدد'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {subscription.planType === SubscriptionPlan.LIFETIME ? 
                                    'مدى الحياة' : 
                                    (endDate ? endDate.toLocaleDateString('ar-EG') : 'غير محدد')
                                  }
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    statusText === 'نشط' ? 'bg-green-100 text-green-800' :
                                    statusText === 'ينتهي قريباً' ? 'bg-orange-100 text-orange-800' :
                                    statusText === 'منتهي' ? 'bg-red-100 text-red-800' :
                                    statusText === 'مدى الحياة' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {statusText}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {subscription.planType === SubscriptionPlan.LIFETIME ? 
                                    '∞' : 
                                    (daysRemaining !== null ? 
                                      (daysRemaining < 0 ? 'منتهي' : `${daysRemaining} يوم`) : 
                                      'غير محدد'
                                    )
                                  }
                                </td>
                              </tr>
                            );
                          })
                          .filter(Boolean)}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">إدارة محتوى خطط الاشتراك</h3>
                    {lastUpdateInfo && lastUpdateInfo.timestamp && (
                      <p className="text-sm text-gray-600 mt-1">
                        آخر تحديث: {new Date(lastUpdateInfo.timestamp).toLocaleString('ar-SA')} 
                        {lastUpdateInfo.updatedBy && ` بواسطة: ${lastUpdateInfo.updatedBy}`}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={saveContentChanges}
                    disabled={isSavingContent}
                    className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {isSavingContent ? 'جاري الحفظ...' : 'حفظ جميع التغييرات'}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {Object.entries(contentData).map(([planType, planData]) => (
                    <div key={planType} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                          {planType === 'monthly' && <Zap className="w-4 h-4 text-green-500" />}
                          {planType === 'yearly' && <Gift className="w-4 h-4 text-blue-500" />}
                          {planType === 'lifetime' && <Crown className="w-4 h-4 text-yellow-500" />}
                          {planData.name}
                        </h4>
                        <button
                          onClick={() => setEditingPlan(editingPlan === planType ? null : planType)}
                          className="text-purple-600 hover:text-purple-800"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>

                      {editingPlan === planType ? (
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">اسم الباقة</label>
                            <input
                              type="text"
                              value={planData.name}
                              onChange={(e) => handleContentChange(planType, 'name', e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">السعر</label>
                            <input
                              type="text"
                              value={planData.price}
                              onChange={(e) => handleContentChange(planType, 'price', e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">المدة</label>
                            <input
                              type="text"
                              value={planData.period}
                              onChange={(e) => handleContentChange(planType, 'period', e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">الوصف</label>
                            <textarea
                              value={planData.description}
                              onChange={(e) => handleContentChange(planType, 'description', e.target.value)}
                              rows={3}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <label className="block text-sm font-medium text-gray-700">المميزات</label>
                              <button
                                onClick={() => addFeature(planType)}
                                className="text-sm text-purple-600 hover:text-purple-800"
                              >
                                + إضافة ميزة
                              </button>
                            </div>
                            <div className="space-y-2">
                              {planData.features.map((feature, index) => (
                                <div key={index} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={feature}
                                    onChange={(e) => handleFeatureChange(planType, index, e.target.value)}
                                    className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                                  />
                                  <button
                                    onClick={() => removeFeature(planType, index)}
                                    className="text-red-500 hover:text-red-700"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="text-2xl font-bold text-purple-600">{planData.price}</div>
                          <div className="text-sm text-gray-600">{planData.period}</div>
                          <div className="text-sm text-gray-700">{planData.description}</div>
                          <div className="space-y-1">
                            <div className="text-sm font-medium text-gray-700">المميزات:</div>
                            {planData.features.map((feature, index) => (
                              <div key={index} className="text-xs text-gray-600 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-green-500" />
                                {feature}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'whatsapp' && (
            <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <MessageCircle className="w-6 h-6 text-green-600" />
                <h3 className="text-lg font-semibold text-gray-800">إدارة الواتساب</h3>
              </div>
              <WhatsAppManagement />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="bg-white rounded-lg p-8 shadow-sm border border-gray-200 text-center">
              <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">الإحصائيات</h3>
              <p className="text-gray-500">سيتم إضافة الإحصائيات قريباً</p>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              {/* Auto-updater Settings */}
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center gap-3 mb-6">
                  <Settings className="w-6 h-6 text-blue-600" />
                  <h3 className="text-lg font-semibold text-gray-800">إعدادات التحديث التلقائي</h3>
                </div>
                
                <div className="space-y-4">
                  {/* Auto-update toggle */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800">التحديث التلقائي للاشتراكات</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        تحديث حالة الاشتراكات المنتهية الصلاحية تلقائياً كل ساعة
                      </p>
                    </div>
                    <button
                      onClick={handleToggleAutoUpdate}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        autoUpdateEnabled ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          autoUpdateEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Manual update button */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800">تحديث يدوي</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        تشغيل التحديث فوراً للاشتراكات المنتهية الصلاحية
                      </p>
                      {lastAutoUpdate && (
                        <p className="text-xs text-gray-500 mt-1">
                          آخر تحديث: {lastAutoUpdate.toLocaleString('ar-SA')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={handleManualUpdate}
                      disabled={isManualUpdating}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isManualUpdating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          جاري التحديث...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          تحديث الآن
                        </>
                      )}
                    </button>
                  </div>

                  {/* Status info */}
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                      <h4 className="font-medium text-blue-800">حالة النظام</h4>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-blue-700">التحديث التلقائي:</span>
                        <span className={`font-medium ${autoUpdateEnabled ? 'text-green-600' : 'text-red-600'}`}>
                          {autoUpdateEnabled ? 'مفعل' : 'معطل'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">فترة التحديث:</span>
                        <span className="text-blue-800 font-medium">
                          {getAutoUpdaterStatus().intervalMinutes} دقيقة
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">حالة الخدمة:</span>
                        <span className={`font-medium ${getAutoUpdaterStatus().isRunning ? 'text-green-600' : 'text-gray-600'}`}>
                          {getAutoUpdaterStatus().isRunning ? 'يعمل' : 'متوقف'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notification Settings */}
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center gap-3 mb-6">
                  <Bell className="w-6 h-6 text-blue-600" />
                  <h3 className="text-lg font-semibold text-gray-800">إعدادات الإشعارات</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-800">التنبيهات الصوتية</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        تشغيل صوت عند وصول إشعارات جديدة
                      </p>
                    </div>
                    <button
                      onClick={handleToggleSound}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        notificationSettings.soundAlerts ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          notificationSettings.soundAlerts ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Notification Center */}
      <NotificationCenter
        isOpen={notificationCenterOpen}
        onClose={() => setNotificationCenterOpen(false)}
      />

      {/* Notification Alert */}
      <NotificationAlert
        notification={currentAlert}
        onClose={handleCloseAlert}
        soundEnabled={notificationSettings.soundAlerts}
        onToggleSound={handleToggleSound}
      />
    </div>
  );
};

export default AdminDashboard;