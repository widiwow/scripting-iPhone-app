-- Funciones base, triggers y reputación derivada.

create function public.norm(t text) returns text
language sql immutable parallel safe set search_path = '' as
$$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))) $$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.users
     where id = (select auth.uid()) and role = 'admin' and status = 'active') $$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.users where id = (select auth.uid()) and status = 'active') $$;

-- Devuelve al usuario actual o corta la operación.
create function public.require_user(p_role public.user_role default null) returns public.users
language plpgsql stable security definer set search_path = '' as $$
declare u public.users;
begin
  select * into u from public.users where id = auth.uid();
  if u.id is null then raise exception 'Debes iniciar sesión.' using errcode = '28000'; end if;
  if u.status <> 'active' then raise exception 'Tu cuenta está suspendida.' using errcode = '42501'; end if;
  if p_role is not null and u.role <> p_role then
    raise exception 'No tienes permiso para realizar esta acción.' using errcode = '42501';
  end if;
  return u;
end $$;

create function public.short_name(p_first text, p_last text) returns text
language sql immutable set search_path = '' as
$$ select trim(p_first) || ' ' || upper(left(trim(p_last), 1)) || '.' $$;

create function public.enforce_rate_limit(p_action text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  -- Serializa por usuario y acción para que peticiones paralelas no salten el límite.
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_action, 0));
  delete from public.rate_limit_events
    where user_id = auth.uid() and action = p_action and created_at < now() - p_window;
  select count(*) into n from public.rate_limit_events where user_id = auth.uid() and action = p_action;
  if n >= p_max then
    raise exception 'Has superado el límite de solicitudes. Inténtalo más tarde.' using errcode = 'P0429';
  end if;
  insert into public.rate_limit_events (user_id, action) values (auth.uid(), p_action);
end $$;

create function public.notify_user(p_user uuid, p_type text, p_title text, p_body text, p_link text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link)
  values (p_user, p_type, p_title, left(p_body, 300), p_link) $$;

create function public.notify_admins(p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link)
  select id, p_type, p_title, left(p_body, 300), p_link from public.users where role = 'admin' and status = 'active' $$;

create function public.write_audit(p_action text, p_entity text, p_entity_id text, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_audit_logs (admin_id, action, entity, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_details, '{}')) $$;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['users','client_profiles','professional_profiles','service_requests','quotations',
    'bookings','payments','platform_settings','push_tokens'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

create function public.distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8
language sql immutable parallel safe set search_path = '' as $$
  select 12742 * asin(sqrt(least(1, power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))) $$;

-- Alta de usuario: el rol se toma de los metadatos, pero 'admin' nunca se acepta.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}');
  r public.user_role := case when m->>'role' = 'professional' then 'professional' else 'client' end;
  c int := case when m->>'commune_id' ~ '^[0-9]{1,6}$' then (m->>'commune_id')::int end;
  fn text := coalesce(nullif(left(trim(m->>'first_name'), 60), ''), 'Usuario');
  ln text := coalesce(nullif(left(trim(m->>'last_name'), 60), ''), 'MAESTRO');
begin
  if not exists (select 1 from public.communes where id = c) then c := null; end if;
  insert into public.users (id, role, first_name, last_name, email, phone, commune_id, terms_accepted_at, terms_version)
  values (new.id, r, fn, ln, new.email,
    case when m->>'phone' ~ '^\+569[0-9]{8}$' then m->>'phone' end, c,
    case when m->>'terms_version' is not null then now() end, left(m->>'terms_version', 20));
  if r = 'client' then
    insert into public.client_profiles (user_id) values (new.id);
  else
    insert into public.professional_profiles (user_id, display_name, commune_id) values (new.id, fn || ' ' || ln, c);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auth es la fuente de verdad del correo y del teléfono verificado.
create function public.sync_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.users set email = coalesce(new.email, email),
    phone = case when new.phone_confirmed_at is not null and coalesce(new.phone, '') ~ '^569[0-9]{8}$'
                 then '+' || new.phone else phone end,
    phone_verified_at = case when coalesce(new.phone, '') <> '' then new.phone_confirmed_at else phone_verified_at end
  where id = new.id and status <> 'deleted';
  return new;
end $$;
create trigger on_auth_user_updated after update of email, phone, phone_confirmed_at on auth.users
  for each row execute function public.sync_auth_user();

