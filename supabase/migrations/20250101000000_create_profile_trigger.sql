-- إنشاء trigger لإنشاء profile تلقائياً عند إنشاء مستخدم جديد
-- هذا يحل مشكلة تسجيل دخول الادمن

-- 1) إنشاء دالة لإنشاء profile تلقائياً
create or replace function public.handle_new_user()
returns trigger as $$
declare
  default_shop_id uuid;
begin
  -- إنشاء محل افتراضي إذا لم يكن موجود
  insert into shops (name, logo_url)
  values ('المحل الافتراضي', null)
  on conflict do nothing
  returning id into default_shop_id;
  
  -- إذا لم يتم إنشاء محل جديد، احصل على المحل الأول
  if default_shop_id is null then
    select id into default_shop_id from shops limit 1;
  end if;
  
  -- إنشاء profile للمستخدم الجديد
  insert into public.profiles (user_id, shop_id, role, full_name, phone)
  values (
    new.id,
    default_shop_id,
    'admin', -- افتراضياً admin
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  );
  
  return new;
end;
$$ language plpgsql security definer;

-- 2) إنشاء trigger
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3) إضافة بيانات تجريبية للاختبار
insert into shops (name, logo_url) 
values ('محل الاختبار', null)
on conflict do nothing;

-- 4) إنشاء مستخدم تجريبي للاختبار (إذا لم يكن موجود)
-- يمكنك استخدام هذا في Supabase Dashboard أو SQL Editor
/*
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_user_meta_data,
  is_super_admin,
  last_sign_in_at,
  raw_app_meta_data,
  is_sso_user,
  deleted_at
) values (
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'admin@test.com',
  crypt('123456', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"full_name": "مدير النظام", "phone": "01234567890"}',
  false,
  now(),
  '{"provider": "email", "providers": ["email"]}',
  false,
  null
) on conflict (email) do nothing;
*/

