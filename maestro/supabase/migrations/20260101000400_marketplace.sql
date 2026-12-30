-- Búsqueda, solicitudes, presupuestos, contrataciones, mensajes y reseñas.

-- Búsqueda en lenguaje natural ("necesito un gasfíter", "instalar una lámpara") ----
create function public.match_services(p_query text) returns table (service_id int, score real)
language sql stable security definer set search_path = '' as $$
  with tokens as (
    select distinct t, case when t ~ '^(instal|repar|arregl|cambi|revis|mantenc|mantenim)' then 0.25 else 1.0 end as w
    from regexp_split_to_table(public.norm(left(p_query, 120)), '[^a-z0-9]+') t
    where length(t) > 2 and t <> all (array['necesito','quiero','busco','para','una','uno','unos','unas','los','las',
      'del','con','por','que','mis','casa','hogar','alguien','urgente','servicio','servicios','favor','tengo','hacer'])
  ), docs as (
    select s.id, public.norm(concat_ws(' ', c.name, c.keywords, sc.name, s.name, s.keywords)) as doc
    from public.services s join public.subcategories sc on sc.id = s.subcategory_id
    join public.categories c on c.id = sc.category_id where s.is_active and c.is_active
  ), scored as (
    select d.id, sum(k.w * extensions.word_similarity(k.t, d.doc))::real as score
    from docs d cross join tokens k
    where extensions.word_similarity(k.t, d.doc) >= 0.55
    group by d.id
  )
  select id, score from scored where score >= 0.2 and score >= (select max(score) from scored) * 0.8 $$;

create function public.search_professionals(
  p_query text default null, p_category int default null, p_service int default null,
  p_region int default null, p_commune int default null, p_max_km int default null,
  p_price_min int default null, p_price_max int default null, p_min_rating numeric default null,
  p_weekday int default null, p_identity boolean default false, p_certified boolean default false,
  p_min_jobs int default null, p_sort text default 'relevance', p_limit int default 20, p_offset int default 0
) returns table (
  id uuid, display_name text, headline text, avatar_path text, is_demo boolean, commune text, lat float8, lng float8,
  years_experience smallint, verification_level smallint, identity_verified boolean, certification_verified boolean,
  rating_avg numeric, rating_count int, completed_jobs int, price_from int, main_category text,
  distance_km numeric, is_favorite boolean, is_sponsored boolean, total_count bigint)
