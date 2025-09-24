import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail
} from "firebase/auth";
import { auth, db } from "@/firebase";
import { doc, getDoc } from "firebase/firestore";
import { profileService } from "@/integrations/firebase/services";
import { Profile } from "@/integrations/firebase/types";
import { isSubscriptionValid, UserWithSubscription } from "@/utils/subscriptionService";

interface FirebaseAuthContextType {
  user: User | null;
  profile: Profile | null;
  userSubscription: UserWithSubscription | null;
  isSubscriptionActive: boolean;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string, phone?: string, shopName?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updateUserProfile: (data: { fullName?: string; phone?: string }) => Promise<void>;
  updateAvatarId: (avatarId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  checkSubscriptionStatus: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | undefined>(undefined);

// تعريف دالة استخدام السياق
function useFirebaseAuthHook() {
  const context = useContext(FirebaseAuthContext);
  if (context === undefined) {
    throw new Error('useFirebaseAuth must be used within a FirebaseAuthProvider');
  }
  return context;
}

// تصدير الدالة
export const useFirebaseAuth = useFirebaseAuthHook;

// مكون مزود المصادقة
const FirebaseAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userSubscription, setUserSubscription] = useState<UserWithSubscription | null>(null);
  const [isSubscriptionActive, setIsSubscriptionActive] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    try {
      const userProfile = await profileService.getById(userId);
      if (userProfile) {
        setProfile(userProfile);
        
        // إعداد listener للتحديثات الفورية
        const { doc, onSnapshot } = await import('firebase/firestore');
        const { db } = await import('@/firebase');
        
        const unsubscribe = onSnapshot(doc(db, 'profiles', userId), (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            const updatedProfile = {
              userId: doc.id,
              shopId: data.shopId,
              role: data.role,
              fullName: data.fullName,
              phone: data.phone,
              approved: data.approved,
              avatarId: data.avatarId,
              createdAt: data.createdAt?.toDate() || new Date(),
              updatedAt: data.updatedAt?.toDate() || new Date(),
              trialStarted: data.trialStarted || false,
              trialStartDate: data.trialStartDate?.toDate(),
              trialEndDate: data.trialEndDate?.toDate(),
              trialExpired: data.trialExpired || false
            };
            console.log('Profile updated via listener:', updatedProfile);
            setProfile(updatedProfile);
          }
        });
        
        // حفظ unsubscribe للتنظيف لاحقاً
        return unsubscribe;
      } else {
        // إنشاء profile افتراضي إذا لم يكن موجود
        await createDefaultProfile(userId);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      // في حالة الخطأ، حاول إنشاء profile افتراضي
      await createDefaultProfile(userId);
    }
  };

  const createDefaultProfile = async (userId: string, fullName?: string, phone?: string, shopName?: string) => {
    try {
      console.log('Creating default profile for user:', userId);
      
      // إنشاء profile محلي مؤقت
      const tempProfile = {
        userId,
        shopId: 'default-shop',
        role: 'user' as const, // تغيير الدور الافتراضي إلى user
        fullName: fullName || 'مستخدم جديد',
        phone: phone || null,
        shopName: shopName || null,
        approved: false, // إضافة حالة الموافقة كـ false افتراضياً
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      setProfile(tempProfile);
      console.log('Created temporary profile:', tempProfile);

      // إضافة المستخدم إلى مجموعة users في Firestore للوحة الإدارة
      try {
        const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
        const { db } = await import('@/firebase');
        
        const userData = {
          email: auth.currentUser?.email || '',
          displayName: fullName || 'مستخدم جديد',
          phone: phone || null,
          shopName: shopName || null,
          isActive: false, // المستخدم غير مفعل افتراضياً
          createdAt: serverTimestamp(),
          lastLogin: null,
          updatedAt: serverTimestamp()
        };

        console.log('Attempting to add user to admin collection with data:', userData);
        await setDoc(doc(db, 'users', userId), userData, { merge: true });
        console.log('✅ User successfully added to admin collection:', userData);
        
        // التحقق من إضافة المستخدم بنجاح
        const { getDoc } = await import('firebase/firestore');
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
          console.log('✅ User document verified in Firestore:', userDoc.data());
        } else {
          console.error('❌ User document not found after creation');
          throw new Error('Failed to verify user creation in Firestore');
        }
      } catch (error) {
        console.error('❌ Error adding user to admin collection:', error);
        // إعادة المحاولة مرة واحدة
        try {
          console.log('🔄 Retrying user creation in admin collection...');
          const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
          const { db } = await import('@/firebase');
          
          const retryUserData = {
            email: auth.currentUser?.email || '',
            displayName: fullName || 'مستخدم جديد',
            phone: phone || null,
            shopName: shopName || null,
            isActive: false,
            createdAt: serverTimestamp(),
            lastLogin: null,
            updatedAt: serverTimestamp()
          };
          
          await setDoc(doc(db, 'users', userId), retryUserData, { merge: true });
          console.log('✅ User successfully added on retry:', retryUserData);
        } catch (retryError) {
          console.error('❌ Failed to add user even on retry:', retryError);
          throw retryError;
        }
      }
      
      // محاولة إنشاء البيانات في Firebase (إذا كانت الصلاحيات متوفرة)
      try {
        const { shopService } = await import('@/integrations/firebase/services');
        
        let shopId = 'default-shop';
      try {
        console.log('Attempting to get shops');
        // محاولة الحصول على المحل الأول
        const shops = await shopService.getAll();
        console.log('Shops retrieved:', shops);
        if (shops.length > 0) {
          shopId = shops[0].id;
          console.log('Using existing shop:', shopId);
        } else {
          console.log('No shops found, creating default shop');
          // إنشاء محل افتراضي
            shopId = await shopService.create({
              name: shopName || 'المحل الافتراضي',
              logoUrl: null
            });
          }
        } catch (error) {
          console.error('Error getting/creating shop:', error);
          // استخدام ID افتراضي
          shopId = 'default-shop';
        }
        
        // إنشاء profile في Firebase
        await profileService.create({
          userId,
          shopId,
          role: 'user', // تغيير الدور الافتراضي إلى user
          fullName: 'مستخدم جديد',
          phone: null,
          approved: false // إضافة حالة الموافقة كـ false افتراضياً
        });

        // جلب الـ profile الجديد من Firebase
        const newProfile = await profileService.getById(userId);
        if (newProfile) {
          setProfile(newProfile);
          console.log('Updated with Firebase profile:', newProfile);
        }
      } catch (firebaseError) {
          console.log('Using local profile - Firebase unavailable');
          // نستخدم الـ profile المؤقت بصمت
        }
    } catch (error) {
      console.error('Error creating default profile:', error);
    }
  };

  useEffect(() => {
    console.log('Setting up auth state listener');
    
    // فحص المستخدم التجريبي في localStorage
    const demoUser = localStorage.getItem('demoUser');
    const demoProfile = localStorage.getItem('demoProfile');
    
    if (demoUser && demoProfile) {
      console.log('🔐 Found demo user in localStorage');
      try {
        const parsedUser = JSON.parse(demoUser);
        const parsedProfile = JSON.parse(demoProfile);
        setUser(parsedUser);
        setProfile(parsedProfile);
        setLoading(false);
        return;
      } catch (error) {
        console.error('Error parsing demo user data:', error);
        localStorage.removeItem('demoUser');
        localStorage.removeItem('demoProfile');
      }
    }
    
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      console.log('🔐 Auth state changed:', {
        uid: currentUser?.uid,
        email: currentUser?.email,
        emailVerified: currentUser?.emailVerified,
        timestamp: new Date().toISOString()
      });
      setUser(currentUser);
      
      if (currentUser) {
        console.log('📋 User authenticated, fetching profile for:', currentUser.uid);
        
        // إضافة timeout لعمليات الـ profile
        const profileTimeout = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Profile fetch timeout')), 5000)
        );
        
        try {
          await Promise.race([
            fetchProfile(currentUser.uid),
            profileTimeout
          ]);
          console.log('Profile fetched successfully');
          
          // التحقق من حالة الاشتراك بعد جلب البروفايل
          await checkSubscriptionStatus();
        } catch (error) {
          console.error('Error fetching profile:', error);
          console.log('Attempting to create default profile');
          
          try {
            await Promise.race([
              createDefaultProfile(currentUser.uid),
              profileTimeout
            ]);
            // التحقق من حالة الاشتراك بعد إنشاء البروفايل
            await checkSubscriptionStatus();
          } catch (defaultError) {
            console.error('Error creating default profile:', defaultError);
            // إنشاء profile مؤقت محلي
            setProfile({
              userId: currentUser.uid,
              shopId: 'temp-shop',
              role: 'user',
              fullName: 'مستخدم مؤقت',
              phone: null,
              createdAt: new Date(),
              updatedAt: new Date()
            });
            // التحقق من حالة الاشتراك حتى مع البروفايل المؤقت
            await checkSubscriptionStatus();
          }
        }
      } else {
        console.log('No user authenticated, setting profile to null');
        setProfile(null);
        setUserSubscription(null);
        setIsSubscriptionActive(false);
      }
      
      console.log('Setting loading to false');
      setLoading(false);
    });

    return () => {
      console.log('Cleaning up auth state listener');
      unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName?: string, phone?: string, shopName?: string) => {
    try {
      console.log('Starting user registration process...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('User created successfully:', userCredential.user.uid);
      
      // تحديث اسم المستخدم إذا تم توفيره
      if (fullName) {
        try {
          await updateProfile(userCredential.user, {
            displayName: fullName
          });
          console.log('Display name updated successfully');
        } catch (profileError) {
          console.error('Error updating display name:', profileError);
          // لا نوقف العملية إذا فشل تحديث الاسم
        }
      }

      // إنشاء profile للمستخدم الجديد مع البيانات الإضافية
      console.log('Creating user profile in Firestore...');
      await createDefaultProfile(userCredential.user.uid, fullName, phone, shopName);
      console.log('User registration completed successfully');
      
      return { error: null };
    } catch (error: any) {
      console.error('Sign up error:', error);
      
      // تحسين رسائل الخطأ
      let errorMessage = 'حدث خطأ أثناء التسجيل';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'البريد الإلكتروني مستخدم بالفعل';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'كلمة المرور ضعيفة جداً';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'البريد الإلكتروني غير صحيح';
      }
      
      return { error: { ...error, message: errorMessage } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting to sign in with:', email);
      
      // وضع تجريبي للمستخدم التجريبي
      if (email === "test@example.com" && password === "123456") {
        console.log('🔐 Using demo mode for test user');
        
        // إنشاء مستخدم وهمي
        const demoUser = {
          uid: 'demo-user-123',
          email: 'test@example.com',
          emailVerified: true
        } as User;
        
        // إنشاء profile وهمي
        const demoProfile: Profile = {
          userId: 'demo-user-123',
          shopId: 'demo-shop-001',
          role: 'user',
          fullName: 'مستخدم تجريبي',
          phone: '01000000000',
          approved: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          trialStarted: true,
          trialStartDate: new Date(),
          trialEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          trialExpired: false
        };
        
        // حفظ في localStorage
        localStorage.setItem('demoUser', JSON.stringify(demoUser));
        localStorage.setItem('demoProfile', JSON.stringify(demoProfile));
        
        // تحديث الحالة
        setUser(demoUser);
        setProfile(demoProfile);
        setLoading(false);
        
        console.log('🔐 Demo user signed in successfully');
        return { error: null };
      }
      
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log('🔐 Sign in successful:', result.user.uid);
      
      // فحص إذا كان المستخدم محذوف
      try {
        const deletedUserDoc = await getDoc(doc(db, 'deletedUsers', result.user.uid));
        if (deletedUserDoc.exists()) {
          console.log('🚫 User is deleted, signing out');
          await firebaseSignOut(auth);
          return { 
            error: { 
              code: 'auth/user-deleted',
              message: 'تم حذف هذا الحساب من قبل الإدارة. لا يمكنك تسجيل الدخول.' 
            } 
          };
        }
      } catch (deleteCheckError) {
        console.error('Error checking deleted users:', deleteCheckError);
        // في حالة فشل الفحص، نسمح بالدخول لتجنب منع المستخدمين الصحيحين
      }
      
      return { error: null };
    } catch (error: any) {
      console.error('🔐 Sign in error:', error);
      
      // إذا كان المستخدم التجريبي غير موجود، أنشئه
      if (email === "test@example.com" && error.code === 'auth/user-not-found') {
        console.log('🔐 Creating test user...');
        try {
          const createResult = await createUserWithEmailAndPassword(auth, email, password);
          console.log('🔐 Test user created:', createResult.user.uid);
          
          // إنشاء profile للمستخدم التجريبي
          await createDefaultProfile(createResult.user.uid, "مستخدم تجريبي", "01000000000", "متجر تجريبي");
          
          return { error: null };
        } catch (createError: any) {
          console.error('🔐 Error creating test user:', createError);
          return { error: createError };
        }
      }
      
      // تحسين رسائل الخطأ
      let errorMessage = 'حدث خطأ أثناء تسجيل الدخول';
      
      if (error.code === 'auth/invalid-credential') {
        errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'لا يوجد حساب بهذا البريد الإلكتروني';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'كلمة المرور غير صحيحة';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'تم تجاوز عدد المحاولات المسموح، حاول لاحقاً';
      }
      
      return { error: { ...error, message: errorMessage } };
    }
  };

  const signOut = async () => {
    try {
      // فحص إذا كان مستخدم تجريبي
      const demoUser = localStorage.getItem('demoUser');
      if (demoUser) {
        console.log('🔐 Signing out demo user');
        localStorage.removeItem('demoUser');
        localStorage.removeItem('demoProfile');
        setUser(null);
        setProfile(null);
        setLoading(false);
      } else {
        await firebaseSignOut(auth);
      }
      
      // التحقق من الصفحة الحالية لتحديد وجهة إعادة التوجيه
      const currentPath = window.location.pathname;
      
      if (currentPath.includes('/user/dashboard')) {
        // إعادة التوجيه إلى صفحة تسجيل دخول المستخدم
        window.location.href = '/user/login';
      } else {
        // إعادة التوجيه إلى الصفحة الرئيسية
        window.location.href = '/landing';
      }
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { error: null };
    } catch (error: any) {
      console.error('Password reset error:', error);
      
      // تحسين رسائل الخطأ
      let errorMessage = 'حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'لا يوجد حساب بهذا البريد الإلكتروني';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'البريد الإلكتروني غير صحيح';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'تم تجاوز عدد المحاولات المسموح، حاول لاحقاً';
      }
      
      return { error: { ...error, message: errorMessage } };
    }
  };

  const updateUserProfile = async (data: { fullName?: string; phone?: string }) => {
    if (!user || !profile) return;

    try {
      // تحديث Firebase Auth profile
      if (data.fullName) {
        await updateProfile(user, {
          displayName: data.fullName
        });
      }

      // تحديث Firestore profile
      await profileService.update(user.uid, {
        fullName: data.fullName || profile.fullName,
        phone: data.phone || profile.phone
      });

      // تحديث الـ state المحلي
      setProfile({
        ...profile,
        fullName: data.fullName || profile.fullName,
        phone: data.phone || profile.phone
      });
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const updateAvatarId = async (avatarId: string) => {
    if (!user || !profile) return;

    try {
      // تحديث Firestore profile
      await profileService.update(user.uid, {
        avatarId: avatarId
      });

      // تحديث الـ state المحلي
      setProfile({
        ...profile,
        avatarId: avatarId
      });
    } catch (error) {
      console.error('Error updating avatar:', error);
    }
  };

  const checkSubscriptionStatus = async () => {
    if (!user) {
      console.log('No user found for subscription check');
      setUserSubscription(null);
      setIsSubscriptionActive(false);
      return;
    }

    console.log('Checking subscription status for user:', user.uid);
    
    try {
      const { doc, getDoc } = await import('firebase/firestore');
      const { db } = await import('@/firebase');
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as UserWithSubscription;
        setUserSubscription(userData);
        
        // طباعة تفاصيل الاشتراك للتشخيص
        console.log('📊 Subscription Data Details:', {
          userId: user.uid,
          userEmail: user.email,
          subscription: userData.subscription,
          subscriptionExists: !!userData.subscription,
          planType: userData.subscription?.planType,
          isActive: userData.subscription?.isActive,
          startDate: userData.subscription?.startDate,
          endDate: userData.subscription?.endDate,
          activatedBy: userData.subscription?.activatedBy,
          activatedAt: userData.subscription?.activatedAt
        });
        
        // التحقق من صحة الاشتراك
        const isActive = isSubscriptionValid(userData.subscription);
        setIsSubscriptionActive(isActive);
        
        // طباعة نتيجة التحقق
        console.log('✅ Subscription Validation Result:', {
          userId: user.uid,
          isValid: isActive,
          reason: !userData.subscription ? 'No subscription data' :
                  !userData.subscription.isActive ? 'Subscription not active' :
                  userData.subscription.planType === 'lifetime' ? 'Lifetime plan' :
                  !userData.subscription.endDate ? 'No end date' :
                  new Date() > new Date(userData.subscription.endDate) ? 'Expired' : 'Valid'
        });
      } else {
        console.log('❌ User document not found in Firestore');
        setUserSubscription(null);
        setIsSubscriptionActive(false);
      }
    } catch (error) {
      console.error('Error checking subscription status:', error);
      setUserSubscription(null);
      setIsSubscriptionActive(false);
    }
  };

  const refreshProfile = async () => {
    if (!user) return;
    
    try {
      console.log('Refreshing profile for user:', user.uid);
      await fetchProfile(user.uid);
      await checkSubscriptionStatus();
    } catch (error) {
      console.error('Error refreshing profile:', error);
    }
  };

  // مراقبة تغييرات المستخدم وتحديث البيانات
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      
      if (firebaseUser) {
        console.log('User authenticated:', firebaseUser.uid);
        await fetchProfile(firebaseUser.uid);
        await checkSubscriptionStatus();
      } else {
        console.log('User signed out');
        setProfile(null);
        setUserSubscription(null);
        setIsSubscriptionActive(false);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // مراقبة تغييرات بيانات الاشتراك في الوقت الفعلي
  useEffect(() => {
    let unsubscribeSubscription: (() => void) | null = null;

    if (user?.uid) {
      const setupSubscriptionListener = async () => {
        try {
          const { doc, onSnapshot } = await import('firebase/firestore');
          const { db } = await import('@/firebase');
          
          const userDocRef = doc(db, 'users', user.uid);
          
          unsubscribeSubscription = onSnapshot(userDocRef, (docSnapshot) => {
            if (docSnapshot.exists()) {
              const userData = docSnapshot.data() as UserWithSubscription;
              console.log('Subscription data updated in real-time:', userData.subscription);
              
              setUserSubscription(userData);
              
              // التحقق من صحة الاشتراك
              const isActive = isSubscriptionValid(userData.subscription);
              setIsSubscriptionActive(isActive);
              
              console.log('Real-time subscription status:', {
                userId: user.uid,
                isActive,
                subscription: userData.subscription
              });
            }
          }, (error) => {
            console.error('Error in subscription listener:', error);
          });
        } catch (error) {
          console.error('Error setting up subscription listener:', error);
        }
      };

      setupSubscriptionListener();
    }

    return () => {
      if (unsubscribeSubscription) {
        unsubscribeSubscription();
      }
    };
  }, [user?.uid]);

  const value = {
    user,
    profile,
    userSubscription,
    isSubscriptionActive,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updateUserProfile,
    updateAvatarId,
    refreshProfile,
    checkSubscriptionStatus,
  };

  return (
    <FirebaseAuthContext.Provider value={value}>
      {children}
    </FirebaseAuthContext.Provider>
  );
};

// تصدير المكون
export { FirebaseAuthProvider };
