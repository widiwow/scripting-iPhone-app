-- Pagos. La app solo puede PEDIR un pago; el resultado lo escribe el webhook
-- verificado (service_role). Cada paso es idempotente.

create function public.create_payment(p_booking uuid, p_idempotency_key text) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); b public.bookings; p public.payments;
begin
  select * into b from public.bookings where id = p_booking and client_id = u.id for update;
  if b.id is null then raise exception 'Contratación no encontrada.' using errcode = 'P0002'; end if;
  if b.status <> 'payment_pending' then raise exception 'Esta contratación no tiene un pago pendiente.'; end if;
  -- Reutiliza el intento abierto: evita dos órdenes de pago para lo mismo.
  select * into p from public.payments where booking_id = b.id and status in ('created', 'pending')
    and provider = (select payment_provider from public.platform_settings) limit 1;
  if p.id is not null then return p; end if;
  insert into public.payments (booking_id, payer_id, provider, amount, idempotency_key)
  values (b.id, u.id, (select payment_provider from public.platform_settings), b.total, p_idempotency_key) returning * into p;
  return p;
exception when unique_violation then raise exception 'Identificador de pago repetido.' using errcode = '23505';
end $$;

create function public.apply_payment_event(
  p_provider public.payment_provider, p_event_id text, p_payment uuid, p_external_id text,
  p_status public.payment_status, p_amount int, p_currency text, p_payload jsonb default '{}'
) returns text language plpgsql security definer set search_path = '' as $$
declare p public.payments; b public.bookings; ev bigint; result text; link text;
begin
  -- Mismo orden de bloqueo que el resto del sistema: contratación → pago.
  select b0.* into b from public.bookings b0 join public.payments p0 on p0.booking_id = b0.id where p0.id = p_payment for update of b0;
  select * into p from public.payments where id = p_payment and provider = p_provider for update;
  if p.id is null then raise exception 'Pago desconocido.' using errcode = 'P0002'; end if;
  insert into public.payment_events (payment_id, provider, provider_event_id, reported_status, reported_amount, outcome, payload)
  values (p.id, p_provider, p_event_id, p_status, p_amount, 'processing', p_payload)
  on conflict (provider, provider_event_id) do nothing returning id into ev;
  if ev is null then return 'duplicate'; end if;
  link := '/booking/' || b.id;

  if p.status in ('approved', 'refunded', 'partially_refunded') and p_status <> 'charged_back' then
    result := 'ignored_final_state'; -- un evento atrasado no degrada un pago cerrado
  elsif p_status = 'approved' and (p_amount is distinct from p.amount or p_currency is distinct from p.currency) then
    update public.payments set status = 'amount_mismatch', external_id = p_external_id where id = p.id;
    perform public.notify_admins('payment_alert', 'Monto de pago no coincide', b.code, '/admin/payments');
    result := 'amount_mismatch';
  elsif p_status = 'approved' then
    update public.payments set status = 'approved', external_id = p_external_id, approved_at = now() where id = p.id;
    if b.status = 'payment_pending' then
      perform public.move_booking(b.id, 'payment_confirmed', 'system', 'Pago verificado con el proveedor');
      update public.payments set status = 'cancelled' where booking_id = b.id and id <> p.id and status in ('created', 'pending');
      perform public.notify_user(b.client_id, 'payment_confirmed', 'Pago confirmado', b.code || ' · ' || b.service_name, link);
      perform public.notify_user(b.professional_id, 'payment_confirmed', 'Pago confirmado', 'Ya puedes programar la visita de ' || b.code, link);
      result := 'applied';
    else
      -- Pago duplicado o de una contratación cancelada: se devuelve completo.
      insert into public.refunds (payment_id, booking_id, amount, reason, provider)
      values (p.id, b.id, p.amount, 'Pago duplicado o fuera de plazo', p.provider);
      perform public.notify_admins('payment_alert', 'Pago fuera de estado', b.code || ' generó un reembolso automático', '/admin/payments');
      result := 'auto_refund';
    end if;
  elsif p_status = 'charged_back' then
    update public.payments set status = 'charged_back' where id = p.id;
    perform public.notify_admins('payment_alert', 'Contracargo recibido', b.code, '/admin/payments');
    result := 'charged_back';
  else
    update public.payments set status = p_status, external_id = coalesce(p_external_id, external_id) where id = p.id;
    result := 'applied';
  end if;
  update public.payment_events set outcome = result where id = ev;
  return result;
end $$;

-- Liquidaciones (liberaciones y reembolsos). claim_* toma cada tarea una sola vez;
-- si un proceso muere, se puede retomar tras 10 minutos con la misma clave del proveedor.
create function public.claim_settlements(p_booking uuid default null)
returns table (kind text, id uuid, booking_id uuid, provider public.payment_provider, external_payment_id text, amount int, payment_amount int)
language plpgsql security definer set search_path = '' as $$
begin
  return query
  with r as (
    update public.refunds x set status = 'processing', claimed_at = now()
    where x.id in (select y.id from public.refunds y where (p_booking is null or y.booking_id = p_booking)
      and (y.status = 'pending' or (y.status = 'processing' and y.claimed_at < now() - interval '10 minutes'))
      order by y.created_at limit 20 for update skip locked)
    returning x.id, x.booking_id, x.provider, x.payment_id, x.amount
  ), o as (
    update public.payouts x set status = 'processing', claimed_at = now()
    where x.id in (select y.id from public.payouts y where (p_booking is null or y.booking_id = p_booking)
      and (y.status = 'pending' or (y.status = 'processing' and y.claimed_at < now() - interval '10 minutes'))
      order by y.created_at limit 20 for update skip locked)
    returning x.id, x.booking_id, x.provider, x.payment_id, x.net as amount
  )
  select 'refund', r.id, r.booking_id, r.provider, p.external_id, r.amount, p.amount from r join public.payments p on p.id = r.payment_id
  union all
  select 'payout', o.id, o.booking_id, o.provider, p.external_id, o.amount, p.amount from o join public.payments p on p.id = o.payment_id;
end $$;

create function public.finish_settlement(p_kind text, p_id uuid, p_status public.settlement_status, p_ref text default null, p_error text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.refunds; o public.payouts; b public.bookings; link text;
begin
  if p_status not in ('completed', 'failed', 'manual_required') then raise exception 'Estado no válido.'; end if;
  if p_kind = 'refund' then
    select b0.* into b from public.bookings b0 join public.refunds x on x.booking_id = b0.id where x.id = p_id for update of b0;
    update public.refunds set status = p_status, external_ref = coalesce(p_ref, external_ref), last_error = left(p_error, 300),
      completed_at = case when p_status = 'completed' then now() end
      where id = p_id and status in ('processing', 'manual_required') returning * into r;
    if r.id is null then return 'ignored'; end if;
    if p_status = 'completed' then
      update public.payments set refunded_amount = r.amount,
        status = case when r.amount >= amount then 'refunded' else 'partially_refunded' end::public.payment_status where id = r.payment_id;
      if b.status = 'refund_pending' then perform public.move_booking(b.id, 'refunded', 'system', 'Reembolso completado'); end if;
      perform public.notify_user(b.client_id, 'refund_completed', 'Reembolso procesado', b.code, '/booking/' || b.id);
    end if;
  elsif p_kind = 'payout' then
    select b0.* into b from public.bookings b0 join public.payouts x on x.booking_id = b0.id where x.id = p_id for update of b0;
    update public.payouts set status = p_status, external_ref = coalesce(p_ref, external_ref), last_error = left(p_error, 300),
      completed_at = case when p_status = 'completed' then now() end
      where id = p_id and status in ('processing', 'manual_required') returning * into o;
    if o.id is null then return 'ignored'; end if; -- segunda liberación: no hace nada
    if p_status = 'completed' then
      perform public.move_booking(b.id, 'released', 'system', 'Pago liberado');
      perform public.notify_user(b.professional_id, 'payout_released', 'Pago liberado', b.code || ' · ' || b.service_name, '/booking/' || b.id);
      perform public.notify_user(b.client_id, 'review_pending', '¿Cómo estuvo el trabajo?', 'Evalúa a ' || b.professional_name, '/review/' || b.id);
    end if;
  else raise exception 'Tipo no válido.'; end if;
  if p_status = 'manual_required' then
    perform public.notify_admins('payment_alert', 'Liquidación manual requerida', b.code, '/admin/payments');
  end if;
  return 'applied';
end $$;

-- Mantenimiento horario: vencimientos y recordatorios.
create function public.run_maintenance() returns void
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'America/Santiago')::date;
begin
  update public.quotations set status = 'expired' where status in ('sent', 'changes_requested') and valid_until < d;
  update public.service_requests set status = 'expired' where status in ('sent', 'quoted') and expires_at < now();
  update public.professional_certifications set status = 'expired' where status = 'approved' and expires_on < d;
  insert into public.notifications (user_id, type, title, body, link)
  select x.uid, 'job_reminder', 'Trabajo programado para mañana', b.service_name || ' · ' || b.code, '/booking/' || b.id
  from public.bookings b cross join lateral (values (b.client_id), (b.professional_id)) x(uid)
  where b.status = 'scheduled' and b.scheduled_date = d + 1 and not exists (select 1 from public.notifications n
    where n.user_id = x.uid and n.type = 'job_reminder' and n.link = '/booking/' || b.id and n.created_at > now() - interval '2 days');
end $$;

grant execute on function create_payment(uuid, text) to authenticated;
grant execute on function
  apply_payment_event(payment_provider,text,uuid,text,payment_status,int,text,jsonb), claim_settlements(uuid),
  finish_settlement(text,uuid,settlement_status,text,text), run_maintenance() to service_role;