create function public.on_user_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.phone is distinct from old.phone and new.phone_verified_at is not distinct from old.phone_verified_at then
    new.phone_verified_at := null; -- cambiar el número invalida la verificación
  end if;
  update public.professional_profiles set
    display_name = new.first_name || ' ' || new.last_name,
    is_suspended = (new.status <> 'active'), is_demo = new.is_demo
  where user_id = new.id;
  return new;
end $$;
create trigger user_change before update on users for each row execute function public.on_user_change();

-- Credenciales --------------------------------------------------------------
create function public.has_credential_for(p_professional uuid, p_service int) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.service_credential_requirements where service_id = p_service)
    or exists (
      select 1 from public.professional_certifications c
      join public.service_credential_requirements r on r.credential_code = c.credential_code and r.service_id = p_service
      where c.professional_id = p_professional and c.status = 'approved'
        and (c.expires_on is null or c.expires_on >= current_date)) $$;

create function public.check_professional_service() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_credential_for(new.professional_id, new.service_id) then
    raise exception 'Este servicio está regulado: necesitas una credencial SEC vigente y aprobada.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger check_credential before insert or update on professional_services
  for each row execute function public.check_professional_service();

-- Recalcula todo lo derivado de un profesional. Nadie puede escribir estos valores a mano.
create function public.refresh_professional(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare idv boolean; idp boolean; cert boolean; ravg numeric; rcount int; jobs int; answered int; asked int;
begin
  select coalesce(bool_or(status = 'approved'), false), coalesce(bool_or(status = 'pending'), false)
    into idv, idp from public.identity_verifications where user_id = p_id;
  select exists (select 1 from public.professional_certifications where professional_id = p_id
    and status = 'approved' and (expires_on is null or expires_on >= current_date)) into cert;
  select coalesce(avg(overall), 0), count(*) into ravg, rcount
    from public.reviews where professional_id = p_id and visibility = 'published';
  select count(*) into jobs from public.bookings where professional_id = p_id and status = 'released';
  select count(*) filter (where status in ('quoted', 'declined')), count(*) into answered, asked
    from public.request_recipients where professional_id = p_id
    and (status in ('quoted', 'declined') or created_at < now() - interval '48 hours');
  update public.professional_profiles set
    identity_verified = idv, certification_verified = cert,
    rating_avg = round(ravg, 2), rating_count = rcount, completed_jobs = jobs,
    response_rate = case when asked >= 5 then round(100.0 * answered / asked) end,
    verification_level = case
      when idv and jobs >= 5 then 5 when idv and cert then 4 when idv then 3 when idp then 2 else 1 end
  where user_id = p_id;
end $$;

create function public.refresh_professional_trigger() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(coalesce(new, old));
begin
  perform public.refresh_professional(coalesce(r->>'professional_id', r->>'user_id')::uuid);
  return null;
end $$;
create trigger refresh_stats after insert or update or delete on identity_verifications
  for each row execute function public.refresh_professional_trigger();
create trigger refresh_stats after insert or update or delete on professional_certifications
  for each row execute function public.refresh_professional_trigger();
create trigger refresh_stats after insert or update or delete on reviews
  for each row execute function public.refresh_professional_trigger();
create trigger refresh_stats after insert or update of status on bookings
  for each row execute function public.refresh_professional_trigger();
create trigger refresh_stats after update of status on request_recipients
  for each row execute function public.refresh_professional_trigger();

-- El historial de una contratación y la auditoría son inmutables.
create function public.forbid_change() returns trigger language plpgsql set search_path = '' as
$$ begin raise exception 'Este registro es inmutable.' using errcode = '42501'; end $$;
create trigger immutable before update on booking_events for each row execute function public.forbid_change();
create trigger immutable before update or delete on admin_audit_logs for each row execute function public.forbid_change();

create function public.can_see_address(p_request uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bookings where request_id = p_request and professional_id = (select auth.uid())
    and status in ('payment_confirmed','scheduled','en_route','in_progress','work_finished','pending_approval','disputed')) $$;

create function public.is_request_recipient(p_request uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.request_recipients
    where request_id = p_request and professional_id = (select auth.uid())) $$;

create function public.owns_request(p_request uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.service_requests where id = p_request and client_id = (select auth.uid())) $$;

create function public.in_booking(p_booking uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bookings
    where id = p_booking and (select auth.uid()) in (client_id, professional_id)) $$;

create function public.in_conversation(p_conversation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations
    where id = p_conversation and (select auth.uid()) in (client_id, professional_id)) $$;
