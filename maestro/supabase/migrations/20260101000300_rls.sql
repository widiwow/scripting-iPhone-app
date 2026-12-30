-- Row Level Security. Regla general: la app LEE según estas políticas y ESCRIBE
-- a través de funciones; las excepciones de escritura directa están al final.

do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('revoke all on public.%I from anon, authenticated', t.tablename);
    execute format('grant all on public.%I to service_role', t.tablename);
  end loop;
end $$;
grant usage on all sequences in schema public to service_role;

-- Catálogo público (el registro necesita comunas antes de iniciar sesión)
do $$ declare t text; begin
  foreach t in array array['regions','communes','categories','subcategories','services','credential_types',
                           'service_credential_requirements'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy read_all on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

grant select on users, client_profiles, professional_profiles, professional_services, service_areas, availability,
  portfolios, identity_verifications, professional_certifications, service_requests, request_addresses, request_photos,
  request_recipients, quotations, bookings, booking_events, payments, payouts, refunds, disputes, dispute_photos,
  conversations, messages, reviews, review_reports, favorites, notifications, plans, professional_subscriptions,
  sponsored_placements, platform_settings, payment_events, admin_audit_logs to authenticated;

create policy own on users for select to authenticated using (id = (select auth.uid()) or (select is_admin()));
create policy own on client_profiles for select to authenticated using (user_id = (select auth.uid()) or (select is_admin()));

create policy visible on professional_profiles for select to authenticated
  using ((is_published and not is_suspended) or user_id = (select auth.uid()) or (select is_admin()));
-- Heredan la visibilidad del perfil (la subconsulta aplica su RLS).
create policy visible on professional_services for select to authenticated
  using (exists (select 1 from professional_profiles p where p.user_id = professional_id));
create policy visible on service_areas for select to authenticated
  using (exists (select 1 from professional_profiles p where p.user_id = professional_id));
create policy visible on availability for select to authenticated
  using (exists (select 1 from professional_profiles p where p.user_id = professional_id));
create policy visible on portfolios for select to authenticated
  using (exists (select 1 from professional_profiles p where p.user_id = professional_id));

create policy own on identity_verifications for select to authenticated
  using (user_id = (select auth.uid()) or (select is_admin()));
create policy own on professional_certifications for select to authenticated
  using (professional_id = (select auth.uid()) or (select is_admin()));

create policy participants on service_requests for select to authenticated
  using (client_id = (select auth.uid()) or is_request_recipient(id) or (select is_admin()));
create policy need_to_know on request_addresses for select to authenticated
  using (owns_request(request_id) or can_see_address(request_id) or (select is_admin()));
create policy participants on request_photos for select to authenticated
  using (exists (select 1 from service_requests r where r.id = request_id));
create policy participants on request_recipients for select to authenticated
  using (professional_id = (select auth.uid()) or owns_request(request_id) or (select is_admin()));
-- Un profesional nunca ve los presupuestos de su competencia.
create policy participants on quotations for select to authenticated
  using (professional_id = (select auth.uid()) or owns_request(request_id) or (select is_admin()));

create policy participants on bookings for select to authenticated
  using ((select auth.uid()) in (client_id, professional_id) or (select is_admin()));
create policy participants on booking_events for select to authenticated
  using (in_booking(booking_id) or (select is_admin()));
create policy payer on payments for select to authenticated
  using (payer_id = (select auth.uid()) or (select is_admin()));
create policy payee on payouts for select to authenticated
  using (professional_id = (select auth.uid()) or (select is_admin()));
create policy participants on refunds for select to authenticated
  using (in_booking(booking_id) or (select is_admin()));
create policy participants on disputes for select to authenticated
  using (in_booking(booking_id) or (select is_admin()));
create policy participants on dispute_photos for select to authenticated
  using (exists (select 1 from disputes d where d.id = dispute_id));

create policy participants on conversations for select to authenticated
  using ((select auth.uid()) in (client_id, professional_id));
create policy participants on messages for select to authenticated using (in_conversation(conversation_id));

create policy visible on reviews for select to authenticated
  using (visibility = 'published' or client_id = (select auth.uid()) or (select is_admin()));
create policy own on review_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select is_admin()));

create policy own on notifications for select to authenticated using (user_id = (select auth.uid()));
create policy read_all on plans for select to authenticated using (is_active or (select is_admin()));
create policy own on professional_subscriptions for select to authenticated
  using (professional_id = (select auth.uid()) or (select is_admin()));
create policy admin_only on sponsored_placements for select to authenticated using ((select is_admin()));
create policy read_all on platform_settings for select to authenticated using (true);
create policy admin_only on payment_events for select to authenticated using ((select is_admin()));
create policy admin_only on admin_audit_logs for select to authenticated using ((select is_admin()));

-- Escrituras directas permitidas, limitadas por columna -----------------------
grant update (first_name, last_name, phone, commune_id, avatar_path) on users to authenticated;
create policy edit_own on users for update to authenticated
  using (id = (select auth.uid()) and status = 'active') with check (id = (select auth.uid()));
grant update (default_address) on client_profiles to authenticated;
create policy edit_own on client_profiles for update to authenticated
  using (user_id = (select auth.uid()) and (select is_active_user())) with check (user_id = (select auth.uid()));
grant update (headline, bio, years_experience, commune_id, coverage_radius_km, avatar_path, is_published, accepts_urgent)
  on professional_profiles to authenticated;
create policy edit_own on professional_profiles for update to authenticated
  using (user_id = (select auth.uid()) and (select is_active_user())) with check (user_id = (select auth.uid()));

grant insert, update, delete on professional_services, service_areas, availability to authenticated;
grant insert, delete on portfolios to authenticated;
do $$ declare t text; begin
  foreach t in array array['professional_services','service_areas','availability','portfolios'] loop
    execute format($p$create policy manage_own on public.%I for all to authenticated
      using (professional_id = (select auth.uid()) and (select is_active_user()))
      with check (professional_id = (select auth.uid()) and (select is_active_user()))$p$, t);
  end loop;
end $$;

grant insert, delete on favorites to authenticated;
create policy manage_own on favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant update (read_at) on notifications to authenticated;
create policy edit_own on notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant execute on function norm(text), is_admin(), is_active_user(), distance_km(float8, float8, float8, float8),
  is_request_recipient(uuid), owns_request(uuid), can_see_address(uuid), in_booking(uuid), in_conversation(uuid)
  to authenticated, service_role;
