import React, { useState, useEffect } from "react";
import { User, Settings, LogOut, KeyRound, Shield } from "lucide-react";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { getAvatarById } from "@/utils/avatars";

interface ProfileIconProps {
  className?: string;
}

export function ProfileIcon({ className }: ProfileIconProps) {
  const { user, profile, signOut } = useFirebaseAuth();
  const navigate = useNavigate();
  const [showChangePassword, setShowChangePassword] = useState(false);

  if (!user) {
    return null;
  }

  // استخراج الأحرف الأولى من الاسم أو البريد الإلكتروني
  const getInitials = () => {
    if (profile?.fullName) {
      return profile?.fullName
        .split(" ")
        .map((name) => name.charAt(0))
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return "U";
  };

  // الحصول على صورة البروفيل الكرتونية
  const selectedAvatar = profile?.avatarId ? getAvatarById(profile.avatarId) : null;

  // مراقبة تغييرات البروفيل لإعادة التحديث
  useEffect(() => {
    console.log('Profile updated in ProfileIcon:', profile?.avatarId);
  }, [profile?.avatarId]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("خطأ في تسجيل الخروج:", error);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={`relative h-8 w-8 rounded-full p-0 hover:bg-transparent focus:ring-1 focus:ring-primary focus:ring-offset-1 transition-all duration-200 ${className}`}
          >
            <Avatar className="h-8 w-8 border border-border shadow-sm hover:shadow-md transition-all duration-200 hover:scale-105">
              {selectedAvatar ? (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-full overflow-hidden">
                  <div className="w-full h-full flex items-center justify-center scale-[2.5]">
                    {selectedAvatar.component}
                  </div>
                </div>
              ) : (
                <>
                  <AvatarImage
                    src={user.photoURL || undefined}
                    alt={profile?.fullName || user.email || "المستخدم"}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground font-semibold text-lg border-0">
                    {getInitials()}
                  </AvatarFallback>
                </>
              )}
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {profile?.fullName || "المستخدم"}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
              </p>
              {profile?.role && (
                <p className="text-xs leading-none text-muted-foreground">
                  الدور: {profile.role === "staff" ? "موظف" : profile.role === "merchant" ? "تاجر" : "مستخدم"}
                </p>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setShowChangePassword(true)}
            className="cursor-pointer"
          >
            <KeyRound className="mr-2 h-4 w-4" />
            <span>تغيير كلمة المرور</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => navigate('/profile-settings')}
            className="cursor-pointer"
          >
            <Settings className="mr-2 h-4 w-4" />
            <span>إعدادات البروفيل</span>
          </DropdownMenuItem>
          {(profile?.role === "admin" || profile?.role === "staff") && (
            <DropdownMenuItem 
              onClick={() => navigate('/admin')}
              className="cursor-pointer"
            >
              <Shield className="mr-2 h-4 w-4" />
              <span>لوحة الإدارة</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleSignOut}
            className="cursor-pointer text-red-600 focus:text-red-600"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>تسجيل الخروج</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangePasswordDialog
        open={showChangePassword}
        onOpenChange={setShowChangePassword}
      />
    </>
  );
}

export default ProfileIcon;