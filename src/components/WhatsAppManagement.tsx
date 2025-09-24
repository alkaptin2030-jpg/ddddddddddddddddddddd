import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  MessageCircle, 
  Phone, 
  Save, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  Copy,
  Eye,
  EyeOff
} from 'lucide-react';
import { 
  WhatsAppSettings,
  useWhatsAppSettings,
  validatePhoneNumber,
  createWhatsAppLink,
  formatPhoneNumber
} from '@/utils/whatsappService';
import { useToast } from '@/hooks/use-toast';

const WhatsAppManagement: React.FC = () => {
  const { settings, loading, error, updateSettings, refreshSettings } = useWhatsAppSettings();
  const { toast } = useToast();
  
  // حالة النموذج
  const [formData, setFormData] = useState<Partial<WhatsAppSettings>>({
    phoneNumber: '',
    defaultMessage: '',
    isEnabled: true
  });
  
  // حالات واجهة المستخدم
  const [isSaving, setIsSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewLink, setPreviewLink] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // تحديث النموذج عند تحميل الإعدادات
  useEffect(() => {
    if (settings) {
      setFormData({
        phoneNumber: settings.phoneNumber,
        defaultMessage: settings.defaultMessage,
        isEnabled: settings.isEnabled
      });
    }
  }, [settings]);

  // التحقق من صحة البيانات
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.phoneNumber?.trim()) {
      errors.phoneNumber = 'رقم الواتساب مطلوب';
    } else if (!validatePhoneNumber(formData.phoneNumber)) {
      errors.phoneNumber = 'رقم الواتساب غير صحيح (يجب أن يحتوي على 10-15 رقم)';
    }
    
    if (!formData.defaultMessage?.trim()) {
      errors.defaultMessage = 'الرسالة الافتراضية مطلوبة';
    } else if (formData.defaultMessage.length < 10) {
      errors.defaultMessage = 'الرسالة يجب أن تحتوي على 10 أحرف على الأقل';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // حفظ الإعدادات
  const handleSave = async () => {
    if (!validateForm()) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى تصحيح الأخطاء قبل الحفظ",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const success = await updateSettings(formData);
      if (success) {
        toast({
          title: "تم الحفظ بنجاح",
          description: "تم تحديث إعدادات الواتساب بنجاح",
          variant: "default"
        });
      } else {
        throw new Error('فشل في الحفظ');
      }
    } catch (error) {
      toast({
        title: "خطأ في الحفظ",
        description: "حدث خطأ أثناء حفظ الإعدادات",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  // معاينة الرابط
  const handlePreview = () => {
    if (formData.phoneNumber && formData.defaultMessage) {
      try {
        const link = createWhatsAppLink(formData.phoneNumber, formData.defaultMessage);
        setPreviewLink(link);
        setShowPreview(true);
      } catch (error) {
        toast({
          title: "خطأ في المعاينة",
          description: "تأكد من صحة رقم الواتساب",
          variant: "destructive"
        });
      }
    }
  };

  // نسخ الرابط
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(previewLink);
      toast({
        title: "تم النسخ",
        description: "تم نسخ الرابط إلى الحافظة",
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "خطأ في النسخ",
        description: "فشل في نسخ الرابط",
        variant: "destructive"
      });
    }
  };

  // تنسيق رقم الهاتف أثناء الكتابة
  const handlePhoneChange = (value: string) => {
    // السماح بالأرقام والرموز الأساسية فقط
    const cleaned = value.replace(/[^\d+]/g, '');
    setFormData(prev => ({ ...prev, phoneNumber: cleaned }));
    
    // إزالة خطأ التحقق عند التعديل
    if (validationErrors.phoneNumber) {
      setValidationErrors(prev => ({ ...prev, phoneNumber: '' }));
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            إدارة الواتساب
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="mr-2">جاري التحميل...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            إدارة الواتساب
          </CardTitle>
          <CardDescription>
            إدارة رقم الواتساب والرسائل الافتراضية المعروضة في جميع أنحاء الموقع
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* حالة الخدمة */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`h-3 w-3 rounded-full ${formData.isEnabled ? 'bg-green-500' : 'bg-red-500'}`} />
              <div>
                <p className="font-medium">حالة خدمة الواتساب</p>
                <p className="text-sm text-muted-foreground">
                  {formData.isEnabled ? 'مفعلة' : 'معطلة'}
                </p>
              </div>
            </div>
            <Switch
              checked={formData.isEnabled}
              onCheckedChange={(checked) => 
                setFormData(prev => ({ ...prev, isEnabled: checked }))
              }
            />
          </div>

          <Separator />

          {/* رقم الواتساب */}
          <div className="space-y-2">
            <Label htmlFor="phoneNumber" className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              رقم الواتساب
            </Label>
            <Input
              id="phoneNumber"
              type="tel"
              placeholder="مثال: 201000392539"
              value={formData.phoneNumber}
              onChange={(e) => handlePhoneChange(e.target.value)}
              className={validationErrors.phoneNumber ? 'border-red-500' : ''}
              dir="ltr"
            />
            {validationErrors.phoneNumber && (
              <p className="text-sm text-red-500">{validationErrors.phoneNumber}</p>
            )}
            <p className="text-sm text-muted-foreground">
              أدخل رقم الواتساب مع رمز الدولة (مثال: 201000392539 لمصر)
            </p>
          </div>

          {/* الرسالة الافتراضية */}
          <div className="space-y-2">
            <Label htmlFor="defaultMessage">الرسالة الافتراضية</Label>
            <Textarea
              id="defaultMessage"
              placeholder="مرحباً، أريد الاستفسار عن خدماتكم"
              value={formData.defaultMessage}
              onChange={(e) => {
                setFormData(prev => ({ ...prev, defaultMessage: e.target.value }));
                if (validationErrors.defaultMessage) {
                  setValidationErrors(prev => ({ ...prev, defaultMessage: '' }));
                }
              }}
              className={validationErrors.defaultMessage ? 'border-red-500' : ''}
              rows={4}
            />
            {validationErrors.defaultMessage && (
              <p className="text-sm text-red-500">{validationErrors.defaultMessage}</p>
            )}
            <p className="text-sm text-muted-foreground">
              هذه الرسالة ستظهر افتراضياً عند النقر على أزرار الواتساب
            </p>
          </div>

          {/* أزرار التحكم */}
          <div className="flex gap-3 pt-4">
            <Button 
              onClick={handleSave} 
              disabled={isSaving}
              className="flex items-center gap-2"
            >
              {isSaving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSaving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handlePreview}
              disabled={!formData.phoneNumber || !formData.defaultMessage}
              className="flex items-center gap-2"
            >
              {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              معاينة الرابط
            </Button>
            
            <Button 
              variant="outline" 
              onClick={refreshSettings}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              تحديث
            </Button>
          </div>

          {/* معاينة الرابط */}
          {showPreview && previewLink && (
            <Card className="bg-muted/50">
              <CardHeader>
                <CardTitle className="text-lg">معاينة رابط الواتساب</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-background rounded border font-mono text-sm break-all">
                  {previewLink}
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={copyLink}
                    className="flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    نسخ الرابط
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open(previewLink, '_blank')}
                    className="flex items-center gap-2"
                  >
                    <ExternalLink className="h-4 w-4" />
                    فتح في الواتساب
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* معلومات إضافية */}
          {settings && (
            <div className="pt-4 border-t">
              <h4 className="font-medium mb-3">معلومات الإعدادات</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">آخر تحديث:</span>
                  <Badge variant="outline" className="mr-2">
                    {settings.lastUpdated.toLocaleDateString('ar-EG')} - {settings.lastUpdated.toLocaleTimeString('ar-EG')}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">الحالة:</span>
                  <Badge variant={settings.isEnabled ? "default" : "secondary"} className="mr-2">
                    {settings.isEnabled ? 'مفعل' : 'معطل'}
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default WhatsAppManagement;