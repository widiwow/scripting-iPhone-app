-- DATOS DE DEMOSTRACIÓN · SOLO DESARROLLO LOCAL.
-- Personas ficticias. Todos los usuarios quedan con is_demo = true y la app los rotula "Demo".
-- Contraseña de todas las cuentas: Maestro.2026
create function pg_temp.mk(n int, p_email text, p_first text, p_last text, p_role text, p_commune text) returns uuid
language plpgsql as $$
declare uid uuid := ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid;
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', p_email,
    extensions.crypt('Maestro.2026', extensions.gen_salt('bf', 6)), now(), '{"provider":"email","providers":["email"]}',
    jsonb_build_object('first_name', p_first, 'last_name', p_last, 'role', p_role, 'terms_version', 'demo',
      'commune_id', (select id from public.communes where name = p_commune)), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, 'email', jsonb_build_object('sub', uid, 'email', p_email, 'email_verified', true), now(), now(), now());
  update public.users set is_demo = true where id = uid;
  return uid;
end $$;

select pg_temp.mk(1, 'admin@maestro.test', 'Administración', 'Demo', 'client', 'Santiago');
update public.users set role = 'admin' where email = 'admin@maestro.test';
select pg_temp.mk(2, 'cliente@maestro.test', 'Camila', 'Rojas', 'client', 'Ñuñoa');
select pg_temp.mk(3, 'cliente2@maestro.test', 'Diego', 'Fuentes', 'client', 'Providencia');

create temp table demo_pro (n int, first text, last text, commune text, headline text, bio text, years int, radius int, slugs text[], cred text, verified boolean, factor numeric);
insert into demo_pro values
 (11,'Rodrigo','Muñoz','Ñuñoa','Gasfíter · filtraciones y calefont','Atiendo urgencias de agua y mantención de calefont. Explico el problema antes de intervenir y dejo limpio el lugar.',14,18,'{gasfiteria}','sec_gas_3',true,1.0),
 (12,'Patricia','Soto','Providencia','Electricista domiciliaria','Instalaciones y reparaciones eléctricas en casas y departamentos. Entrego informe con cada revisión.',11,20,'{electricidad}','sec_elec_b',true,1.2),
 (13,'Héctor','Vidal','Santiago','Técnico en línea blanca','Reparo lavadoras, secadoras y refrigeradores a domicilio. Repuestos con garantía informada en el presupuesto.',18,22,'{linea-blanca,instalacion-electrodomesticos}','general',true,1.0),
 (14,'Valentina','Araya','Las Condes','Pintura interior y terminaciones','Pintura de interiores con protección completa de pisos y muebles.',7,15,'{pintura,mantencion}',null,true,1.3),
 (15,'Luis','Contreras','Maipú','Gasfitería y techos','Trabajo por presupuesto cerrado. Goteras, canaletas y destapes.',20,16,'{gasfiteria,techos}',null,true,0.85),
 (16,'Marcela','Pizarro','La Florida','Carpintería y muebles a medida','Diseño y armado de muebles. Coordino visita para tomar medidas.',9,18,'{carpinteria,mantencion}','general',true,1.1),
 (17,'Jorge','Tapia','Puente Alto','Maestro en remodelaciones','Baños, cocinas y ampliaciones menores.',22,25,'{construccion,pintura}',null,false,0.9),
 (18,'Ignacio','Bravo','Viña del Mar','Climatización y refrigeración','Instalación y mantención de aire acondicionado residencial y equipos comerciales.',12,25,'{climatizacion,refrigeracion}','general',true,1.1),
 (19,'Carolina','Méndez','Valparaíso','Jardinería y riego','Mantención mensual de jardines y riego eficiente.',6,20,'{jardineria,limpieza}',null,false,0.95),
 (20,'Felipe','Sandoval','Concepción','Electricista y mantención','Tableros, enchufes y arreglos del hogar.',10,20,'{electricidad,mantencion}','sec_elec_d',true,0.95),
 (21,'Andrés','Gallardo','Santiago','Cerrajería a domicilio','Aperturas sin daño y cambio de cerraduras.',8,20,'{cerrajeria,soldadura}',null,true,1.0),
 (22,'Daniela','Reyes','Ñuñoa','Limpieza de hogar y tapices','Productos incluidos. Trabajo sola o en equipo según el tamaño.',5,14,'{limpieza}',null,false,0.9);

