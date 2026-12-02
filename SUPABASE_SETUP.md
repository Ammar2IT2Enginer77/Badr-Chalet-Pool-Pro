# دليل ربط قاعدة البيانات السحابية (Supabase) لنظام الاستراحات والقاعات

يعمل المشروع محلياً في VS Code فوراً للتجربة، وعند النشر لعميل حقيقي اتبع الخطوات التالية:

## 1. تشغيل أوامر الجداول في SQL Editor
```sql
create table if not exists packages (
  id bigint primary key,
  name text not null,
  hours text default '',
  price numeric not null,
  badge text default '',
  description text default ''
);

create table if not exists booked_dates (
  date_str text primary key,
  status text not null,
  note text default ''
);

create table if not exists bank_accounts (
  id bigint primary key,
  bank_name text not null,
  account_number text not null,
  account_holder text default ''
);

create table if not exists bookings (
  id bigint primary key,
  booking_code text not null,
  booking_date text not null,
  package_name text default '',
  addons_text text default '',
  customer_name text default '',
  customer_phone text default '',
  guests_count text default '',
  total_price numeric default 0,
  deposit_amount numeric default 0,
  bank_name text default '',
  receipt_url text default '',
  notes text default '',
  status text default 'بانتظار التأكيد',
  created_at timestamptz default now()
);

alter table packages enable row level security;
alter table booked_dates enable row level security;
alter table bank_accounts enable row level security;
alter table bookings enable row level security;

create policy "Public access packages" on packages for all using (true) with check (true);
create policy "Public access booked_dates" on booked_dates for all using (true) with check (true);
create policy "Public access bank_accounts" on bank_accounts for all using (true) with check (true);
create policy "Public access bookings" on bookings for all using (true) with check (true);
```

## 2. مجلد حفظ سندات العربون (Storage)
أنشئ Bucket باسم `receipts` (Public) وأضف سياسة السماح بـ `SELECT` و `INSERT` للجميع (`anon`).

## 3. المفاتيح في `js/config.js`
ضع `Project URL` (بدون `/rest/v1/`) و `anon public key` في `supabaseUrl` و `supabaseAnonKey`.
