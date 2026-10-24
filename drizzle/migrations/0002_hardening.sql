-- Production hardening: storage buckets, safe bootstrap, atomic orders, and idempotency.

-- Buckets are created here because SQL migrations must work on a fresh project.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif']::text[]),
  ('references', 'references', false, 8388608, array['image/jpeg','image/png','image/webp','image/gif']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Remove the unsafe first-signup-wins bootstrap. Create the owner explicitly in the
-- Supabase dashboard, then run the one-time INSERT documented in README.md.
drop trigger if exists on_auth_user_created_first_admin on auth.users;
drop function if exists public.handle_first_admin();
drop function if exists public.admin_exists();

alter table public.orders add column if not exists client_request_id text;
create unique index if not exists orders_client_request_id_key on public.orders(client_request_id) where client_request_id is not null;

-- Counters are derived from non-cancelled orders, so cancellation stays consistent.
create or replace function public.refresh_customer_totals(p_customer_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.customers c set
    order_count = coalesce((select count(*) from public.orders o where o.customer_id = p_customer_id and o.status <> 'cancelled'), 0),
    total_value = coalesce((select sum(o.total) from public.orders o where o.customer_id = p_customer_id and o.status <> 'cancelled'), 0),
    first_order_at = (select min(o.created_at) from public.orders o where o.customer_id = p_customer_id and o.status <> 'cancelled'),
    last_order_at = (select max(o.created_at) from public.orders o where o.customer_id = p_customer_id and o.status <> 'cancelled'),
    updated_at = now()
  where c.id = p_customer_id;
end $$;

create or replace function public.refresh_customer_totals_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform public.refresh_customer_totals(old.customer_id); return old; end if;
  perform public.refresh_customer_totals(new.customer_id);
  if tg_op = 'UPDATE' and old.customer_id is distinct from new.customer_id then perform public.refresh_customer_totals(old.customer_id); end if;
  return new;
end $$;
drop trigger if exists t_refresh_customer_totals on public.orders;
create constraint trigger t_refresh_customer_totals after insert or update of status, total, customer_id or delete on public.orders deferrable initially deferred for each row execute function public.refresh_customer_totals_trigger();

-- One database transaction for customer, order, items, and WhatsApp message.
create or replace function public.create_order_transaction(
  p_order_number text,
  p_client_request_id text,
  p_customer jsonb,
  p_order jsonb,
  p_items jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
  existing_order public.orders%rowtype;
  item jsonb;
begin
  if p_client_request_id is not null then
    select * into existing_order from public.orders where client_request_id = p_client_request_id;
    if found then return jsonb_build_object('order_id', existing_order.id, 'order_number', existing_order.order_number, 'replayed', true); end if;
  end if;

  insert into public.customers(email, phone)
  values (p_customer->>'email', p_customer->>'phone')
  on conflict (email) do update set phone = excluded.phone, updated_at = now()
  returning id into v_customer_id;

  insert into public.orders(order_number, client_request_id, customer_id, customer_email, customer_phone, fulfilment, delivery_info, notes, subtotal, total, whatsapp_message)
  values (p_order_number, p_client_request_id, v_customer_id, p_customer->>'email', p_customer->>'phone', p_order->>'fulfilment', p_order->'delivery_info', nullif(p_order->>'notes',''), (p_order->>'subtotal')::numeric, (p_order->>'total')::numeric, p_order->>'whatsapp_message')
  returning id into v_order_id;

  for item in select * from jsonb_array_elements(p_items) loop
    insert into public.order_items(order_id, product_id, product_name, size_label, flavor_name, egg_type, customizations, cake_message, design_notes, reference_image_path, quantity, base_unit_price, additional_charges, unit_price, line_total)
    values (v_order_id, (item->>'product_id')::uuid, item->>'product_name', item->>'size_label', item->>'flavor_name', item->>'egg_type', coalesce(item->'customizations','[]'::jsonb), nullif(item->>'cake_message',''), nullif(item->>'design_notes',''), nullif(item->>'reference_image_path',''), (item->>'quantity')::int, (item->>'base_unit_price')::numeric, (item->>'additional_charges')::numeric, (item->>'unit_price')::numeric, (item->>'line_total')::numeric);
  end loop;
  perform public.refresh_customer_totals(v_customer_id);
  return jsonb_build_object('order_id', v_order_id, 'order_number', p_order_number, 'replayed', false);
exception when unique_violation then
  select * into existing_order from public.orders where client_request_id = p_client_request_id;
  if found then return jsonb_build_object('order_id', existing_order.id, 'order_number', existing_order.order_number, 'replayed', true); end if;
  raise;
end $$;
revoke all on function public.create_order_transaction(text,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.create_order_transaction(text,text,jsonb,jsonb,jsonb) to service_role;

-- Storage policies: media is publicly readable; references remain private and only
-- accept randomized uploads under uploads/ with the bucket's MIME/size limits.
drop policy if exists "anyone upload references" on storage.objects;
create policy "guest upload references" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'references' and (storage.foldername(name))[1] = 'uploads'
    and lower(storage.extension(name)) in ('jpg','jpeg','png','webp','gif'));
do $$ begin
  create policy "public read media" on storage.objects for select to anon, authenticated
    using (bucket_id = 'media');
exception when duplicate_object then null;
end $$;
