-- إضافة عمود الربح إلى جدول المعاملات (إذا لم يكن موجودًا)
alter table transactions
  add column if not exists profit numeric(14,2) not null default 0;

-- تعديل وظيفة حساب العمولة لتكون 0% للإرسال و1% للاستقبال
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

-- إنشاء أو تعديل وظيفة rpc_record_transaction لتشمل حقل الربح
create or replace function rpc_record_transaction(
  p_line_id uuid,
  p_wallet_id uuid,
  p_merchant_user uuid,
  p_txn_type txn_type_enum,
  p_amount numeric,
  p_reference text default null
) returns jsonb language plpgsql security definer as $$
declare
  v_line record;
  v_wallet record;
  v_provider provider_enum;
  v_plan uuid;
  v_comm numeric;
  v_tx record;
begin
  -- التحقق من وجود الخط
  select * into v_line from lines where id = p_line_id;
  if not found then
    raise exception 'Line not found';
  end if;

  -- التحقق من وجود المحفظة
  select * into v_wallet from merchant_wallets where id = p_wallet_id;
  if not found then
    raise exception 'Wallet not found';
  end if;

  -- التحقق من تطابق المزود
  if v_line.provider <> v_wallet.provider then
    raise exception 'Provider mismatch between line and wallet';
  end if;

  v_provider := v_line.provider;

  -- الحصول على خطة العمولة الفعالة
  select fn_effective_plan_for_merchant(p_merchant_user) into v_plan;

  -- حساب العمولة
  select fn_get_commission(v_plan, v_provider, p_txn_type, p_amount) into v_comm;

  -- إدراج المعاملة مع تضمين حقل الربح
  insert into transactions(
    shop_id, line_id, merchant_user_id, wallet_id, provider,
    txn_type, amount, fee, commission, profit, reference, status, created_by
  ) values (
    v_line.shop_id, v_line.id, p_merchant_user, v_wallet.id, v_provider,
    p_txn_type, p_amount, 0, v_comm, v_comm, p_reference, 'confirmed', auth.uid()
  ) returning * into v_tx;

  -- إرجاع المعاملة المنشأة
  return to_jsonb(v_tx);
end $$;

-- إضافة سياسة القراءة للأدمن/الستاف ليشاهدوا معاملات الشوب
create policy if not exists "tx_read_merchant_or_shop" on transactions
for select using (
  merchant_user_id = auth.uid()
  or exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = transactions.shop_id)
);