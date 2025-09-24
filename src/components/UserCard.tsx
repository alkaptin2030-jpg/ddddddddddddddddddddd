import React, { useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { User, Calendar, Settings, Crown, Clock, Infinity, Gift, Zap, Mail } from 'lucide-react';
import { UserWithSubscription, SubscriptionPlan } from '../utils/subscriptionService';

interface UserCardProps {
  user: UserWithSubscription;
  onActivateSubscription?: (userId: string, planType: SubscriptionPlan) => void;
  onDeactivateSubscription?: (userId: string) => void;
  onToggleUserStatus?: (userId: string) => void;
  onDeleteUser?: (userId: string) => void;
}

const UserCard: React.FC<UserCardProps> = ({
  user,
  onActivateSubscription,
  onDeactivateSubscription,
  onDeleteUser
}) => {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(SubscriptionPlan.MONTHLY);
  const [showPlanSelector, setShowPlanSelector] = useState(false);
  const getPlanIcon = (planType: SubscriptionPlan) => {
    switch (planType) {
      case SubscriptionPlan.LIFETIME:
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case SubscriptionPlan.YEARLY:
        return <Gift className="w-4 h-4 text-blue-500" />;
      case SubscriptionPlan.MONTHLY:
        return <Zap className="w-4 h-4 text-green-500" />;
      default:
        return null;
    }
  };

  const getPlanDisplayName = (planType: SubscriptionPlan) => {
    switch (planType) {
      case SubscriptionPlan.MONTHLY:
        return 'شهرية';
      case SubscriptionPlan.YEARLY:
        return 'سنوية';
      case SubscriptionPlan.LIFETIME:
        return 'مدى الحياة';
      default:
        return 'غير محدد';
    }
  };

  const formatDate = (date: any) => {
    if (!date) return 'غير محدد';
    const dateObj = date.toDate ? date.toDate() : new Date(date);
    return dateObj.toLocaleDateString('ar-EG');
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                {user.displayName || 'غير محدد'}
              </h3>
              <div className="flex items-center text-sm text-gray-500">
                <Mail className="w-3 h-3 ml-1" />
                {user.email}
              </div>
            </div>
          </div>
          <Badge variant={user.isActive ? "default" : "secondary"}>
            {user.isActive ? 'نشط' : 'غير نشط'}
          </Badge>
        </div>

        {user.subscription && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2 space-x-reverse">
                {getPlanIcon(user.subscription.planType)}
                <span className="text-sm font-medium">
                  {getPlanDisplayName(user.subscription.planType)}
                </span>
              </div>
              <Badge variant={user.subscription.isActive ? "default" : "destructive"}>
                {user.subscription.isActive ? 'مفعل' : 'منتهي'}
              </Badge>
            </div>
            <div className="text-xs text-gray-600">
              <div className="flex items-center mb-1">
                <Calendar className="w-3 h-3 ml-1" />
                البداية: {formatDate(user.subscription.startDate)}
              </div>
              {user.subscription.endDate && (
                <div className="flex items-center">
                  <Calendar className="w-3 h-3 ml-1" />
                  النهاية: {formatDate(user.subscription.endDate)}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {/* اختيار نوع الباقة */}
          {onActivateSubscription && showPlanSelector && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="mb-2">
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  اختر نوع الباقة:
                </label>
                <Select value={selectedPlan} onValueChange={(value) => setSelectedPlan(value as SubscriptionPlan)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="اختر نوع الباقة" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SubscriptionPlan.MONTHLY}>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Clock className="w-4 h-4" />
                        <span>شهرية</span>
                      </div>
                    </SelectItem>
                    <SelectItem value={SubscriptionPlan.YEARLY}>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Calendar className="w-4 h-4" />
                        <span>سنوية</span>
                      </div>
                    </SelectItem>
                    <SelectItem value={SubscriptionPlan.LIFETIME}>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Infinity className="w-4 h-4" />
                        <span>مدى الحياة</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex space-x-2 space-x-reverse">
                <Button
                  size="sm"
                  onClick={() => {
                    onActivateSubscription(user.id, selectedPlan);
                    setShowPlanSelector(false);
                  }}
                  className="flex-1"
                >
                  تأكيد التفعيل
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowPlanSelector(false)}
                  className="flex-1"
                >
                  إلغاء
                </Button>
              </div>
            </div>
          )}

          {/* الأزرار الرئيسية */}
          <div className="flex space-x-2 space-x-reverse">
            {onActivateSubscription && !showPlanSelector && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPlanSelector(true)}
                className="flex-1"
              >
                تفعيل الاشتراك
              </Button>
            )}
            {onDeactivateSubscription && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDeactivateSubscription(user.id)}
                className="flex-1"
              >
                إلغاء الاشتراك
              </Button>
            )}
            {onDeleteUser && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => onDeleteUser(user.id)}
              >
                <Settings className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserCard;