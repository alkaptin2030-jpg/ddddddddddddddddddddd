import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseAuth } from '@/contexts/FirebaseAuthContext';
import { X, Plus, Edit, Edit3, Trash2, Save, XCircle, DollarSign, Package, TrendingUp, Calculator, BookOpen, ChevronDown, Calendar, Clock, BarChart3, Target, Award, TrendingDown, AlertCircle, Info, Menu, ChevronLeft, ChevronRight } from 'lucide-react';

interface SalesDataDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SaleItem {
  id: string;
  productName: string;
  price: number;
  quantity: number;
  date: string;
  time: string;
}

interface NewProduct {
  productName: string;
  price: string;
  quantity: string;
}

export function SalesDataDialog({ isOpen, onClose }: SalesDataDialogProps) {
  const [salesData, setSalesData] = useState<SaleItem[]>([]);
  const [newProduct, setNewProduct] = useState<NewProduct>({ productName: '', price: '', quantity: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const { toast } = useToast();
  const { user } = useFirebaseAuth();

  // تحميل البيانات عند فتح الحوار أو تغيير المستخدم
  useEffect(() => {
    if (isOpen && user?.uid) {
      loadSalesData();
    }
  }, [isOpen, user?.uid]);

  const loadSalesData = () => {
    if (!user?.uid) {
      console.log('No user authenticated, cannot load sales data');
      return;
    }
    
    const today = new Date().toISOString().split('T')[0];
    const savedData = localStorage.getItem(`salesData_${user.uid}_${today}`);
    if (savedData) {
      setSalesData(JSON.parse(savedData));
    } else {
      setSalesData([]); // تأكد من إعادة تعيين البيانات إذا لم توجد بيانات للمستخدم
    }
  };

  const saveSalesData = (data: SaleItem[]) => {
    if (!user?.uid) {
      console.log('No user authenticated, cannot save sales data');
      return;
    }
    
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(`salesData_${user.uid}_${today}`, JSON.stringify(data));
    setSalesData(data);
  };

  const addProduct = () => {
    if (!newProduct.productName || !newProduct.price || !newProduct.quantity) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول",
        variant: "destructive",
      });
      return;
    }

    const now = new Date();
    const newItem: SaleItem = {
      id: Date.now().toString(),
      productName: newProduct.productName,
      price: parseFloat(newProduct.price),
      quantity: parseInt(newProduct.quantity),
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
    };

    const updatedData = [...salesData, newItem];
    saveSalesData(updatedData);
    setNewProduct({ productName: '', price: '', quantity: '' });
    
    toast({
      title: "تم بنجاح",
      description: "تم إضافة المنتج بنجاح",
    });
  };

  const deleteProduct = (id: string) => {
    const updatedData = salesData.filter(item => item.id !== id);
    saveSalesData(updatedData);
    
    toast({
      title: "تم الحذف",
      description: "تم حذف المنتج بنجاح",
    });
  };

  const startEdit = (item: SaleItem) => {
    setEditingId(item.id);
    setNewProduct({
      productName: item.productName,
      price: item.price.toString(),
      quantity: item.quantity.toString()
    });
  };

  const saveEdit = () => {
    if (!editingId) return;
    
    const updatedData = salesData.map(item => 
      item.id === editingId 
        ? {
            ...item,
            productName: newProduct.productName,
            price: parseFloat(newProduct.price),
            quantity: parseInt(newProduct.quantity)
          }
        : item
    );
    
    saveSalesData(updatedData);
    setEditingId(null);
    setNewProduct({ productName: '', price: '', quantity: '' });
    
    toast({
      title: "تم التحديث",
      description: "تم تحديث المنتج بنجاح",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setNewProduct({ productName: '', price: '', quantity: '' });
  };

  // حساب الإحصائيات
  const totalSales = salesData.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = salesData.reduce((sum, item) => sum + item.quantity, 0);
  const averagePrice = salesData.length > 0 ? totalSales / salesData.length : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-gray-800">
                  📊 بيانات المبيعات اليومية
                </DialogTitle>
                <p className="text-sm text-gray-600 mt-1">
                  إدارة وتتبع مبيعات اليوم - {new Date().toLocaleDateString('ar-EG')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSidebar(!showSidebar)}
                className="text-gray-600 hover:text-gray-800"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex h-full">
          {/* العمود الجانبي */}
          {showSidebar && (
            <div className="w-80 bg-gradient-to-b from-gray-50 to-white border-r border-gray-200 flex flex-col max-h-[80vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400">
              {/* إحصائيات سريعة */}
              <div className="p-4 border-b bg-white/50">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  إحصائيات اليوم
                </h3>
                
                {/* بطاقات الإحصائيات */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/80 p-3 rounded-lg border border-blue-100 text-center">
                    <Package className="h-5 w-5 mx-auto mb-1 text-blue-600" />
                    <div className="text-lg font-bold text-blue-700">{salesData.length}</div>
                    <div className="text-xs text-blue-500">معاملات</div>
                  </div>
                  <div className="bg-white/80 p-3 rounded-lg border border-green-100 text-center">
                    <Package className="h-5 w-5 mx-auto mb-1 text-green-600" />
                    <div className="text-lg font-bold text-green-700">{totalItems}</div>
                    <div className="text-xs text-green-500">قطع</div>
                  </div>
                  <div className="bg-white/80 p-3 rounded-lg border border-purple-100 text-center col-span-2">
                    <DollarSign className="h-5 w-5 mx-auto mb-1 text-purple-600" />
                    <div className="text-xl font-bold text-purple-700">{totalSales.toFixed(2)}</div>
                     <div className="text-xs text-purple-500">إجمالي المبيعات (جنيه)</div>
                  </div>
                </div>
              </div>

              {/* نموذج إضافة منتج */}
              <div className="p-4 border-b bg-white/30">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Plus className="h-4 w-4 text-green-600" />
                  {editingId ? 'تعديل المنتج' : 'إضافة منتج جديد'}
                </h3>
                
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="productName" className="text-sm font-medium text-gray-700">
                      اسم المنتج
                    </Label>
                    <Input
                      id="productName"
                      value={newProduct.productName}
                      onChange={(e) => setNewProduct({...newProduct, productName: e.target.value})}
                      placeholder="أدخل اسم المنتج"
                      className="mt-1"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                       <Label htmlFor="price" className="text-sm font-medium text-gray-700">
                         السعر (ج.م)
                       </Label>
                      <Input
                        id="price"
                        type="number"
                        value={newProduct.price}
                        onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                        placeholder="0.00"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="quantity" className="text-sm font-medium text-gray-700">
                        الكمية
                      </Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={newProduct.quantity}
                        onChange={(e) => setNewProduct({...newProduct, quantity: e.target.value})}
                        placeholder="1"
                        className="mt-1"
                      />
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {editingId ? (
                      <>
                        <Button onClick={saveEdit} size="sm" className="flex-1">
                          <Save className="h-4 w-4 mr-1" />
                          حفظ
                        </Button>
                        <Button onClick={cancelEdit} variant="outline" size="sm">
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <Button onClick={addProduct} size="sm" className="w-full">
                        <Plus className="h-4 w-4 mr-1" />
                        إضافة
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* نصائح سريعة */}
              <div className="p-4 flex-1 overflow-y-auto">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Info className="h-4 w-4 text-blue-600" />
                  نصائح للمبيعات
                </h3>
                
                <div className="space-y-3 text-sm">
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-blue-800">تحسين المبيعات</span>
                    </div>
                    <p className="text-blue-700">تتبع أفضل المنتجات مبيعاً وركز عليها</p>
                  </div>
                  
                  <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                    <div className="flex items-center gap-2 mb-1">
                      <Calculator className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-800">حساب الأرباح</span>
                    </div>
                    <p className="text-green-700">احسب هامش الربح لكل منتج</p>
                  </div>
                  
                  <div className="bg-purple-50 p-3 rounded-lg border border-purple-100">
                    <div className="flex items-center gap-2 mb-1">
                      <Award className="h-4 w-4 text-purple-600" />
                      <span className="font-medium text-purple-800">أهداف يومية</span>
                    </div>
                    <p className="text-purple-700">ضع أهدافاً يومية واعمل على تحقيقها</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* المحتوى الرئيسي */}
          <div className="flex-1 overflow-y-auto transition-all duration-300 ease-in-out max-h-[80vh] scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-blue-100 hover:scrollbar-thumb-blue-400">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  سجل المبيعات ({salesData.length} عنصر)
                </h2>
                
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date().toLocaleDateString('ar-EG')}</span>
                  <Clock className="h-4 w-4 ml-2" />
                  <span>{new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              {salesData.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                    <Package className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد مبيعات اليوم</h3>
                  <p className="text-gray-500 mb-4">ابدأ بإضافة أول منتج من العمود الجانبي</p>
                  <Button onClick={() => setShowSidebar(true)} variant="outline">
                    <Plus className="h-4 w-4 mr-2" />
                    إضافة منتج
                  </Button>
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="overflow-x-auto max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-green-300 scrollbar-track-green-100 hover:scrollbar-thumb-green-400">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">المنتج</th>
                           <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">السعر (ج.م)</th>
                           <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الكمية</th>
                           <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الإجمالي (ج.م)</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الوقت</th>
                          <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {salesData.map((item, index) => (
                          <tr key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.productName}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.price.toFixed(2)} ج.م</td>
                             <td className="px-4 py-3 text-sm text-gray-700">{item.quantity}</td>
                             <td className="px-4 py-3 text-sm font-medium text-green-600">
                               {(item.price * item.quantity).toFixed(2)} ج.م
                             </td>
                            <td className="px-4 py-3 text-sm text-gray-500">{item.time}</td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => startEdit(item)}
                                  className="h-8 w-8 p-0 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => deleteProduct(item.id)}
                                  className="h-8 w-8 p-0 text-red-600 hover:text-red-800 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ملاحظة */}
              <div className="mt-6 text-xs text-gray-500 text-center bg-gray-50/50 p-3 rounded border border-gray-200/40 space-y-1">
                <p className="font-medium text-gray-600">💰 نظام إدارة المبيعات اليومية</p>
                <p>• يتم حفظ البيانات تلقائياً لليوم الحالي: {new Date().toLocaleDateString('ar-EG')}</p>
                <p>• يمكنك إضافة وتعديل وحذف المنتجات حسب الحاجة</p>
                <p>• البيانات محفوظة محلياً في المتصفح</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}