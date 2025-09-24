import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Receipt, Printer, X } from "lucide-react";

interface Transaction {
  id: string;
  type: 'transfer' | 'withdraw';
  sender_msisdn: string;
  receiver_msisdn: string;
  amount: number;
  commission: number;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
  updatedAt: string;
  reference?: string;
  note?: string;
  sender?: string;
  receiver?: string;
  txnType?: string;
}

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onPrint: () => void;
}

const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  transaction,
  onPrint
}) => {
  if (!transaction) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 border-green-200">مكتملة</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">قيد الانتظار</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800 border-red-200">فاشلة</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200">{status}</Badge>;
    }
  };

  const getTransactionTypeText = (type: string) => {
    return type === 'transfer' ? 'تحويل' : 'سحب';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const totalAmount = transaction.amount + transaction.commission;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto" dir="rtl">
        <DialogHeader className="text-center">
          <DialogTitle className="flex items-center justify-center gap-2 text-xl font-bold text-primary">
            <Receipt className="h-6 w-6" />
            إيصال المعاملة
          </DialogTitle>
        </DialogHeader>

        <Card className="border-2 border-primary/20">
          <CardContent className="p-6 space-y-4">
            {/* Header */}
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-primary">كاشي لينك</h3>
              <p className="text-sm text-muted-foreground">
                إيصال {getTransactionTypeText(transaction.type)}
              </p>
              {getStatusBadge(transaction.status)}
            </div>

            <Separator />

            {/* Transaction Details */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">رقم المعاملة:</span>
                <span className="text-sm font-mono">{transaction.id}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">من:</span>
                <span className="text-sm font-mono">{transaction.sender_msisdn}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">إلى:</span>
                <span className="text-sm font-mono">{transaction.receiver_msisdn}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">المبلغ:</span>
                <span className="text-sm font-semibold">{transaction.amount} جنيه</span>
              </div>

              {transaction.commission > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">العمولة:</span>
                  <span className="text-sm">{transaction.commission} جنيه</span>
                </div>
              )}

              <Separator />

              <div className="flex justify-between items-center font-bold text-lg">
                <span>الإجمالي:</span>
                <span className="text-primary">{totalAmount} جنيه</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">التاريخ:</span>
                <span className="text-sm">{formatDate(transaction.createdAt)}</span>
              </div>

              {transaction.reference && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">المرجع:</span>
                  <span className="text-sm font-mono">{transaction.reference}</span>
                </div>
              )}

              {transaction.note && (
                <div className="space-y-1">
                  <span className="text-sm font-medium text-muted-foreground">ملاحظة:</span>
                  <p className="text-sm bg-gray-50 p-2 rounded">{transaction.note}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-4">
          <Button
            onClick={onPrint}
            className="flex-1 bg-primary hover:bg-primary/90"
            size="lg"
          >
            <Printer className="h-4 w-4 ml-2" />
            طباعة الإيصال
          </Button>
          <Button
            onClick={onClose}
            variant="outline"
            size="lg"
            className="px-6"
          >
            <X className="h-4 w-4 ml-2" />
            إغلاق
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReceiptModal;