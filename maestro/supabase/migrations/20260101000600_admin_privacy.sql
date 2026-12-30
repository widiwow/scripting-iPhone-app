-- Administración (siempre auditada) y derechos de los titulares de datos.

create function public.admin_review_identity(p_id uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.users := public.require_user('admin'); v public.identity_verifications;
begin
  if not p_approve and coalesce(trim(p_note), '') = '' then raise exception 'Indica el motivo del rechazo.'; end if;
  update public.identity_verifications set status = case when p_approve then 'approved' else 'rejected' end::public.review_state,
    review_note = nullif(trim(p_note), ''), reviewed_by = a.id, reviewed_at = now()
  where id = p_id and status = 'pending' and user_id <> a.id returning * into v;
  if v.id is null then raise exception 'La verificación ya fue revisada.'; end if;
  perform public.write_audit(case when p_approve then 'identity.approve' else 'identity.reject' end, 'identity_verifications', v.id::text,
    jsonb_build_object('user_id', v.user_id, 'note', p_note));
  perform public.notify_user(v.user_id, 'identity_reviewed',
    case when p_approve then 'Identidad verificada' else 'Identidad rechazada' end, coalesce(nullif(trim(p_note), ''), 'Tu perfil fue actualizado.'), '/pro/verification');
exception when unique_violation then raise exception 'Ese RUT ya está verificado en otra cuenta.' using errcode = '23505';
end $$;

create function public.admin_review_certification(p_id uuid, p_approve boolean, p_note text default null, p_expires date default null)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.users := public.require_user('admin'); c public.professional_certifications;
begin
  if not p_approve and coalesce(trim(p_note), '') = '' then raise exception 'Indica el motivo del rechazo.'; end if;
  update public.professional_certifications set status = case when p_approve then 'approved' else 'rejected' end::public.review_state,
    expires_on = coalesce(p_expires, expires_on), review_note = nullif(trim(p_note), ''), reviewed_by = a.id, reviewed_at = now()
  where id = p_id and status = 'pending' and professional_id <> a.id returning * into c;
  if c.id is null then raise exception 'La certificación ya fue revisada.'; end if;
  perform public.write_audit(case when p_approve then 'certification.approve' else 'certification.reject' end, 'professional_certifications', c.id::text,
    jsonb_build_object('professional_id', c.professional_id, 'credential', c.credential_code, 'note', p_note));
  perform public.notify_user(c.professional_id, 'certification_reviewed',
    case when p_approve then 'Certificación aprobada' else 'Certificación rechazada' end, c.title || coalesce(' · ' || nullif(trim(p_note), ''), ''), '/pro/verification');
end $$;

create function public.admin_set_user_status(p_user uuid, p_status public.account_status, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.users := public.require_user('admin');
begin
  if p_user = a.id then raise exception 'No puedes cambiar tu propia cuenta.'; end if;
  if p_status not in ('active', 'suspended') then raise exception 'Estado no válido.'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Indica el motivo.'; end if;
  update public.users set status = p_status where id = p_user and status <> 'deleted';
  if not found then raise exception 'Usuario no encontrado.' using errcode = 'P0002'; end if;
  perform public.write_audit('user.' || p_status, 'users', p_user::text, jsonb_build_object('reason', p_reason));
end $$;

create function public.admin_moderate_review(p_review uuid, p_visibility public.review_visibility, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_user('admin');
  update public.reviews set visibility = p_visibility where id = p_review;
  if not found then raise exception 'Reseña no encontrada.' using errcode = 'P0002'; end if;
  update public.review_reports set resolved_at = now() where review_id = p_review and resolved_at is null;
  perform public.write_audit('review.' || p_visibility, 'reviews', p_review::text, jsonb_build_object('reason', p_reason));
end $$;

create function public.admin_resolve_dispute(p_dispute uuid, p_resolution public.dispute_resolution, p_note text, p_refund int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.users := public.require_user('admin'); d public.disputes; b public.bookings; pay public.payments; gross int; fee int; ref int;
begin
  if char_length(coalesce(trim(p_note), '')) < 10 then raise exception 'Fundamenta la resolución (mínimo 10 caracteres).'; end if;
  select b0.* into b from public.bookings b0 join public.disputes d0 on d0.booking_id = b0.id where d0.id = p_dispute for update of b0;
  select * into d from public.disputes where id = p_dispute for update;
  if d.id is null or d.status <> 'open' then raise exception 'La disputa ya fue resuelta.'; end if;
  select * into strict pay from public.payments where booking_id = b.id and status = 'approved';
  ref := case p_resolution when 'full_refund' then b.total when 'release' then 0 else p_refund end;
  if p_resolution = 'partial_refund' and (ref is null or ref <= 0 or ref >= b.total) then
    raise exception 'El reembolso parcial debe ser mayor que 0 y menor que el total.'; end if;

  update public.disputes set status = 'resolved', resolution = p_resolution, resolution_note = trim(p_note), refund_amount = ref,
    resolved_by = a.id, resolved_at = now() where id = d.id;
  if ref > 0 then
    insert into public.refunds (payment_id, booking_id, dispute_id, amount, reason, provider)
    values (pay.id, b.id, d.id, ref, 'Resolución de disputa', pay.provider);
  end if;
  if p_resolution = 'full_refund' then
    perform public.move_booking(b.id, 'refund_pending', 'admin', p_note);
  else
    gross := b.total - ref;
    fee := round(b.commission::numeric * gross / b.total); -- la comisión se cobra solo sobre lo liberado
    insert into public.payouts (booking_id, payment_id, professional_id, gross, commission, net, provider)
    values (b.id, pay.id, b.professional_id, gross, fee, gross - fee, pay.provider);
    perform public.move_booking(b.id, 'release_pending', 'admin', p_note);
  end if;
  perform public.write_audit('dispute.resolve', 'disputes', d.id::text,
    jsonb_build_object('resolution', p_resolution, 'refund', ref, 'booking', b.code, 'note', p_note));
  perform public.notify_user(x, 'dispute_resolved', 'Disputa resuelta', p_note, '/booking/' || b.id) from unnest(array[b.client_id, b.professional_id]) x;
end $$;

-- Reintentar o registrar manualmente una liquidación (p. ej. transferencia bancaria).
create function public.admin_settle(p_kind text, p_id uuid, p_action text, p_reference text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare res text := 'applied'; t text := case p_kind when 'refund' then 'refunds' when 'payout' then 'payouts' end; n int;
begin
  perform public.require_user('admin');
  if t is null then raise exception 'Tipo no válido.'; end if;
  if p_action = 'retry' then
    execute format('update public.%I set status = ''pending'', last_error = null where id = $1 and status = ''failed''', t) using p_id;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'Solo se puede reintentar una operación fallida.'; end if;
  elsif p_action = 'manual' then
    if char_length(coalesce(trim(p_reference), '')) < 4 then raise exception 'Ingresa la referencia de la transferencia.'; end if;
    res := public.finish_settlement(p_kind, p_id, 'completed', 'manual:' || trim(p_reference));
    if res <> 'applied' then raise exception 'La operación no admite registro manual.'; end if;
  else raise exception 'Acción no válida.'; end if;
  perform public.write_audit('settlement.' || p_action, t, p_id::text, jsonb_build_object('reference', p_reference));
end $$;

create function public.admin_update_settings(p_rate numeric, p_fixed int, p_provider public.payment_provider) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.platform_settings;
begin
  perform public.require_user('admin');
  select * into old from public.platform_settings for update;
  update public.platform_settings set commission_rate = p_rate, commission_fixed = p_fixed, payment_provider = p_provider where id;
  perform public.write_audit('settings.update', 'platform_settings', '1',
    jsonb_build_object('before', to_jsonb(old), 'after', jsonb_build_object('rate', p_rate, 'fixed', p_fixed, 'provider', p_provider)));
end $$;

create function public.admin_save_category(p_id int, p_name text, p_description text, p_requirements text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_user('admin');
  if char_length(trim(p_name)) < 3 then raise exception 'El nombre es muy corto.'; end if;
  update public.categories set name = trim(p_name), description = trim(p_description),
    special_requirements = nullif(trim(p_requirements), ''), is_active = p_active where id = p_id;
  if not found then raise exception 'Categoría no encontrada.' using errcode = 'P0002'; end if;
  perform public.write_audit('category.update', 'categories', p_id::text, jsonb_build_object('name', p_name, 'active', p_active));
end $$;

create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_user('admin');
  return jsonb_build_object(
    'users', (select count(*) from public.users where status <> 'deleted'),
    'professionals_active', (select count(*) from public.professional_profiles where is_published and not is_suspended),
    'professionals_verified', (select count(*) from public.professional_profiles where identity_verified),
    'bookings', (select count(*) from public.bookings),
    'volume', (select coalesce(sum(amount - refunded_amount), 0) from public.payments where status in ('approved', 'partially_refunded')),
    'commissions', (select coalesce(sum(commission), 0) from public.payouts where status = 'completed'),
    'disputes_open', (select count(*) from public.disputes where status = 'open'),
    'verifications_pending', (select count(*) from public.identity_verifications where status = 'pending')
      + (select count(*) from public.professional_certifications where status = 'pending'),
    'settlements_attention', (select count(*) from public.payouts where status in ('failed', 'manual_required'))
      + (select count(*) from public.refunds where status in ('failed', 'manual_required')),
    'reports_open', (select count(distinct review_id) from public.review_reports where resolved_at is null),
    'completion_rate', (select case when count(*) > 0 then round(100.0 * count(*) filter (where status = 'released') / count(*)) end
      from public.bookings where status in ('released', 'cancelled', 'refunded')),
    'series', (select jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'),
        'volume', (select coalesce(sum(amount), 0) from public.payments where approved_at is not null
                   and date_trunc('month', approved_at at time zone 'America/Santiago') = m),
        'bookings', (select count(*) from public.bookings where date_trunc('month', created_at at time zone 'America/Santiago') = m)) order by m)
      from generate_series(date_trunc('month', now() at time zone 'America/Santiago') - interval '5 months',
        date_trunc('month', now() at time zone 'America/Santiago'), interval '1 month') m));
end $$;

-- Derechos de acceso/portabilidad y supresión ---------------------------------------------
create function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Debes iniciar sesión.' using errcode = '28000'; end if;
  return jsonb_build_object('exported_at', now(),
    'user', (select to_jsonb(x) from public.users x where id = u),
    'client_profile', (select to_jsonb(x) from public.client_profiles x where user_id = u),
    'professional_profile', (select to_jsonb(x) from public.professional_profiles x where user_id = u),
    'identity', (select jsonb_agg(to_jsonb(x)) from public.identity_verifications x where user_id = u),
    'certifications', (select jsonb_agg(to_jsonb(x)) from public.professional_certifications x where professional_id = u),
    'requests', (select jsonb_agg(to_jsonb(x)) from public.service_requests x where client_id = u),
    'addresses', (select jsonb_agg(to_jsonb(x)) from public.request_addresses x where public.owns_request(x.request_id)),
    'bookings', (select jsonb_agg(to_jsonb(x)) from public.bookings x where u in (client_id, professional_id)),
    'payments', (select jsonb_agg(to_jsonb(x)) from public.payments x where payer_id = u),
    'payouts', (select jsonb_agg(to_jsonb(x)) from public.payouts x where professional_id = u),
    'messages_sent', (select jsonb_agg(to_jsonb(x)) from public.messages x where sender_id = u),
    'reviews', (select jsonb_agg(to_jsonb(x)) from public.reviews x where client_id = u));
end $$;

-- Anonimiza: se conservan los registros contables sin datos que identifiquen.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user(); mask text := 'Usuario eliminado';
begin
  if u.role = 'admin' then raise exception 'Una cuenta administradora no se elimina desde la app.'; end if;
  if exists (select 1 from public.bookings where u.id in (client_id, professional_id) and status not in ('released', 'cancelled', 'refunded')) then
    raise exception 'Tienes contrataciones en curso. Finalízalas o cancélalas antes de eliminar tu cuenta.'; end if;
  update public.service_requests set status = 'cancelled' where client_id = u.id and status in ('sent', 'quoted');
  update public.quotations set status = 'withdrawn' where professional_id = u.id and status in ('sent', 'changes_requested');
  delete from public.request_addresses a using public.service_requests r where r.id = a.request_id and r.client_id = u.id;
  update public.service_requests set client_name = mask, description = '[contenido eliminado]' where client_id = u.id;
  update public.bookings set client_name = mask where client_id = u.id;
  update public.bookings set professional_name = mask where professional_id = u.id;
  update public.conversations set client_name = mask where client_id = u.id;
  update public.conversations set professional_name = mask where professional_id = u.id;
  update public.reviews set client_name = mask where client_id = u.id;
  update public.messages set body = '[mensaje eliminado]', image_path = null where sender_id = u.id;
  delete from public.identity_verifications where user_id = u.id;
  delete from public.professional_certifications where professional_id = u.id;
  delete from public.portfolios where professional_id = u.id;
  delete from public.professional_services where professional_id = u.id;
  delete from public.favorites where u.id in (user_id, professional_id);
  delete from public.notifications where user_id = u.id;
  delete from public.push_tokens where user_id = u.id;
  update public.client_profiles set default_address = null where user_id = u.id;
  update public.professional_profiles set is_published = false, headline = '', bio = '', avatar_path = null, commune_id = null where user_id = u.id;
  update public.users set status = 'deleted', first_name = 'Usuario', last_name = 'eliminado', email = u.id || '@deleted.invalid',
    phone = null, phone_verified_at = null, commune_id = null, avatar_path = null where id = u.id;
  -- Cierra el acceso; los archivos los borra la Edge Function delete-account.
  delete from auth.sessions where user_id = u.id;
  delete from auth.identities where user_id = u.id;
  update auth.users set email = u.id || '@deleted.invalid', phone = null, encrypted_password = '', raw_user_meta_data = '{}',
    banned_until = '2999-01-01' where id = u.id;
end $$;

create function public.save_push_token(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user();
begin
  if p_token !~ '^Expo(nent)?PushToken\[.{5,100}\]$' then raise exception 'Token no válido.'; end if;
  insert into public.push_tokens (token, user_id) values (p_token, u.id) on conflict (token) do update set user_id = u.id;
end $$;
create function public.remove_push_token(p_token text) returns void
language sql security definer set search_path = '' as
$$ delete from public.push_tokens where token = p_token and user_id = auth.uid() $$;

grant execute on function admin_review_identity(uuid,boolean,text), admin_review_certification(uuid,boolean,text,date),
  admin_set_user_status(uuid,account_status,text), admin_moderate_review(uuid,review_visibility,text),
  admin_resolve_dispute(uuid,dispute_resolution,text,int), admin_settle(text,uuid,text,text),
  admin_update_settings(numeric,int,payment_provider), admin_save_category(int,text,text,text,boolean), admin_stats(),
  export_my_data(), delete_my_account(), save_push_token(text), remove_push_token(text) to authenticated;

-- Almacenamiento: ruta siempre '{uid}/archivo'; solo el dueño escribe -----------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, '{image/jpeg,image/png,image/webp}'),
  ('portfolio', 'portfolio', true, 8388608, '{image/jpeg,image/png,image/webp}'),
  ('requests', 'requests', false, 8388608, '{image/jpeg,image/png,image/webp}'),
  ('chat', 'chat', false, 8388608, '{image/jpeg,image/png,image/webp}'),
  ('disputes', 'disputes', false, 8388608, '{image/jpeg,image/png,image/webp}'),
  ('documents', 'documents', false, 10485760, '{image/jpeg,image/png,image/webp,application/pdf}');

create policy maestro_upload on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','portfolio','requests','chat','disputes','documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_active_user());
create policy maestro_read_own on storage.objects for select to authenticated
  using ((storage.foldername(name))[1] = (select auth.uid())::text);
create policy maestro_delete_own on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','portfolio') and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Los privados se leen solo si la fila que los referencia es visible para quien consulta.
create policy maestro_read_requests on storage.objects for select to authenticated
  using (bucket_id = 'requests' and exists (select 1 from public.request_photos p where p.path = name));
create policy maestro_read_chat on storage.objects for select to authenticated
  using (bucket_id = 'chat' and exists (select 1 from public.messages m where m.image_path = name));
create policy maestro_read_disputes on storage.objects for select to authenticated
  using (bucket_id = 'disputes' and exists (select 1 from public.dispute_photos d where d.path = name));
create policy maestro_read_documents on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_admin());

alter publication supabase_realtime add table public.messages, public.notifications, public.bookings;

-- Tareas programadas (si el proyecto dispone de pg_cron).
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('maestro-maintenance', '7 * * * *', 'select public.run_maintenance()');
exception when others then raise notice 'pg_cron no disponible: programa run_maintenance() externamente (%).', sqlerrm;
end $$;
