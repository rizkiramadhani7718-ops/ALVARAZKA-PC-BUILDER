-- =====================================================================
-- ALVARAZKA PC BUILDER: skema database + keamanan (RLS)
-- Jalankan SELURUH file ini sekali di Supabase > SQL Editor > New query.
-- =====================================================================

create table public.profiles (id uuid primary key references auth.users on delete cascade, full_name text, role text not null default 'customer' check (role in ('admin','customer')));
create table public.services (id uuid primary key default gen_random_uuid(), category text not null, name text not null, price int not null check (price >= 0), features text[] not null default '{}', note text, active boolean not null default true, sort int not null default 0);
create table public.orders (
  id uuid primary key default gen_random_uuid(), order_no text unique not null, tracking_code text not null,
  customer_name text not null, whatsapp text not null, email text, brand text, specs text, complaint text,
  fulfillment text not null check (fulfillment in ('antar','jemput')), address text, notes text,
  extra_fee int not null default 0 check (extra_fee >= 0), total int not null,
  payment_status text not null default 'belum_dibayar' check (payment_status in ('belum_dibayar','menunggu_verifikasi','berhasil','ditolak')),
  status text not null default 'order_diterima', eta date, tech_note text, created_at timestamptz not null default now());
create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade, service_id uuid references services on delete set null, name text not null, price int not null);
create table public.invoices (id uuid primary key default gen_random_uuid(), invoice_no text unique not null, order_id uuid unique not null references orders on delete cascade, created_at timestamptz not null default now());
create table public.payments (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade, method text not null check (method in ('qris','transfer')), proof_path text, status text not null default 'menunggu_verifikasi' check (status in ('menunggu_verifikasi','berhasil','ditolak')), created_at timestamptz not null default now());
create table public.order_status_history (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade, status text not null, note text, created_at timestamptz not null default now());
create table public.store_settings (key text primary key, value text);

-- Helper: apakah pengguna login adalah admin
create function public.is_admin() returns boolean language sql security definer stable set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- Profil otomatis untuk user baru (role default: customer)
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Catat riwayat saat status pengerjaan berubah
create function public.log_status() returns trigger language plpgsql security definer set search_path = public as
$$ begin if new.status is distinct from old.status then insert into order_status_history (order_id, status, note) values (new.id, new.status, new.tech_note); end if; return new; end $$;
create trigger t_log after update of status on orders for each row execute function public.log_status();

-- Sinkronkan status pembayaran ke order (hanya admin yang bisa mengubah payments.status)
create function public.sync_payment() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  update orders set payment_status = new.status where id = new.order_id;
  if new.status = 'berhasil' then update orders set status = 'pembayaran_terverifikasi' where id = new.order_id and status in ('order_diterima','menunggu_pembayaran'); end if;
  return new; end $$;
create trigger t_pay after insert or update of status on payments for each row execute function public.sync_payment();

-- ============ FUNGSI UNTUK PELANGGAN TANPA AKUN (harga dihitung di server) ============
create function public.create_order(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare s services; v_no text; v_code text; v_id uuid; v_n int;
begin
  perform pg_advisory_xact_lock(7770001);
  if length(trim(coalesce(p->>'name',''))) < 2 or coalesce(p->>'whatsapp','') !~ '^[0-9+]{9,16}$' then raise exception 'Nama atau nomor WhatsApp tidak valid'; end if;
  if coalesce(p->>'fulfillment','') not in ('antar','jemput') then raise exception 'Pilihan antar/jemput tidak valid'; end if;
  select * into s from services where id = (p->>'service_id')::uuid and active;
  if not found then raise exception 'Layanan tidak tersedia'; end if;
  if p->>'fulfillment' = 'jemput' and length(trim(coalesce(p->>'address',''))) < 5 then raise exception 'Alamat wajib diisi untuk penjemputan'; end if;
  select count(*) + 1 into v_n from orders where (created_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date;
  v_no := 'ALV-' || to_char(now() at time zone 'Asia/Jakarta','YYYYMMDD') || '-' || lpad(v_n::text, 3, '0');
  v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into orders (order_no, tracking_code, customer_name, whatsapp, email, brand, specs, complaint, fulfillment, address, notes, total)
  values (v_no, v_code, left(trim(p->>'name'),100), p->>'whatsapp', left(p->>'email',120), left(p->>'brand',100), left(p->>'specs',1000), left(p->>'complaint',1000), p->>'fulfillment', left(p->>'address',500), left(p->>'notes',1000), s.price) returning id into v_id;
  insert into order_items (order_id, service_id, name, price) values (v_id, s.id, s.name, s.price);
  insert into invoices (invoice_no, order_id) values ('INV-' || v_no, v_id);
  insert into order_status_history (order_id, status, note) values (v_id, 'order_diterima', 'Order diterima');
  return jsonb_build_object('order_no', v_no, 'tracking_code', v_code);
end $$;

create function public.track_order(p_no text, p_code text) returns jsonb language plpgsql security definer stable set search_path = public as $$
declare o orders;
begin
  select * into o from orders where order_no = upper(trim(p_no)) and tracking_code = upper(trim(p_code));
  if not found then return null; end if;
  return jsonb_build_object('order_no', o.order_no, 'customer_name', o.customer_name, 'whatsapp', o.whatsapp, 'created_at', o.created_at, 'status', o.status, 'payment_status', o.payment_status, 'eta', o.eta, 'tech_note', o.tech_note, 'extra_fee', o.extra_fee, 'total', o.total,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'price', price)), '[]') from order_items where order_id = o.id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('status', status, 'note', note, 'at', created_at) order by created_at), '[]') from order_status_history where order_id = o.id),
    'invoice_no', (select invoice_no from invoices where order_id = o.id),
    'method', (select method from payments where order_id = o.id order by created_at desc limit 1));