do $$
declare d record; uid uuid; adm uuid := '00000000-0000-4000-8000-000000000001'; i int := 0;
begin
  for d in select * from demo_pro order by n loop
    uid := pg_temp.mk(d.n, 'pro' || (d.n - 10) || '@maestro.test', d.first, d.last, 'professional', d.commune);
    update public.professional_profiles set headline = d.headline, bio = d.bio, years_experience = d.years, coverage_radius_km = d.radius,
      is_published = true, accepts_urgent = (d.n % 2 = 1) where user_id = uid;
    if d.verified then
      insert into public.identity_verifications (user_id, rut, front_path, back_path, selfie_path, status, review_note, reviewed_by, reviewed_at)
      values (uid, (10000000 + d.n) || '-0', 'demo', 'demo', 'demo', 'approved', 'Dato de demostración', adm, now());
    end if;
    if d.cred is not null then
      insert into public.professional_certifications (professional_id, credential_code, title, issuer, identifier, expires_on, document_path, status, review_note, reviewed_by, reviewed_at)
      select uid, code, name || ' (demo)', issuer, 'DEMO-' || d.n, current_date + 700, 'demo', 'approved', 'Dato de demostración', adm, now()
      from public.credential_types where code = d.cred;
    end if;
    insert into public.professional_services (professional_id, service_id, price_from)
    select uid, s.id, (round(s.ref_price_min * d.factor / 1000) * 1000)::int from public.services s
    join public.subcategories sc on sc.id = s.subcategory_id join public.categories c on c.id = sc.category_id
    where c.slug = any (d.slugs) and public.has_credential_for(uid, s.id);
    insert into public.service_areas select uid, id from public.communes where name = d.commune;
    insert into public.availability select uid, w, '09:00', case when w = 6 then '14:00' else '19:00' end::time
      from generate_series(1, case when d.n % 3 = 0 then 5 else 6 end) w;
  end loop;
end $$;

-- Historial de contrataciones finalizadas y reseñas demo.
do $$
declare p record; k int; s record; rid uuid; qid uuid; bid uuid; pid uuid; cl uuid; nm text; tot int; fee int; t timestamptz; total_n int := 0;
  comments text[] := array['Llegó a la hora y explicó todo con claridad.','Buen trabajo, quedó funcionando perfecto.','Muy ordenado y amable. Lo volvería a contratar.',
    'Cumplió con lo presupuestado, sin cobros extra.','Buen resultado, aunque se demoró un poco más de lo previsto.','Excelente comunicación durante todo el trabajo.'];
begin
  for p in select pp.*, dp.n from public.professional_profiles pp join demo_pro dp on pp.user_id = ('00000000-0000-4000-8000-' || lpad(dp.n::text, 12, '0'))::uuid order by dp.n loop
    for k in 1..(2 + (p.n * 5) % 7) loop
      total_n := total_n + 1;
      cl := case when k % 2 = 0 then '00000000-0000-4000-8000-000000000002' else '00000000-0000-4000-8000-000000000003' end::uuid;
      nm := case when k % 2 = 0 then 'Camila R.' else 'Diego F.' end;
      t := now() - make_interval(days => 8 + k * 23 + p.n % 9);
      select sv.id, sv.name, ps.price_from into s from public.professional_services ps join public.services sv on sv.id = ps.service_id
        where ps.professional_id = p.user_id order by sv.id offset (k - 1) % (select count(*) from public.professional_services where professional_id = p.user_id) limit 1;
      tot := s.price_from + 15000; fee := round(tot * 0.10);
      insert into public.service_requests (client_id, client_name, service_id, description, commune_id, status, created_at, target_professional_id)
        values (cl, nm, s.id, 'Solicitud de demostración: ' || s.name, p.commune_id, 'accepted', t - interval '5 days', p.user_id) returning id into rid;
      insert into public.request_recipients (request_id, professional_id, status, created_at, responded_at) values (rid, p.user_id, 'quoted', t - interval '5 days', t - interval '4 days');
      insert into public.quotations (request_id, professional_id, description, labor, materials, estimated_date, estimated_hours, valid_until, status, created_at)
        values (rid, p.user_id, 'Trabajo de demostración: ' || s.name, tot - 15000, 15000, t::date, 3, t::date + 10, 'accepted', t - interval '4 days') returning id into qid;
      insert into public.bookings (request_id, quotation_id, client_id, client_name, professional_id, professional_name, service_name, status, terms, total,
        commission_rate, commission_fixed, commission, professional_net, scheduled_date, completed_at, created_at)
        values (rid, qid, cl, nm, p.user_id, p.display_name, s.name, 'released',
          jsonb_build_object('description', 'Trabajo de demostración: ' || s.name, 'labor', tot - 15000, 'materials', 15000, 'extras', 0, 'total', tot,
            'estimated_date', t::date, 'estimated_hours', 3, 'conditions', ''), tot, 0.10, 0, fee, tot - fee, t::date, t, t - interval '3 days') returning id into bid;
      insert into public.booking_events (booking_id, to_status, actor_kind, note, created_at) values (bid, 'payment_pending', 'client', 'Presupuesto aceptado', t - interval '3 days'),
        (bid, 'payment_confirmed', 'system', 'Pago sandbox', t - interval '3 days'), (bid, 'released', 'system', 'Pago sandbox liberado', t);
      insert into public.payments (booking_id, payer_id, provider, status, amount, idempotency_key, external_id, approved_at, created_at)
        values (bid, cl, 'sandbox', 'approved', tot, 'demo-' || bid, 'demo-' || bid, t - interval '3 days', t - interval '3 days') returning id into pid;
      insert into public.payouts (booking_id, payment_id, professional_id, gross, commission, net, provider, status, external_ref, completed_at, created_at)
        values (bid, pid, p.user_id, tot, fee, tot - fee, 'sandbox', 'completed', 'demo', t, t);
      if k > 1 or p.n > 11 then
        insert into public.reviews (booking_id, client_id, client_name, professional_id, quality, punctuality, communication, value, comment, created_at)
          values (bid, cl, nm, p.user_id, 5 - (k * p.n) % 2, 5 - (k + p.n) % 2, 5, 5 - (k * 3 + p.n) % 3 / 2, comments[1 + (k + p.n) % 6], t + interval '1 day');
      end if;
    end loop;
    perform public.refresh_professional(p.user_id);
  end loop;