language plpgsql stable security definer set search_path = '' as $$
declare o public.communes; q text := nullif(trim(p_query), '');
begin
  perform public.require_user();
  select * into o from public.communes c where c.id = p_commune;
  return query
  with ms as materialized (select * from public.match_services(q)),
  offers as (
    select ps.professional_id as pid, min(ps.price_from) as price,
      (array_agg(c.name order by coalesce(ms.score, 0) desc, ps.created_at, s.id))[1] as cat,
      coalesce(max(ms.score), 0) as score
    from public.professional_services ps
    join public.services s on s.id = ps.service_id and s.is_active
    join public.subcategories sc on sc.id = s.subcategory_id
    join public.categories c on c.id = sc.category_id and c.is_active
    left join ms on ms.service_id = s.id
    where (p_category is null or c.id = p_category) and (p_service is null or s.id = p_service)
      and public.has_credential_for(ps.professional_id, s.id)
      and (q is null or ms.service_id is not null or not exists (select 1 from ms))
    group by ps.professional_id
  ), base as (
    select p.*, f.price, f.cat, f.score, co.name as cname, co.lat as clat, co.lng as clng, co.region_id as rid,
      case when o.id is not null then public.distance_km(o.lat, o.lng, co.lat, co.lng) end as dist,
      exists (select 1 from public.sponsored_placements sp where sp.professional_id = p.user_id
        and now() between sp.starts_at and sp.ends_at and (sp.category_id is null or sp.category_id = p_category)) as spon
    from public.professional_profiles p
    join offers f on f.pid = p.user_id
    join public.communes co on co.id = p.commune_id
    where p.is_published and not p.is_suspended and p.user_id <> auth.uid()
      -- Si el texto no coincide con ningún servicio, se interpreta como nombre.
      and (q is null or exists (select 1 from ms) or public.norm(p.display_name) like '%' || public.norm(q) || '%')
  )
  select b.user_id, b.display_name, b.headline, b.avatar_path, b.is_demo, b.cname, b.clat, b.clng, b.years_experience,
    b.verification_level, b.identity_verified, b.certification_verified, b.rating_avg, b.rating_count, b.completed_jobs,
    b.price, b.cat, round(b.dist::numeric, 1),
    exists (select 1 from public.favorites fv where fv.user_id = auth.uid() and fv.professional_id = b.user_id),
    b.spon, count(*) over ()
  from base b
  where (p_region is null or b.rid = p_region)
    and (o.id is null or p_max_km is not null or b.dist <= b.coverage_radius_km
      or exists (select 1 from public.service_areas sa where sa.professional_id = b.user_id and sa.commune_id = o.id))
    and (p_max_km is null or b.dist <= p_max_km)
    and (p_price_min is null or b.price >= p_price_min) and (p_price_max is null or b.price <= p_price_max)
    and (p_min_rating is null or b.rating_avg >= p_min_rating)
    and (p_weekday is null or exists (select 1 from public.availability a where a.professional_id = b.user_id and a.weekday = p_weekday))
    and (not coalesce(p_identity, false) or b.identity_verified)
    and (not coalesce(p_certified, false) or b.certification_verified)
    and (p_min_jobs is null or b.completed_jobs >= p_min_jobs)
  order by
    case when p_sort = 'distance' then b.dist end asc nulls last,
    case when p_sort = 'rating' then b.rating_avg end desc nulls last,
    case when p_sort = 'price' then b.price end asc,
    case when p_sort = 'experience' then b.years_experience end desc,
    case when p_sort = 'jobs' then b.completed_jobs end desc,
    b.spon desc, b.score desc,
    (b.verification_level * 0.4 + b.rating_avg + ln(1 + b.completed_jobs)) desc, b.dist asc nulls last, b.user_id
  limit least(greatest(coalesce(p_limit, 20), 1), 50) offset greatest(coalesce(p_offset, 0), 0);
end $$;

