import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import AdminDashboard from '../pages/AdminDashboard';
import { auth } from '../firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';

const ProtectedAdminDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useFirebaseAuth();
  const [devMode, setDevMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const [notificationCount, setNotificationCount] = useState(0);
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [lastUpdateInfo, setLastUpdateInfo] = useState<any>(null);

  // Check for dev mode on component mount
  useEffect(() => {
    const devModeEnabled = localStorage.getItem('admin_dev_mode') === 'true';
    setDevMode(devModeEnabled);
  }, []);

  // Load users data
  useEffect(() => {
    if (!devMode && !user) return;

    setLoading(true);
    try {
      const usersQuery = query(collection(db, 'users'));
      const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
        const usersData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setUsers(usersData);
        setFilteredUsers(usersData);
        setLoading(false);
      }, (error) => {
        console.error('Error loading users:', error);
        setError('فشل في تحميل بيانات المستخدمين');
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error('Error setting up users listener:', error);
      setError('فشل في إعداد مراقب البيانات');
      setLoading(false);
    }
  }, [user, devMode]);

  // Dummy functions for props that AdminDashboard expects
  const setNotificationCenterOpen = (open: boolean) => {
    console.log('Notification center:', open);
  };

  const setNotificationSettings = (settings: any) => {
    console.log('Notification settings:', settings);
  };

  const setNotifications = (notifications: any[]) => {
    console.log('Notifications:', notifications);
  };

  const setEditingPlan = (plan: any) => {
    console.log('Editing plan:', plan);
  };

  const loadContentFromFirebase = async () => {
    console.log('Loading content from Firebase');
    return {};
  };

  const saveContentToFirebase = async (content: any) => {
    console.log('Saving content to Firebase:', content);
    return true;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحقق من صلاحية الدخول...</p>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboard
      navigate={navigate}
      auth={auth}
      devMode={devMode}
      setDevMode={setDevMode}
      error={error}
      setError={setError}
      authLoading={authLoading}
      setAuthLoading={() => {}} // Firebase auth handles this
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      setNotificationCenterOpen={setNotificationCenterOpen}
      setNotificationSettings={setNotificationSettings}
      setNotifications={setNotifications}
      notificationCount={notificationCount}
      setNotificationCount={setNotificationCount}
      users={users}
      setUsers={setUsers}
      filteredUsers={filteredUsers}
      setFilteredUsers={setFilteredUsers}
      loading={loading}
      setLoading={setLoading}
      setEditingPlan={setEditingPlan}
      isSavingContent={isSavingContent}
      setIsSavingContent={setIsSavingContent}
      lastUpdateInfo={lastUpdateInfo}
      loadContentFromFirebase={loadContentFromFirebase}
      saveContentToFirebase={saveContentToFirebase}
    />
  );
};

export default ProtectedAdminDashboard;