end $$;

-- Solicitudes en curso para explorar la app: una con dos presupuestos y un trabajo pagado.
do $$
declare cam uuid := '00000000-0000-4000-8000-000000000002'; rod uuid := '00000000-0000-4000-8000-000000000011'; luis uuid := '00000000-0000-4000-8000-000000000015';
  vale uuid := '00000000-0000-4000-8000-000000000014'; rid uuid; q uuid; b uuid; pay public.payments; leak int; paint int; nun int;
begin
  select id into leak from public.services where name = 'Reparación de filtraciones';
  select id into paint from public.services where name = 'Pintura de habitación';
  select id into nun from public.communes where name = 'Ñuñoa';
  perform set_config('request.jwt.claims', json_build_object('sub', cam)::text, true);
  rid := public.create_service_request(leak, 'Filtración bajo el lavaplatos de la cocina. Moja el mueble al abrir la llave.', nun, 'Av. Irarrázaval 0000, depto. demo', current_date + 3, 'this_week');
  insert into public.request_recipients (request_id, professional_id) values (rid, luis) on conflict do nothing;
  perform set_config('request.jwt.claims', json_build_object('sub', rod)::text, true);
  perform public.submit_quotation(rid, 'Cambio de sifón y sellado de la conexión de agua fría.', 32000, 9000, 0, current_date + 3, 2, 'Garantía de 3 meses sobre la mano de obra.', current_date + 10);
  perform set_config('request.jwt.claims', json_build_object('sub', luis)::text, true);
  perform public.submit_quotation(rid, 'Revisión de la red, cambio de flexible y sifón.', 25000, 12000, 5000, current_date + 5, 3, 'Incluye traslado.', current_date + 7);

  perform set_config('request.jwt.claims', json_build_object('sub', cam)::text, true);
  rid := public.create_service_request(paint, 'Pintar dormitorio de 12 m2, muros blancos. El cielo está en buen estado.', nun, 'Av. Irarrázaval 0000, depto. demo', current_date + 6, 'flexible', vale);
  perform set_config('request.jwt.claims', json_build_object('sub', vale)::text, true);
  q := public.submit_quotation(rid, 'Preparación de muros y dos manos de látex lavable.', 90000, 38000, 0, current_date + 6, 8, '50 m2 de muro como máximo.', current_date + 15);
  perform set_config('request.jwt.claims', json_build_object('sub', cam)::text, true);
  b := public.accept_quotation(q);
  pay := public.create_payment(b, 'demo-seed-payment-1');
  perform public.apply_payment_event('sandbox', 'demo-seed-event-1', pay.id, 'demo-seed-ext-1', 'approved', pay.amount, 'CLP');
  perform public.send_message((select id from public.conversations where booking_id = b), 'Hola, ¿puedes llegar a las 9:30?');
  delete from public.rate_limit_events;
end $$;
