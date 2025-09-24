-- إضافة عمود الربح إلى جدول المعاملات
alter table transactions
  add column if not exists profit numeric(14,2) not null default 0;

-- تثبيت معادلة العمولة/الربح (استقبال 1%، إرسال 0%)
create or replace function fn_get_commission(
  p_plan uuid, p_provider provider_enum, p_txn_type txn_type_enum, p_amount numeric
) returns numeric language plpgsql as $$
begin
  if p_txn_type = 'send' then
    return 0;                 -- الإرسال مجانًا
  else
    return round(p_amount * 0.01, 2); -- الاستقبال 1%
  end if;
end $$;