// كود JavaScript لحذف المحافظ المحددة من localStorage
// يجب تشغيل هذا الكود في console المتصفح على صفحة http://localhost:8081/user/dashboard

let wallets = JSON.parse(localStorage.getItem('wallets') || '[]');
console.log('المحافظ الحالية:', wallets);

// حذف محفظة المدير وفالي
let updatedWallets = wallets.filter(wallet => 
  wallet.name !== 'المدير' && wallet.name !== 'فالي'
);

console.log('المحافظ بعد الحذف:', updatedWallets);

// حفظ المحافظ المحدثة
localStorage.setItem('wallets', JSON.stringify(updatedWallets));

// حذف أرصدة المحافظ المحذوفة من walletBalances
let walletBalances = JSON.parse(localStorage.getItem('walletBalances') || '{}');
let deletedWalletIds = wallets.filter(w => w.name === 'المدير' || w.name === 'فالي').map(w => w.id);
deletedWalletIds.forEach(id => delete walletBalances[id]);
localStorage.setItem('walletBalances', JSON.stringify(walletBalances));

console.log('تم حذف المحافظ بنجاح!');
location.reload(); // إعادة تحميل الصفحة لتحديث الواجهة