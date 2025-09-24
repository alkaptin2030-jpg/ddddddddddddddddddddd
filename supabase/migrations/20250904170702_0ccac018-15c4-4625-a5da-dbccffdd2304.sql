-- 1) ENUMs
create type provider_enum as enum ('vodafone_cash','etisalat_cash','orange_cash','instapay');
create type role_enum as enum ('admin','staff','merchant');
create type txn_type_enum as enum ('send','receive');
create type txn_status_enum as enum ('pending','approved','confirmed','failed','cancelled');

-- 2) جداول أساسية
create table shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  created_at timestamptz not null default now()
);

create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  shop_id uuid not null references shops(id) on delete cascade,
  role role_enum not null,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);
create index on profiles(shop_id);

-- خطوط المحل (SIM)
create table lines (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  provider provider_enum not null,
  msisdn text not null,
  label text,
  is_active boolean not null default true,
  daily_limit numeric(14,2) not null default 0,
  monthly_limit numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  unique(shop_id, provider, msisdn)
);
create index on lines(shop_id);
create index on lines(provider);

-- محافظ التجار
create table merchant_wallets (
  id uuid primary key default gen_random_uuid(),
  merchant_user_id uuid not null references auth.users(id) on delete cascade,
  provider provider_enum not null,
  msisdn text not null,
  label text,
  is_active boolean not null default true,
  daily_limit numeric(14,2) not null default 0,
  monthly_limit numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  unique(merchant_user_id, provider, msisdn)
);
create index on merchant_wallets(merchant_user_id);
create index on merchant_wallets(provider);

-- خطط و قواعد العمولة
create table commission_plans (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on commission_plans(shop_id);

create table commission_rules (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references commission_plans(id) on delete cascade,
  provider provider_enum not null,
  txn_type txn_type_enum not null,
  rate_type text not null check (rate_type in ('flat','percent')),
  rate_value numeric(10,4) not null default 0,
  min_commission numeric(14,2) not null default 0,
  max_commission numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
create index on commission_rules(plan_id);
create index on commission_rules(provider);

-- تعيين خطة عمولة افتراضية للمحل + تخصيص للتاجر اختياريًا
create table shop_commission_plan (
  shop_id uuid primary key references shops(id) on delete cascade,
  plan_id uuid not null references commission_plans(id) on delete cascade,
  effective_from date not null default current_date
);

create table merchant_commission_plan (
  merchant_user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id uuid not null references commission_plans(id) on delete cascade,
  effective_from date not null default current_date
);

-- المعاملات
create table transactions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  line_id uuid not null references lines(id) on delete restrict,
  merchant_user_id uuid not null references auth.users(id) on delete restrict,
  wallet_id uuid not null references merchant_wallets(id) on delete restrict,
  provider provider_enum not null,
  txn_type txn_type_enum not null,
  amount numeric(14,2) not null check (amount > 0),
  fee numeric(14,2) not null default 0,
  commission numeric(14,2) not null default 0,
  reference text,
  status txn_status_enum not null default 'confirmed',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
create index on transactions(shop_id);
create index on transactions(line_id);
create index on transactions(merchant_user_id);
create index on transactions(wallet_id);
create index on transactions(provider);
create index on transactions(created_at);

-- عدّادات يومية/شهرية (لخط/محفظة)
create table usage_counters (
  id bigserial primary key,
  scope text not null check (scope in ('line','wallet')),
  scope_id uuid not null,
  bucket text not null check (bucket in ('day','month')),
  period_date date not null,
  sent_total numeric(14,2) not null default 0,
  received_total numeric(14,2) not null default 0,
  unique(scope, scope_id, bucket, period_date)
);
create index on usage_counters(scope, scope_id);
create index on usage_counters(bucket, period_date);

-- تنبيهات
create table alerts (
  id bigserial primary key,
  shop_id uuid not null references shops(id) on delete cascade,
  scope text not null check (scope in ('line','wallet')),
  scope_id uuid not null,
  bucket text not null check (bucket in ('day','month')),
  level text not null check (level in ('warn80','limit100')),
  message text not null,
  created_at timestamptz not null default now()
);
create index on alerts(shop_id, created_at);

-- سجل تدقيق (Audit)
create table audit_log (
  id bigserial primary key,
  actor uuid references auth.users(id),
  action text not null,
  entity text,
  entity_id text,
  meta jsonb,
  created_at timestamptz not null default now()
);

-- 7) طلبات التاجر (Workflow موافقة)
create table transfer_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  provider provider_enum not null,
  wallet_id uuid not null references merchant_wallets(id) on delete cascade,
  txn_type txn_type_enum not null,
  amount numeric(14,2) not null check (amount>0),
  note text,
  status text not null check (status in ('pending','approved','rejected','completed')) default 'pending',
  approved_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on transfer_requests(shop_id);
create index on transfer_requests(requested_by);

-- 8) تفعيل RLS + سياسات مختارة
alter table profiles enable row level security;
alter table lines enable row level security;
alter table merchant_wallets enable row level security;
alter table transactions enable row level security;
alter table transfer_requests enable row level security;

create policy "profiles_self_or_same_shop" on profiles
for select using (
  user_id = auth.uid() or
  exists(select 1 from profiles p2 where p2.user_id = auth.uid() and p2.shop_id = profiles.shop_id)
);

create policy "lines_read_shop" on lines for select using (
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = lines.shop_id and p.role in ('admin','staff'))
);
create policy "lines_write_admin" on lines for all using (false) with check (
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = lines.shop_id and p.role='admin')
);

create policy "wallets_owner_read" on merchant_wallets for select using (
  merchant_user_id = auth.uid()
);
create policy "wallets_owner_write" on merchant_wallets for insert with check (
  merchant_user_id = auth.uid()
);
create policy "wallets_owner_update" on merchant_wallets for update using (
  merchant_user_id = auth.uid()
);

create policy "tx_read_merchant_or_shop" on transactions for select using (
  merchant_user_id = auth.uid() or
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = transactions.shop_id)
);
create policy "tx_insert_staff_only" on transactions for insert with check (
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = transactions.shop_id and p.role in ('admin','staff'))
);

create policy "tr_req_read" on transfer_requests for select using (
  requested_by = auth.uid() or
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = transfer_requests.shop_id)
);
create policy "tr_req_insert_merchant" on transfer_requests for insert with check (
  exists(select 1 from merchant_wallets w where w.id = wallet_id and w.merchant_user_id = auth.uid())
);
create policy "tr_req_update_staff" on transfer_requests for update using (
  exists(select 1 from profiles p where p.user_id = auth.uid() and p.shop_id = transfer_requests.shop_id and p.role in ('admin','staff'))
);