end $$;

create function public.submit_payment(p_no text, p_code text, p_method text, p_path text) returns void language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where order_no = upper(trim(p_no)) and tracking_code = upper(trim(p_code));
  if not found then raise exception 'Order tidak ditemukan'; end if;
  if o.payment_status = 'berhasil' then raise exception 'Pembayaran sudah terverifikasi'; end if;
  if p_method not in ('qris','transfer') or p_path !~ ('^' || o.order_no || '/') then raise exception 'Data pembayaran tidak valid'; end if;
  insert into payments (order_id, method, proof_path) values (o.id, p_method, p_path);
end $$;
grant execute on function public.create_order(jsonb), public.track_order(text,text), public.submit_payment(text,text,text,text) to anon, authenticated;

-- ============ ROW LEVEL SECURITY ============
alter table profiles enable row level security; alter table services enable row level security; alter table orders enable row level security;
alter table order_items enable row level security; alter table invoices enable row level security; alter table payments enable row level security;
alter table order_status_history enable row level security; alter table store_settings enable row level security;
create policy profiles_self on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_admin on profiles for all using (is_admin()) with check (is_admin());
create policy services_read on services for select using (active or is_admin());
create policy services_admin on services for all using (is_admin()) with check (is_admin());
create policy settings_read on store_settings for select using (true);
create policy settings_admin on store_settings for all using (is_admin()) with check (is_admin());
-- Tabel pesanan: TIDAK ada akses publik. Hanya admin (pelanggan lewat fungsi di atas).
create policy orders_admin on orders for all using (is_admin()) with check (is_admin());
create policy items_admin on order_items for all using (is_admin()) with check (is_admin());
create policy invoices_admin on invoices for all using (is_admin()) with check (is_admin());
create policy payments_admin on payments for all using (is_admin()) with check (is_admin());
create policy history_admin on order_status_history for all using (is_admin()) with check (is_admin());

-- Realtime: dashboard admin otomatis terbarui saat ada order/pembayaran baru
alter publication supabase_realtime add table public.orders, public.payments;

-- ============ STORAGE ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('proofs','proofs',false,3145728,array['image/jpeg','image/png','image/webp']),
  ('store','store',true,2097152,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy proofs_upload on storage.objects for insert to anon, authenticated with check (bucket_id = 'proofs');
create policy proofs_admin_read on storage.objects for select to authenticated using (bucket_id = 'proofs' and public.is_admin());
create policy store_admin on storage.objects for all to authenticated using (bucket_id = 'store' and public.is_admin()) with check (bucket_id = 'store' and public.is_admin());

-- ============ DATA AWAL (harga sesuai poster) ============
insert into services (category, name, price, features, note, sort) values
 ('Maintenance','Maintenance Paket Standar',150000,array['Cleaning Hardware Tanpa Bongkar','Cleaning Debu Dari Casing','Ganti Pasta Processor'],null,1),
 ('Maintenance','Maintenance Paket Plus',250000,array['Cleaning Hardware (Bongkar Sebagian Komponen)','Cleaning Debu Dari Casing','Ganti Pasta Processor'],null,2),
 ('Maintenance','Maintenance Paket Prime',350000,array['Cleaning Hardware','Bongkar Seluruh Hardware','Cleaning Casing Luar Dalam','Setup Kabel','Ganti Pasta Processor'],null,3),
 ('Install Ulang','Install Ulang Tanpa Aktivasi',150000,array['Install ulang komputer'],null,4),
 ('Install Ulang','Install Ulang Plus Aktivasi',300000,array['Windows 11 Pro Original','MS Office 2026/2019/2021 Professional Plus Original'],null,5),
 ('Rakit / Upgrade','Rakit / Upgrade Komputer',500000,array['Setup Kabel','Install Windows & Office Original'],'Di luar harga part',6);
insert into store_settings (key, value) values ('wa','088999880908'),('store_name','ALVARAZKA PC BUILDER'),('bank_name',''),('bank_account',''),('bank_holder',''),('qris_url',''),('logo_url','');
-- Jadikan akun Anda admin (setelah membuat user di Authentication > Users):
--   update profiles set role = 'admin' where id = (select id from auth.users where email = 'EMAIL_ANDA');