-- Certificaciones aprobadas, sin exponer documento ni identificador completo.
create function public.public_certifications(p_professional uuid)
returns table (title text, issuer text, credential_name text, family public.credential_family, scope text,
  identifier_hint text, expires_on date, reviewed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.title, c.issuer, t.name, t.family, t.scope, '•••' || right(c.identifier, 3), c.expires_on, c.reviewed_at
  from public.professional_certifications c
  join public.credential_types t on t.code = c.credential_code
  join public.professional_profiles p on p.user_id = c.professional_id
  where c.professional_id = p_professional and c.status = 'approved' and auth.uid() is not null
    and (c.expires_on is null or c.expires_on >= current_date)
    and ((p.is_published and not p.is_suspended) or p.user_id = auth.uid() or public.is_admin())
  order by t.sort $$;

-- Historial sin datos de los clientes.
create function public.professional_history(p_professional uuid)
returns table (service_name text, commune text, completed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.service_name, c.name, b.completed_at from public.bookings b
  join public.service_requests r on r.id = b.request_id join public.communes c on c.id = r.commune_id
  where b.professional_id = p_professional and b.status = 'released' and auth.uid() is not null
  order by b.completed_at desc nulls last limit 20 $$;

-- Transición de estado: único punto que modifica bookings.status -------------------
create function public.move_booking(p_booking uuid, p_to public.booking_status, p_kind text, p_note text default null)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare b public.bookings; f public.booking_status;
begin
  select * into b from public.bookings where id = p_booking for update;
  if b.id is null then raise exception 'Contratación no encontrada.' using errcode = 'P0002'; end if;
  f := b.status;
  if not exists (select 1 from public.booking_transitions
                 where from_status = f and to_status = p_to and actor_kind = p_kind) then
    raise exception 'Cambio de estado no permitido (% → %).', f, p_to using errcode = 'P0001';
  end if;
  update public.bookings set status = p_to,
    completed_at = case when p_to = 'released' then now() else completed_at end
  where id = p_booking returning * into b;
  insert into public.booking_events (booking_id, from_status, to_status, actor_id, actor_kind, note)
  values (p_booking, f, p_to, case when p_kind <> 'system' then auth.uid() end, p_kind, nullif(left(trim(p_note), 500), ''));
  return b;
end $$;

-- Solicitudes -----------------------------------------------------------------------
create function public.create_service_request(
  p_service int, p_description text, p_commune int, p_address text,
  p_desired_date date default null, p_urgency public.request_urgency default 'flexible',
  p_professional uuid default null, p_photos text[] default '{}'
) returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); rid uuid; o public.communes; n int; ph text; sname text;
begin
  perform public.enforce_rate_limit('request', 15, interval '1 day');
  select * into o from public.communes where id = p_commune;
  if o.id is null then raise exception 'Selecciona una comuna.'; end if;
  select name into sname from public.services where id = p_service and is_active;
  if sname is null then raise exception 'Selecciona un servicio.'; end if;
  if p_desired_date < current_date then raise exception 'La fecha deseada no puede estar en el pasado.'; end if;
  if cardinality(p_photos) > 6 then raise exception 'Puedes adjuntar hasta 6 fotografías.'; end if;
  foreach ph in array p_photos loop
    if ph not like u.id || '/%' then raise exception 'Archivo no válido.' using errcode = '42501'; end if;
  end loop;

  insert into public.service_requests (client_id, client_name, service_id, description, commune_id, desired_date, urgency, target_professional_id)
  values (u.id, public.short_name(u.first_name, u.last_name), p_service, trim(p_description), p_commune, p_desired_date, p_urgency, p_professional)
  returning id into rid;
  insert into public.request_addresses values (rid, trim(p_address));
  insert into public.request_photos (request_id, path) select rid, x from unnest(p_photos) x;

  if p_professional is not null then
    insert into public.request_recipients (request_id, professional_id)
    select rid, p.user_id from public.professional_profiles p
    where p.user_id = p_professional and p.is_published and not p.is_suspended
      and exists (select 1 from public.professional_services s where s.professional_id = p.user_id and s.service_id = p_service)
      and public.has_credential_for(p.user_id, p_service);
  else
    insert into public.request_recipients (request_id, professional_id)
    select rid, p.user_id from public.professional_profiles p
    join public.professional_services s on s.professional_id = p.user_id and s.service_id = p_service
    join public.communes c on c.id = p.commune_id
    where p.is_published and not p.is_suspended and public.has_credential_for(p.user_id, p_service)
      and (public.distance_km(o.lat, o.lng, c.lat, c.lng) <= p.coverage_radius_km
        or exists (select 1 from public.service_areas a where a.professional_id = p.user_id and a.commune_id = p_commune))
    order by p.rating_avg desc, p.completed_jobs desc limit 15;
  end if;
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'No hay profesionales disponibles para este servicio en la comuna indicada.' using errcode = 'P0002';
  end if;
  perform public.notify_user(professional_id, 'new_request', 'Nueva solicitud',
    sname || ' en ' || o.name, '/request/' || rid)
  from public.request_recipients where request_id = rid;
  return rid;
end $$;

create function public.cancel_request(p_request uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client');
begin
  update public.service_requests set status = 'cancelled'
  where id = p_request and client_id = u.id and status in ('sent', 'quoted');
  if not found then raise exception 'La solicitud no se puede cancelar.'; end if;
  update public.quotations set status = 'rejected' where request_id = p_request and status in ('sent', 'changes_requested');
end $$;

create function public.respond_request(p_request uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('professional');
begin
  if p_action = 'view' then
    update public.request_recipients set status = 'viewed'
    where request_id = p_request and professional_id = u.id and status = 'sent';
  elsif p_action = 'decline' then
    update public.request_recipients set status = 'declined', responded_at = now()
    where request_id = p_request and professional_id = u.id and status in ('sent', 'viewed');
    if not found then raise exception 'Esta solicitud ya fue respondida.'; end if;
    perform public.notify_user(r.client_id, 'request_declined', 'Solicitud no disponible',
      u.first_name || ' no puede tomar tu solicitud ' || r.code, '/request/' || r.id)
    from public.service_requests r where r.id = p_request;
  else raise exception 'Acción no válida.'; end if;
end $$;

-- Presupuestos ---------------------------------------------------------------------
create function public.submit_quotation(
  p_request uuid, p_description text, p_labor int, p_materials int, p_extras int,
  p_date date, p_hours numeric, p_conditions text, p_valid_until date
) returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('professional'); r public.service_requests; v int; qid uuid;
begin
  perform public.enforce_rate_limit('quotation', 60, interval '1 day');
  select * into r from public.service_requests where id = p_request for update;
  if r.id is null or not exists (select 1 from public.request_recipients where request_id = r.id and professional_id = u.id) then
    raise exception 'Solicitud no encontrada.' using errcode = 'P0002';
  end if;
  if r.status not in ('sent', 'quoted') or r.expires_at < now() then raise exception 'La solicitud ya no recibe presupuestos.'; end if;
  if not public.has_credential_for(u.id, r.service_id) then
    raise exception 'Este servicio exige una credencial SEC vigente.' using errcode = '42501';
  end if;
  if p_date < current_date or p_valid_until < current_date then raise exception 'Las fechas no pueden estar en el pasado.'; end if;
  -- Una nueva versión reemplaza a la anterior y conserva el historial.
  update public.quotations set status = 'superseded'
    where request_id = r.id and professional_id = u.id and status in ('sent', 'changes_requested');
  select coalesce(max(version), 0) + 1 into v from public.quotations where request_id = r.id and professional_id = u.id;
  insert into public.quotations (request_id, professional_id, version, description, labor, materials, extras,
    estimated_date, estimated_hours, conditions, valid_until)
  values (r.id, u.id, v, trim(p_description), p_labor, coalesce(p_materials, 0), coalesce(p_extras, 0),
    p_date, p_hours, coalesce(trim(p_conditions), ''), p_valid_until) returning id into qid;
  update public.service_requests set status = 'quoted' where id = r.id;
  update public.request_recipients set status = 'quoted', responded_at = coalesce(responded_at, now())
    where request_id = r.id and professional_id = u.id;
  perform public.notify_user(r.client_id, 'quotation_received', 'Presupuesto recibido',
    u.first_name || ' envió un presupuesto para ' || r.code, '/request/' || r.id);
  return qid;
end $$;

create function public.withdraw_quotation(p_quotation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('professional');
begin
  update public.quotations set status = 'withdrawn'
  where id = p_quotation and professional_id = u.id and status in ('sent', 'changes_requested');
  if not found then raise exception 'El presupuesto no se puede retirar.'; end if;
end $$;

create function public.reject_quotation(p_quotation uuid, p_note text default null, p_request_changes boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); q public.quotations;
begin
  select q0.* into q from public.quotations q0 join public.service_requests r on r.id = q0.request_id
    where q0.id = p_quotation and r.client_id = u.id for update of q0;
  if q.id is null then raise exception 'Presupuesto no encontrado.' using errcode = 'P0002'; end if;
  if q.status not in ('sent', 'changes_requested') then raise exception 'Este presupuesto ya fue respondido.'; end if;
  if p_request_changes and coalesce(trim(p_note), '') = '' then raise exception 'Indica qué cambios necesitas.'; end if;
  update public.quotations set client_note = nullif(trim(p_note), ''),
    status = case when p_request_changes then 'changes_requested' else 'rejected' end::public.quotation_status where id = q.id;
  perform public.notify_user(q.professional_id, 'quotation_answered',
    case when p_request_changes then 'Solicitan cambios en tu presupuesto' else 'Presupuesto rechazado' end,
    coalesce(nullif(trim(p_note), ''), 'Revisa el detalle de la solicitud.'), '/request/' || q.request_id);
end $$;

create function public.commission_for(p_professional uuid, p_total int, out rate numeric, out fixed int, out amount int)
language plpgsql stable security definer set search_path = '' as $$
begin
  select coalesce((select pl.commission_rate from public.professional_subscriptions s join public.plans pl on pl.code = s.plan_code
      where s.professional_id = p_professional and s.ends_at > now()), ps.commission_rate), ps.commission_fixed
    into rate, fixed from public.platform_settings ps;
  amount := least(p_total, round(p_total * rate)::int + fixed);
end $$;

create function public.accept_quotation(p_quotation uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); q public.quotations; r public.service_requests;
  p public.professional_profiles; s public.services; c record; bid uuid; conv uuid;
begin
  -- Bloquear la solicitud serializa aceptaciones simultáneas de presupuestos distintos.
  select r0.* into r from public.service_requests r0 join public.quotations q0 on q0.request_id = r0.id
    where q0.id = p_quotation and r0.client_id = u.id for update of r0;
  if r.id is null then raise exception 'Presupuesto no encontrado.' using errcode = 'P0002'; end if;
  select * into q from public.quotations where id = p_quotation for update;
  if r.status <> 'quoted' or q.status <> 'sent' then raise exception 'Este presupuesto ya no está disponible.'; end if;
  if q.valid_until < current_date then raise exception 'El presupuesto está vencido. Solicita uno nuevo.'; end if;
  select * into p from public.professional_profiles where user_id = q.professional_id;
  if p.is_suspended then raise exception 'El profesional no está disponible.'; end if;
  if not public.has_credential_for(p.user_id, r.service_id) then
    raise exception 'La credencial SEC del profesional ya no está vigente.'; end if;
  select * into s from public.services where id = r.service_id;
  select * into c from public.commission_for(p.user_id, q.total);

  update public.quotations set status = 'accepted' where id = q.id;
  update public.quotations set status = 'rejected' where request_id = r.id and id <> q.id and status in ('sent', 'changes_requested');
  update public.service_requests set status = 'accepted' where id = r.id;

  insert into public.bookings (request_id, quotation_id, client_id, client_name, professional_id, professional_name, service_name,
    terms, total, commission_rate, commission_fixed, commission, professional_net, scheduled_date)
  values (r.id, q.id, u.id, r.client_name, p.user_id, p.display_name, s.name,
    jsonb_build_object('description', q.description, 'labor', q.labor, 'materials', q.materials, 'extras', q.extras,
      'total', q.total, 'estimated_date', q.estimated_date, 'estimated_hours', q.estimated_hours,
      'conditions', q.conditions, 'quotation_version', q.version, 'request', r.description, 'accepted_at', now()),
    q.total, c.rate, c.fixed, c.amount, q.total - c.amount, greatest(q.estimated_date, current_date))
  returning id into bid;
  insert into public.booking_events (booking_id, to_status, actor_id, actor_kind, note)
  values (bid, 'payment_pending', u.id, 'client', 'Presupuesto aceptado');
  insert into public.conversations (client_id, professional_id, booking_id, client_name, professional_name, subject)
  values (u.id, p.user_id, bid, r.client_name, p.display_name, s.name) returning id into conv;
  perform public.notify_user(p.user_id, 'quotation_accepted', 'Presupuesto aceptado',
    r.client_name || ' aceptó tu presupuesto. Te avisaremos cuando el pago esté confirmado.', '/booking/' || bid);
  return bid;
end $$;

-- Avance de la contratación -----------------------------------------------------------
create function public.advance_booking(p_booking uuid, p_action text, p_note text default null, p_date date default null)
returns public.booking_status language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user(); b public.bookings; kind text; other uuid; pay public.payments; link text := '/booking/' || p_booking;
begin
  select * into b from public.bookings where id = p_booking for update;
  kind := case u.id when b.client_id then 'client' when b.professional_id then 'professional' end;
  if kind is null then raise exception 'Contratación no encontrada.' using errcode = 'P0002'; end if;
  other := case kind when 'client' then b.professional_id else b.client_id end;

  if p_action = 'schedule' then
    if coalesce(p_date, b.scheduled_date) < current_date then raise exception 'La fecha no puede estar en el pasado.'; end if;
    b := public.move_booking(b.id, 'scheduled', kind, p_note);
    update public.bookings set scheduled_date = coalesce(p_date, scheduled_date) where id = b.id returning * into b;
    perform public.notify_user(other, 'job_scheduled', 'Trabajo programado',
      b.service_name || ' · ' || to_char(b.scheduled_date, 'DD-MM-YYYY'), link);
  elsif p_action = 'en_route' then
    b := public.move_booking(b.id, 'en_route', kind, p_note);
    perform public.notify_user(other, 'en_route', 'Profesional en camino', u.first_name || ' va en camino.', link);
  elsif p_action = 'start' then
    b := public.move_booking(b.id, 'in_progress', kind, p_note);
    perform public.notify_user(other, 'job_started', 'Trabajo iniciado', b.service_name, link);
  elsif p_action = 'finish' then
    perform public.move_booking(b.id, 'work_finished', kind, p_note);
    b := public.move_booking(b.id, 'pending_approval', 'system');
    perform public.notify_user(other, 'job_finished', 'Trabajo terminado', 'Revisa el resultado y confirma si está conforme.', link);
  elsif p_action = 'approve' then
    b := public.move_booking(b.id, 'release_pending', kind, coalesce(p_note, 'Trabajo conforme'));
    select * into strict pay from public.payments where booking_id = b.id and status = 'approved';
    insert into public.payouts (booking_id, payment_id, professional_id, gross, commission, net, provider)
    values (b.id, pay.id, b.professional_id, b.total, b.commission, b.professional_net, pay.provider);
    perform public.notify_user(other, 'work_approved', 'Trabajo aprobado', 'El cliente confirmó el trabajo. La liberación del pago está en proceso.', link);
  elsif p_action = 'cancel' then
    if coalesce(trim(p_note), '') = '' then raise exception 'Indica el motivo de la cancelación.'; end if;
    if b.status = 'payment_pending' then
      b := public.move_booking(b.id, 'cancelled', kind, p_note);
      update public.payments set status = 'cancelled' where booking_id = b.id and status in ('created', 'pending');
    else
      b := public.move_booking(b.id, 'refund_pending', kind, p_note);
      select * into strict pay from public.payments where booking_id = b.id and status = 'approved';
      insert into public.refunds (payment_id, booking_id, amount, reason, provider)
      values (pay.id, b.id, pay.amount, 'Cancelación: ' || left(p_note, 200), pay.provider);
    end if;
    perform public.notify_user(other, 'booking_cancelled', 'Contratación cancelada', p_note, link);
  else raise exception 'Acción no válida.'; end if;
  return b.status;
end $$;

create function public.open_dispute(p_booking uuid, p_reason text, p_description text, p_photos text[] default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user(); b public.bookings; kind text; did uuid; ph text;
begin
  select * into b from public.bookings where id = p_booking for update;
  kind := case u.id when b.client_id then 'client' when b.professional_id then 'professional' end;
  if kind is null then raise exception 'Contratación no encontrada.' using errcode = 'P0002'; end if;
  if cardinality(p_photos) > 6 then raise exception 'Puedes adjuntar hasta 6 fotografías.'; end if;
  foreach ph in array p_photos loop
    if ph not like u.id || '/%' then raise exception 'Archivo no válido.' using errcode = '42501'; end if;
  end loop;
  perform public.move_booking(b.id, 'disputed', kind, 'Disputa abierta');
  insert into public.disputes (booking_id, opened_by, reason, description)
  values (b.id, u.id, p_reason, trim(p_description)) returning id into did;
  insert into public.dispute_photos (dispute_id, path) select did, x from unnest(p_photos) x;
  perform public.notify_user(case kind when 'client' then b.professional_id else b.client_id end,
    'dispute_opened', 'Se abrió una disputa', b.code || ' está en revisión. El pago queda detenido.', '/booking/' || b.id);
  perform public.notify_admins('dispute_opened', 'Nueva disputa', b.code || ' · ' || b.service_name, '/admin/disputes');
  return did;
end $$;

-- Mensajería --------------------------------------------------------------------------
create function public.start_conversation(p_professional uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); p public.professional_profiles; cid uuid;
begin
  select id into cid from public.conversations where client_id = u.id and professional_id = p_professional and booking_id is null;
  if cid is not null then return cid; end if;
  perform public.enforce_rate_limit('conversation', 20, interval '1 day');
  select * into p from public.professional_profiles where user_id = p_professional and is_published and not is_suspended;
  if p.user_id is null then raise exception 'Profesional no disponible.' using errcode = 'P0002'; end if;
  insert into public.conversations (client_id, professional_id, client_name, professional_name, subject)
  values (u.id, p.user_id, public.short_name(u.first_name, u.last_name), p.display_name, 'Consulta')
  on conflict do nothing returning id into cid;
  if cid is null then
    select id into cid from public.conversations where client_id = u.id and professional_id = p_professional and booking_id is null;
  end if;
  return cid;
end $$;

create function public.send_message(p_conversation uuid, p_body text, p_image text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user(); c public.conversations; mid uuid; t text := coalesce(trim(p_body), '');
begin
  select * into c from public.conversations where id = p_conversation;
  if c.id is null or u.id not in (c.client_id, c.professional_id) then
    raise exception 'Conversación no encontrada.' using errcode = 'P0002'; end if;
  perform public.enforce_rate_limit('message', 40, interval '1 minute');
  if p_image is not null and p_image not like u.id || '/%' then raise exception 'Archivo no válido.' using errcode = '42501'; end if;
  insert into public.messages (conversation_id, sender_id, body, image_path) values (c.id, u.id, t, p_image) returning id into mid;
  update public.conversations set last_message = left(case when t = '' then 'Fotografía' else t end, 120), last_message_at = now()
    where id = c.id;
  perform public.notify_user(case u.id when c.client_id then c.professional_id else c.client_id end, 'message',
    case u.id when c.client_id then c.client_name else c.professional_name end,
    case when t = '' then 'Te envió una fotografía' else t end, '/chat/' || c.id);
  return mid;
end $$;

create function public.mark_conversation_read(p_conversation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.in_conversation(p_conversation) then raise exception 'Conversación no encontrada.' using errcode = 'P0002'; end if;
  update public.messages set read_at = now() where conversation_id = p_conversation and sender_id <> auth.uid() and read_at is null;
  update public.notifications set read_at = now()
    where user_id = auth.uid() and link = '/chat/' || p_conversation and read_at is null;
end $$;

create function public.unread_counts() returns table (conversation_id uuid, unread bigint)
language sql stable security definer set search_path = '' as $$
  select m.conversation_id, count(*) from public.messages m join public.conversations c on c.id = m.conversation_id
  where auth.uid() in (c.client_id, c.professional_id) and m.sender_id <> auth.uid() and m.read_at is null
  group by m.conversation_id $$;

-- Reseñas -----------------------------------------------------------------------------
create function public.create_review(p_booking uuid, p_quality int, p_punctuality int, p_communication int, p_value int, p_comment text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('client'); b public.bookings; rid uuid;
begin
  select * into b from public.bookings where id = p_booking and client_id = u.id;
  if b.id is null then raise exception 'Contratación no encontrada.' using errcode = 'P0002'; end if;
  if b.status not in ('release_pending', 'released') then
    raise exception 'Podrás evaluar cuando el trabajo esté finalizado y aprobado.'; end if;
  insert into public.reviews (booking_id, client_id, client_name, professional_id, quality, punctuality, communication, value, comment)
  values (b.id, u.id, b.client_name, b.professional_id, p_quality, p_punctuality, p_communication, p_value, coalesce(trim(p_comment), ''))
  returning id into rid;
  perform public.notify_user(b.professional_id, 'review', 'Nueva reseña', b.client_name || ' evaluó tu trabajo.', '/professional/' || b.professional_id);
  return rid;
exception when unique_violation then raise exception 'Ya evaluaste esta contratación.' using errcode = '23505';
end $$;

create function public.report_review(p_review uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user();
begin
  perform public.enforce_rate_limit('report', 20, interval '1 day');
  insert into public.review_reports (review_id, reporter_id, reason)
  select id, u.id, trim(p_reason) from public.reviews where id = p_review and visibility = 'published'
  on conflict do nothing;
  perform public.notify_admins('review_reported', 'Reseña denunciada', p_reason, '/admin/reviews');
end $$;

-- Verificaciones ------------------------------------------------------------------------
create function public.valid_rut(p_rut text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare body text; s int := 0; m int := 2; i int; d int;
begin
  if p_rut !~ '^[0-9]{7,8}-[0-9K]$' then return false; end if;
  body := split_part(p_rut, '-', 1);
  for i in reverse length(body)..1 loop
    s := s + substr(body, i, 1)::int * m; m := case when m = 7 then 2 else m + 1 end;
  end loop;
  d := 11 - s % 11;
  return split_part(p_rut, '-', 2) = case d when 11 then '0' when 10 then 'K' else d::text end;
end $$;

create function public.submit_identity(p_rut text, p_front text, p_back text, p_selfie text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('professional'); vid uuid; f text;
begin
  perform public.enforce_rate_limit('verification', 10, interval '1 day');
  if not public.valid_rut(p_rut) then raise exception 'El RUT no es válido.'; end if;
  foreach f in array array[p_front, p_back, p_selfie] loop
    if f is null or f not like u.id || '/%' or not exists (select 1 from storage.objects where bucket_id = 'documents' and name = f) then
      raise exception 'Falta un documento o no es válido.' using errcode = '42501'; end if;
  end loop;
  insert into public.identity_verifications (user_id, rut, front_path, back_path, selfie_path)
  values (u.id, p_rut, p_front, p_back, p_selfie) returning id into vid;
  perform public.notify_admins('identity_pending', 'Identidad por revisar', u.first_name || ' ' || u.last_name, '/admin/verifications');
  return vid;
exception when unique_violation then raise exception 'Ya tienes una verificación en curso o aprobada.' using errcode = '23505';
end $$;

create function public.submit_certification(p_code text, p_title text, p_issuer text, p_identifier text, p_expires date, p_document text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.users := public.require_user('professional'); cid uuid;
begin
  perform public.enforce_rate_limit('verification', 10, interval '1 day');
  if p_document not like u.id || '/%' or not exists (select 1 from storage.objects where bucket_id = 'documents' and name = p_document) then
    raise exception 'Adjunta el documento de respaldo.' using errcode = '42501'; end if;
  if p_expires < current_date then raise exception 'La certificación está vencida.'; end if;
  insert into public.professional_certifications (professional_id, credential_code, title, issuer, identifier, expires_on, document_path)
  values (u.id, p_code, trim(p_title), trim(p_issuer), trim(p_identifier), p_expires, p_document) returning id into cid;
  perform public.notify_admins('certification_pending', 'Certificación por revisar', p_title, '/admin/verifications');
  return cid;
end $$;

-- Panel profesional -----------------------------------------------------------------------
create function public.professional_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u public.users := public.require_user('professional');
begin
  return jsonb_build_object(
    'income_month', (select coalesce(sum(net), 0) from public.payouts where professional_id = u.id and status = 'completed'
        and completed_at >= date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago'),
    'income_pending', (select coalesce(sum(professional_net), 0) from public.bookings where professional_id = u.id
        and status in ('payment_confirmed','scheduled','en_route','in_progress','work_finished','pending_approval','release_pending')),
    'active_jobs', (select count(*) from public.bookings where professional_id = u.id and status not in ('released','cancelled','refunded')),
    'completed_jobs', (select count(*) from public.bookings where professional_id = u.id and status = 'released'),
    'new_requests', (select count(*) from public.request_recipients rr join public.service_requests r on r.id = rr.request_id
        where rr.professional_id = u.id and rr.status in ('sent','viewed') and r.status in ('sent','quoted') and r.expires_at > now()),
    'series', (select jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'net', coalesce(t.net, 0), 'jobs', coalesce(t.jobs, 0)) order by m)
      from generate_series(date_trunc('month', now() at time zone 'America/Santiago') - interval '5 months',
                           date_trunc('month', now() at time zone 'America/Santiago'), interval '1 month') m
      left join lateral (select sum(net) as net, count(*) as jobs from public.payouts where professional_id = u.id
        and status = 'completed' and date_trunc('month', completed_at at time zone 'America/Santiago') = m) t on true));
end $$;

grant execute on function
  match_services(text), search_professionals(text,int,int,int,int,int,int,int,numeric,int,boolean,boolean,int,text,int,int),
  public_certifications(uuid), professional_history(uuid),
  create_service_request(int,text,int,text,date,request_urgency,uuid,text[]), cancel_request(uuid), respond_request(uuid,text),
  submit_quotation(uuid,text,int,int,int,date,numeric,text,date), withdraw_quotation(uuid), reject_quotation(uuid,text,boolean),
  accept_quotation(uuid), advance_booking(uuid,text,text,date), open_dispute(uuid,text,text,text[]),
  start_conversation(uuid), send_message(uuid,text,text), mark_conversation_read(uuid), unread_counts(),
  create_review(uuid,int,int,int,int,text), report_review(uuid,text),
  submit_identity(text,text,text,text), submit_certification(text,text,text,text,date,text), professional_dashboard()
to authenticated;
