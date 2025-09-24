import { useEffect, useState } from 'react';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import { auth, db } from '@/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AuthTestPage() {
  const { user, profile, loading, signIn } = useFirebaseAuth();
  const [authState, setAuthState] = useState<any>(null);
  const [email, setEmail] = useState('alkaptin7878@mail.ru');
  const [password, setPassword] = useState('01123456');

  useEffect(() => {
    const checkAuthState = () => {
      setAuthState({
        contextUser: user ? {
          uid: user.uid,
          email: user.email,
          emailVerified: user.emailVerified
        } : null,
        contextProfile: profile,
        contextLoading: loading,
        firebaseCurrentUser: auth.currentUser ? {
          uid: auth.currentUser.uid,
          email: auth.currentUser.email,
          emailVerified: auth.currentUser.emailVerified
        } : null,
        timestamp: new Date().toISOString()
      });
    };

    checkAuthState();
    const interval = setInterval(checkAuthState, 2000);
    return () => clearInterval(interval);
  }, [user, profile, loading]);

  const handleTestLogin = async () => {
    console.log('🧪 Testing login with:', { email, password: '***' });
    try {
      const result = await signIn(email, password);
      console.log('🧪 Login result:', result);
    } catch (error) {
      console.error('🧪 Login error:', error);
    }
  };

  const testFirestoreConnection = async () => {
    console.log('🔥 Testing Firestore connection...');
    console.log('🔍 Current auth state:', {
      user: user ? { uid: user.uid, email: user.email } : null,
      firebaseCurrentUser: auth.currentUser ? { uid: auth.currentUser.uid, email: auth.currentUser.email } : null
    });
    
    try {
      if (!user && !auth.currentUser) {
        console.log('❌ No user logged in - please login first');
        alert('يرجى تسجيل الدخول أولاً لاختبار الاتصال مع Firestore');
        return;
      }

      const currentUser = user || auth.currentUser;
      console.log('✅ Using user:', currentUser?.email);

      // اختبار قراءة ملف المستخدم
      console.log('📖 Testing user document read...');
      const userDocRef = doc(db, 'users', currentUser!.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        console.log('✅ User document exists:', userDoc.data());
      } else {
        console.log('⚠️ User document does not exist, creating...');
        await setDoc(userDocRef, {
          email: currentUser!.email,
          uid: currentUser!.uid,
          createdAt: new Date(),
          role: 'user',
          isActive: true
        });
        console.log('✅ User document created');
      }

      // اختبار قراءة محافظ التاجر
      console.log('📖 Testing merchant wallet read...');
      const walletDocRef = doc(db, 'merchantWallets', `test_${currentUser!.uid}`);
      const walletDoc = await getDoc(walletDocRef);
      
      if (walletDoc.exists()) {
        console.log('✅ Wallet document exists:', walletDoc.data());
      } else {
        console.log('⚠️ Wallet document does not exist, creating test wallet...');
        await setDoc(walletDocRef, {
          merchantUserId: currentUser!.uid,
          walletName: 'محفظة تجريبية',
          balance: 0,
          createdAt: new Date()
        });
        console.log('✅ Test wallet created');
      }

      console.log('🎉 Firestore connection test completed successfully!');
      alert('تم اختبار الاتصال مع Firestore بنجاح! تحقق من وحدة التحكم للتفاصيل');

    } catch (error) {
      console.error('❌ Firestore connection error:', error);
      alert(`خطأ في الاتصال مع Firestore: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>🔐 اختبار حالة المصادقة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="أدخل البريد الإلكتروني"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
              />
            </div>
            
            <Button onClick={handleTestLogin} className="w-full" disabled={loading}>
              {loading ? 'جاري تسجيل الدخول...' : 'تسجيل دخول تجريبي'}
            </Button>
            
            {user && (
              <Button onClick={testFirestoreConnection} className="w-full" variant="outline">
                اختبار الاتصال مع Firestore
              </Button>
            )}
            
            <div className="bg-gray-100 p-4 rounded-lg">
              <h3 className="font-bold mb-2">حالة المصادقة الحالية:</h3>
              <pre className="text-sm overflow-auto">
                {JSON.stringify(authState, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}