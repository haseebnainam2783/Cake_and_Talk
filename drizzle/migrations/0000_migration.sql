
-- Roles
create type public.app_role as enum ('admin');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
grant execute on function public.admin_exists() to anon, authenticated;

-- First account ever created becomes the owner/admin. Later sign-ups get no role.
create or replace function public.handle_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_first_admin after insert on auth.users
for each row execute function public.handle_first_admin();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- Settings (single row)
create table public.website_settings (
  id int primary key default 1 check (id = 1),
  bakery_name text not null default 'Cake & Talk',
  logo_url text,
  whatsapp_number text not null default '971527280698',
  instagram_handle text not null default 'cake_and_talk_dubai',
  instagram_url text not null default 'https://instagram.com/cake_and_talk_dubai',
  contact_email text,
  contact_phone text default '+971 52 728 0698',
  address text default 'Dubai, UAE',
  hero_headline text not null default 'Cakes & sweet moments, made with care.',
  hero_description text not null default 'Custom cakes and desserts, baked to order in Dubai. Delivered across the city or ready for pickup.',
  about_content text not null default 'Cake & Talk is a Dubai bakery making cakes, cupcakes, cakesicles, brownies and jar cakes to order. Every piece is made for a moment — a birthday, a thank-you, a Tuesday that needed something sweet. Tell us what you have in mind and we will take it from there.',
  business_info text default 'Orders are confirmed over WhatsApp.',
  delivery_info text not null default 'We deliver across Dubai. Pickup is also available — we will share the pickup details when we confirm your order on WhatsApp.',
  social_links jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.website_settings to anon, authenticated;
grant update on public.website_settings to authenticated;
grant all on public.website_settings to service_role;
alter table public.website_settings enable row level security;
create policy "settings public read" on public.website_settings for select to anon, authenticated using (true);
create policy "settings admin update" on public.website_settings for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
insert into public.website_settings (id) values (1);

-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  display_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger t_cat_upd before update on public.categories for each row execute function public.touch_updated_at();

-- Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  main_image_url text,
  base_price numeric(10,2) not null default 0,
  unit_label text,
  egg_option text not null default 'both' check (egg_option in ('both','regular_only','eggless_only')),
  eggless_surcharge numeric(10,2) not null default 0,
  allow_message boolean not null default true,
  allow_reference_image boolean not null default true,
  min_quantity int not null default 1,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_new boolean not null default false,
  is_available boolean not null default true,
  is_active boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger t_prod_upd before update on public.products for each row execute function public.touch_updated_at();
create index on public.products(category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  price numeric(10,2) not null default 0,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.product_flavors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  surcharge numeric(10,2) not null default 0,
  is_available boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.product_customizations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  description text,
  surcharge numeric(10,2) not null default 0,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.product_images(product_id);
create index on public.product_sizes(product_id);
create index on public.product_flavors(product_id);
create index on public.product_customizations(product_id);

-- catalog: public read active, admin write
do $$
declare t text;
begin
  foreach t in array array['categories','products','product_images','product_sizes','product_flavors','product_customizations'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admin write %1$s" on public.%1$I for all to authenticated using (public.has_role(auth.uid(),''admin'')) with check (public.has_role(auth.uid(),''admin''))', t);
  end loop;
end $$;
create policy "public read categories" on public.categories for select to anon, authenticated using (is_active);
create policy "public read products" on public.products for select to anon, authenticated using (is_active);
create policy "public read images" on public.product_images for select to anon, authenticated using (true);
create policy "public read sizes" on public.product_sizes for select to anon, authenticated using (true);
create policy "public read flavors" on public.product_flavors for select to anon, authenticated using (true);
create policy "public read customs" on public.product_customizations for select to anon, authenticated using (true);

-- Customers & orders (admin only; writes via server)
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  phone text not null,
  order_count int not null default 0,
  total_value numeric(12,2) not null default 0,
  first_order_at timestamptz,
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger t_cust_upd before update on public.customers for each row execute function public.touch_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  customer_email text not null,
  customer_phone text not null,
  fulfilment text not null check (fulfilment in ('delivery','pickup')),
  delivery_info jsonb,
  subtotal numeric(12,2) not null,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','confirmed','preparing','ready','completed','cancelled')),
  notes text,
  whatsapp_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger t_ord_upd before update on public.orders for each row execute function public.touch_updated_at();
create index on public.orders(customer_id);
create index on public.orders(created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size_label text,
  flavor_name text,
  egg_type text,
  customizations jsonb not null default '[]'::jsonb,
  cake_message text,
  design_notes text,
  reference_image_path text,
  quantity int not null,
  base_unit_price numeric(10,2) not null,
  additional_charges numeric(10,2) not null default 0,
  unit_price numeric(10,2) not null,
  line_total numeric(12,2) not null,
  created_at timestamptz not null default now()
);
create index on public.order_items(order_id);

do $$
declare t text;
begin
  foreach t in array array['customers','orders','order_items'] loop
    execute format('grant select, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admin all %1$s" on public.%1$I for all to authenticated using (public.has_role(auth.uid(),''admin'')) with check (public.has_role(auth.uid(),''admin''))', t);
  end loop;
end $$;

-- Seed categories
insert into public.categories (name, slug, image_url, display_order) values
('Cakes','cakes','/images/cat-cakes.jpg',1),
('Cup Cakes','cup-cakes','/images/cat-cupcakes.jpg',2),
('Cakesicles','cakesicles','/images/cat-cakesicles.jpg',3),
('Cake Pops','cake-pops','/images/cat-cakepops.jpg',4),
('Donuts','donuts','/images/cat-donuts.jpg',5),
('Brownies','brownies','/images/cat-brownies.jpg',6),
('Jar Cakes','jar-cakes','/images/cat-jarcakes.jpg',7);

-- Seed cake products (one per menu flavour). Prices are starting placeholders for the owner to edit.
with flavors(name, ord) as (values
 ('Vanilla',1),('Chocolate',2),('Carrot Cake',3),('Red Bee',4),('Mango',5),('Vancho',6),('Red Velvet',7),
 ('Choco Velvet',8),('Pistachio',9),('Choco Nut',10),('Black Forest',11),('White Forest',12),('Butterscotch',13),
 ('Chocolate Truffle',14),('Milky Nut',15),('Chocolate Fudge',16),('Tender Coconut',17),('Rafello',18),
 ('Ferraro Rocher',19),('Nutty Bubble',20),('Chocolate KitKat',21))
insert into public.products (category_id, name, slug, description, main_image_url, base_price, egg_option, display_order, is_featured, is_best_seller)
select (select id from public.categories where slug='cakes'),
  case when name ilike '%cake' then name else name || ' Cake' end,
  lower(regexp_replace(case when name ilike '%cake' then name else name || ' Cake' end, '[^a-zA-Z0-9]+', '-', 'g')),
  'Our ' || name || ' cake, baked to order. Choose your size, add a message, and share a design idea if you have one.',
  '/images/cat-cakes.jpg', 0, 'both', ord,
  name in ('Chocolate','Red Velvet','Pistachio','Ferraro Rocher'),
  name in ('Chocolate Truffle','Red Velvet')
from flavors;

insert into public.product_sizes (product_id, label, price, display_order)
select p.id, s.label, s.price, s.ord
from public.products p
cross join (values ('1 kg',150,1),('1.5 kg',220,2),('2 kg',290,3),('2.5 kg',360,4),('3 kg',430,5),('3.5 kg',500,6),('4 kg',570,7)) as s(label,price,ord)
where p.category_id = (select id from public.categories where slug='cakes');

insert into public.product_customizations (product_id, name, description, surcharge, display_order)
select p.id, c.name, c.descr, c.surcharge, c.ord
from public.products p
cross join (values
  ('Classic finish','Simple, elegant piping and finish',0,1),
  ('Theme design','Colours and decorations to match your theme',50,2),
  ('Premium custom design','Detailed custom work based on your reference',100,3)) as c(name,descr,surcharge,ord)
where p.category_id = (select id from public.categories where slug='cakes');

-- Other products
insert into public.products (category_id, name, slug, description, main_image_url, base_price, unit_label, egg_option, min_quantity, display_order, is_featured, is_new) values
((select id from public.categories where slug='cup-cakes'),'Cup Cakes','cup-cakes','Soft cupcakes finished with a swirl of cream. Priced per piece.','/images/cat-cupcakes.jpg',10,'per piece','both',6,1,true,false),
((select id from public.categories where slug='cakesicles'),'Cakesicles','cakesicles','Cake on a stick, dipped and decorated. Priced per piece.','/images/cat-cakesicles.jpg',12,'per piece','both',6,1,true,true),
((select id from public.categories where slug='cake-pops'),'Cake Pops','cake-pops','Bite-sized cake pops, dipped and finished by hand. Priced per piece.','/images/cat-cakepops.jpg',8,'per piece','both',6,1,false,true),
((select id from public.categories where slug='donuts'),'Donut','donut','Glazed donuts, made fresh. Priced per piece.','/images/cat-donuts.jpg',8,'per piece','both',6,1,false,false),
((select id from public.categories where slug='brownies'),'Brownie','brownie','Dense, fudgy brownies. Priced per piece.','/images/cat-brownies.jpg',8,'per piece','both',4,1,false,false),
((select id from public.categories where slug='brownies'),'Chocolate Fudge Brownie','chocolate-fudge-brownie','Extra-rich brownie with chocolate fudge. Priced per piece.','/images/cat-brownies.jpg',10,'per piece','both',4,2,false,false),
((select id from public.categories where slug='brownies'),'Nutty Brownie','nutty-brownie','Fudgy brownie loaded with nuts. Priced per piece.','/images/cat-brownies.jpg',10,'per piece','both',4,3,false,false),
((select id from public.categories where slug='jar-cakes'),'Jar Cakes','jar-cakes','Layers of sponge and cream in a jar. Priced per jar.','/images/cat-jarcakes.jpg',20,'per jar','both',1,1,true,false);

insert into public.product_flavors (product_id, name, display_order)
select (select id from public.products where slug='cup-cakes'), f, o from (values ('Vanilla',1),('Chocolate',2)) v(f,o);
insert into public.product_flavors (product_id, name, display_order)
select (select id from public.products where slug='jar-cakes'), f, o from (values ('Vanilla',1),('Chocolate',2),('Red Velvet',3),('Tender Coconut',4),('Chocolate Fudge Butterscotch',5),('Milky Nut',6),('Black Forest',7),('White Forest',8)) v(f,o);
