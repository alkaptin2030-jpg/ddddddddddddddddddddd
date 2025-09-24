/**
 * تنسيق المبلغ المالي بالجنيه المصري
 * @param amount المبلغ المراد تنسيقه
 * @returns المبلغ منسقًا
 */
export function formatAmount(amount: number): string {
  return amount.toLocaleString('ar-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}