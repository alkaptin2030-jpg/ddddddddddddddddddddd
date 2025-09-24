// خدمة إدارة الرقم السري لتصفير المعاملات
export class SecurityService {
  private static readonly SECRET_KEY_BASE = 'dashboard_secret_pin';

  // الحصول على مفتاح localStorage المناسب للمستخدم
  private static getSecretKey(userId?: string): string {
    return userId ? `${this.SECRET_KEY_BASE}_${userId}` : this.SECRET_KEY_BASE;
  }

  // حفظ الرقم السري (يتم تشفيره بسيط)
  static setSecretPin(pin: string, userId?: string): void {
    const encodedPin = btoa(pin); // تشفير بسيط
    localStorage.setItem(this.getSecretKey(userId), encodedPin);
  }

  // التحقق من وجود رقم سري محفوظ
  static hasSecretPin(userId?: string): boolean {
    return localStorage.getItem(this.getSecretKey(userId)) !== null;
  }

  // التحقق من صحة الرقم السري
  static verifySecretPin(pin: string, userId?: string): boolean {
    const savedPin = localStorage.getItem(this.getSecretKey(userId));
    if (!savedPin) return false;
    
    try {
      const decodedPin = atob(savedPin);
      return decodedPin === pin;
    } catch {
      return false;
    }
  }

  // إزالة الرقم السري (للاختبار فقط)
  static clearSecretPin(userId?: string): void {
    localStorage.removeItem(this.getSecretKey(userId));
  }
}