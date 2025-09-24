import { createContext, useContext, useState, useEffect } from 'react';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';

interface ShopContextType {
  shopId: string | null;
  shopName: string | null;
  loading: boolean;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { profile, loading: authLoading } = useFirebaseAuth();
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopName, setShopName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && profile) {
      setShopId(profile.shopId);
      setShopName('المحل الافتراضي'); // يمكن تحديث هذا لاحقًا لجلب اسم المحل من قاعدة البيانات
      setLoading(false);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [profile, authLoading]);

  const value = {
    shopId,
    shopName,
    loading,
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const context = useContext(ShopContext);
  if (context === undefined) {
    // إذا لم يتم استخدام السياق داخل ShopProvider، نعيد قيمة افتراضية
    return {
      shopId: null,
      shopName: null,
      loading: false
    };
  }
  return context;
}