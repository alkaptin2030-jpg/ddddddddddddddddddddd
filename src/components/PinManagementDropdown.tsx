import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Settings, Banknote, Wallet, ChevronDown, Shield } from 'lucide-react';
import { ChangePinDialog } from '@/components/ChangePinDialog';
import { ChangeCashPinDialog } from '@/components/ChangeCashPinDialog';
import { ChangeWalletTotalPinDialog } from '@/components/ChangeWalletTotalPinDialog';

interface PinManagementDropdownProps {
  userId?: string;
}

export const PinManagementDropdown: React.FC<PinManagementDropdownProps> = ({ userId }) => {
  const [isChangePinDialogOpen, setIsChangePinDialogOpen] = useState(false);
  const [isChangeCashPinDialogOpen, setIsChangeCashPinDialogOpen] = useState(false);
  const [isChangeWalletTotalPinDialogOpen, setIsChangeWalletTotalPinDialogOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-1 hover:bg-gray-100 text-gray-700 text-xs transition-all duration-200 h-8 px-2 rounded-md hover:scale-105"
          >
            <Shield className="h-3 w-3" />
            <span className="text-xs font-medium whitespace-nowrap">إدارة</span>
            <ChevronDown className="h-2.5 w-2.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-200 shadow-lg rounded-md">
          <DropdownMenuItem
            onClick={() => setIsChangePinDialogOpen(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" />
            تغيير الرقم السري
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setIsChangeCashPinDialogOpen(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-purple-700 hover:bg-purple-50 cursor-pointer"
          >
            <Banknote className="h-3.5 w-3.5" />
            رقم درج النقدية
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setIsChangeWalletTotalPinDialogOpen(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-indigo-700 hover:bg-indigo-50 cursor-pointer"
          >
            <Wallet className="h-3.5 w-3.5" />
            رقم إجمالي المحفظة
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangePinDialog
        open={isChangePinDialogOpen}
        onOpenChange={setIsChangePinDialogOpen}
        userId={userId}
      />
      <ChangeCashPinDialog
        open={isChangeCashPinDialogOpen}
        onOpenChange={setIsChangeCashPinDialogOpen}
        userId={userId}
      />
      <ChangeWalletTotalPinDialog
        open={isChangeWalletTotalPinDialogOpen}
        onOpenChange={setIsChangeWalletTotalPinDialogOpen}
        userId={userId}
      />
    </>
  );
};