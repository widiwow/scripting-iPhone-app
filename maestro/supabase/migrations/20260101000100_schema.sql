-- MAESTRO · Esquema base
-- Convención: montos en CLP (enteros), fechas en timestamptz, estados con enums.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Nada queda expuesto por defecto: cada permiso se concede de forma explícita.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create type user_role as enum ('client', 'professional', 'admin');
create type account_status as enum ('active', 'suspended', 'deleted');
create type review_state as enum ('pending', 'approved', 'rejected', 'expired');
create type credential_family as enum ('sec_electricidad', 'sec_gas', 'general');
create type request_status as enum ('sent', 'quoted', 'accepted', 'cancelled', 'expired');
create type request_urgency as enum ('flexible', 'this_week', 'urgent');
create type recipient_status as enum ('sent', 'viewed', 'quoted', 'declined');
create type quotation_status as enum
  ('sent', 'changes_requested', 'accepted', 'rejected', 'superseded', 'withdrawn', 'expired');
create type booking_status as enum (
  'payment_pending', 'payment_confirmed', 'scheduled', 'en_route', 'in_progress',
  'work_finished', 'pending_approval', 'release_pending', 'released',
  'disputed', 'refund_pending', 'refunded', 'cancelled');
create type payment_provider as enum ('sandbox', 'mercadopago');
create type payment_status as enum (
  'created', 'pending', 'approved', 'rejected', 'cancelled',
  'amount_mismatch', 'partially_refunded', 'refunded', 'charged_back');
create type settlement_status as enum ('pending', 'processing', 'completed', 'failed', 'manual_required');
create type dispute_status as enum ('open', 'resolved');
create type dispute_resolution as enum ('full_refund', 'partial_refund', 'release');
create type review_visibility as enum ('published', 'hidden');

-- Territorio ---------------------------------------------------------------
create table regions (
  id smallint primary key,
  name text not null unique,
  sort smallint not null
);
create table communes (
  id int generated always as identity primary key,
  region_id smallint not null references regions(id),
  name text not null,
  lat double precision not null, -- centroide aproximado
  lng double precision not null,
  unique (region_id, name)
);

-- Usuarios -----------------------------------------------------------------
create table users (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'client',
  status account_status not null default 'active',
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  email text not null,
  phone text check (phone is null or phone ~ '^\+569[0-9]{8}$'),
  phone_verified_at timestamptz,
  commune_id int references communes(id),
  avatar_path text,
  terms_accepted_at timestamptz,
  terms_version text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index users_role_idx on users (role, status);

create table client_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  default_address text check (char_length(default_address) <= 200),
  updated_at timestamptz not null default now()
);

create table professional_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  display_name text not null,
  headline text not null default '' check (char_length(headline) <= 90),
  bio text not null default '' check (char_length(bio) <= 1500),
  years_experience smallint not null default 0 check (years_experience between 0 and 70),
  commune_id int references communes(id),
  coverage_radius_km smallint not null default 10 check (coverage_radius_km between 1 and 150),
  avatar_path text,
  is_published boolean not null default false,
  accepts_urgent boolean not null default false,
  -- Columnas derivadas: solo las escribe el backend.
  is_suspended boolean not null default false,
  is_demo boolean not null default false,
  verification_level smallint not null default 1 check (verification_level between 1 and 5),
  identity_verified boolean not null default false,
  certification_verified boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  completed_jobs int not null default 0,
  response_rate smallint, -- null mientras no haya muestra suficiente
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index professional_visible_idx on professional_profiles (is_published, is_suspended);
create index professional_commune_idx on professional_profiles (commune_id);

-- Catálogo -----------------------------------------------------------------
create table categories (
  id int generated always as identity primary key,
  slug text not null unique,
  name text not null unique,
  icon text not null,
  description text not null,
  keywords text not null default '',
  special_requirements text,
  sort smallint not null default 0,
  is_active boolean not null default true
);
create table subcategories (
  id int generated always as identity primary key,
  category_id int not null references categories(id) on delete cascade,
  name text not null,
  unique (category_id, name)
);
create table services (
  id int generated always as identity primary key,
  subcategory_id int not null references subcategories(id) on delete cascade,
  name text not null,
  keywords text not null default '',
  ref_price_min int not null check (ref_price_min >= 0),
  ref_price_max int not null,
  is_popular boolean not null default false,
  is_active boolean not null default true,
  unique (subcategory_id, name),
  check (ref_price_max >= ref_price_min)
);
create table credential_types (
  code text primary key,
  family credential_family not null,
  name text not null,
  issuer text not null,
  scope text not null, -- actividades autorizadas (texto referencial, editable por administración)
  sort smallint not null default 0
);
-- Un servicio regulado acepta CUALQUIERA de las credenciales listadas.
create table service_credential_requirements (
  service_id int not null references services(id) on delete cascade,
  credential_code text not null references credential_types(code),
  primary key (service_id, credential_code)
);

-- Oferta profesional -------------------------------------------------------
create table professional_services (
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  service_id int not null references services(id),
  price_from int not null check (price_from between 1000 and 50000000),
  created_at timestamptz not null default now(),
  primary key (professional_id, service_id)
);
create index professional_services_service_idx on professional_services (service_id);
create table service_areas (
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  commune_id int not null references communes(id),
  primary key (professional_id, commune_id)
);
create index service_areas_commune_idx on service_areas (commune_id);
create table availability (
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- ISO: 1 = lunes
  start_time time not null,
  end_time time not null,
  primary key (professional_id, weekday),
  check (end_time > start_time)
);
create table portfolios (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  image_path text not null,
  created_at timestamptz not null default now()
);
create index portfolios_professional_idx on portfolios (professional_id);

-- Verificación: identidad y competencias son procesos independientes --------
create table identity_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  rut text not null check (rut ~ '^[0-9]{7,8}-[0-9K]$'),
  front_path text not null,
  back_path text not null,
  selfie_path text not null,
  status review_state not null default 'pending',
  review_note text,
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index identity_one_open_idx on identity_verifications (user_id)
  where status in ('pending', 'approved');
create unique index identity_rut_unique_idx on identity_verifications (rut)
  where status = 'approved';
create table professional_certifications (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  credential_code text not null references credential_types(code),
  title text not null check (char_length(title) between 1 and 120),
  issuer text not null check (char_length(issuer) between 1 and 120),
  identifier text not null check (char_length(identifier) between 1 and 60),
  expires_on date,
  document_path text not null,
  status review_state not null default 'pending',
  review_note text,
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index certifications_professional_idx on professional_certifications (professional_id, status);

-- Solicitudes y presupuestos -----------------------------------------------
create sequence request_code_seq;
create sequence booking_code_seq;
create table service_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'SOL-' || lpad(nextval('request_code_seq')::text, 6, '0'),
  client_id uuid not null references users(id),
  client_name text not null,
  service_id int not null references services(id),
  description text not null check (char_length(description) between 10 and 2000),
  commune_id int not null references communes(id),
  desired_date date,
  urgency request_urgency not null default 'flexible',
  target_professional_id uuid references professional_profiles(user_id),
  status request_status not null default 'sent',
  expires_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_client_idx on service_requests (client_id, created_at desc);
-- La dirección exacta vive aparte para poder protegerla con su propia política.
create table request_addresses (
  request_id uuid primary key references service_requests(id) on delete cascade,
  address_line text not null check (char_length(address_line) between 3 and 200)
);
create table request_photos (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references service_requests(id) on delete cascade,
  path text not null
);
create index request_photos_request_idx on request_photos (request_id);
create table request_recipients (
  request_id uuid not null references service_requests(id) on delete cascade,
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  status recipient_status not null default 'sent',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (request_id, professional_id)
);
create index recipients_professional_idx on request_recipients (professional_id, status);
create table quotations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references service_requests(id) on delete cascade,
  professional_id uuid not null references professional_profiles(user_id),
  version smallint not null default 1,
  description text not null check (char_length(description) between 10 and 2000),
  labor int not null check (labor >= 0),
  materials int not null default 0 check (materials >= 0),
  extras int not null default 0 check (extras >= 0),
  total int not null generated always as (labor + materials + extras) stored,
  estimated_date date not null,
  estimated_hours numeric(5,1) not null check (estimated_hours > 0 and estimated_hours <= 2000),
  conditions text not null default '' check (char_length(conditions) <= 1000),
  valid_until date not null,
  status quotation_status not null default 'sent',
  client_note text check (char_length(client_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (labor <= 50000000 and materials <= 50000000 and extras <= 50000000),
  check (labor + materials + extras between 1000 and 100000000)
);
create unique index quotation_one_live_idx on quotations (request_id, professional_id)
  where status in ('sent', 'changes_requested', 'accepted');
create unique index quotation_one_accepted_idx on quotations (request_id) where status = 'accepted';
create index quotations_professional_idx on quotations (professional_id, status);

-- Contrataciones -----------------------------------------------------------
create table bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'MAE-' || lpad(nextval('booking_code_seq')::text, 6, '0'),
  request_id uuid not null unique references service_requests(id),
  quotation_id uuid not null unique references quotations(id),
  client_id uuid not null references users(id),
  client_name text not null,
  professional_id uuid not null references professional_profiles(user_id),
  professional_name text not null,
  service_name text not null,
  status booking_status not null default 'payment_pending',
  terms jsonb not null, -- copia inmutable de lo acordado
  total int not null check (total > 0),
  commission_rate numeric(5,4) not null,
  commission_fixed int not null,
  commission int not null check (commission >= 0),
  professional_net int not null check (professional_net >= 0),
  scheduled_date date not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id <> professional_id),
  check (commission + professional_net = total)
);
create index bookings_client_idx on bookings (client_id, status);
create index bookings_professional_idx on bookings (professional_id, status);
create table booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  from_status booking_status,
  to_status booking_status not null,
  actor_id uuid references users(id),
  actor_kind text not null check (actor_kind in ('client', 'professional', 'admin', 'system')),
  note text,
  created_at timestamptz not null default now()
);
create index booking_events_booking_idx on booking_events (booking_id, id);
-- Máquina de estados declarativa: lo que no está aquí no puede ocurrir.
create table booking_transitions (
  from_status booking_status not null,
  to_status booking_status not null,
  actor_kind text not null check (actor_kind in ('client', 'professional', 'admin', 'system')),
  primary key (from_status, to_status, actor_kind)
);
insert into booking_transitions values
  ('payment_pending', 'payment_confirmed', 'system'),
  ('payment_pending', 'cancelled', 'client'),
  ('payment_pending', 'cancelled', 'professional'),
  ('payment_confirmed', 'scheduled', 'professional'),
  ('payment_confirmed', 'refund_pending', 'client'),
  ('payment_confirmed', 'refund_pending', 'professional'),
  ('scheduled', 'refund_pending', 'client'),
  ('scheduled', 'refund_pending', 'professional'),
  ('scheduled', 'en_route', 'professional'),
  ('en_route', 'in_progress', 'professional'),
  ('in_progress', 'work_finished', 'professional'),
  ('work_finished', 'pending_approval', 'system'),
  ('pending_approval', 'release_pending', 'client'),
  ('release_pending', 'released', 'system'),
  ('scheduled', 'disputed', 'client'),
  ('en_route', 'disputed', 'client'),
  ('in_progress', 'disputed', 'client'),
  ('in_progress', 'disputed', 'professional'),
  ('pending_approval', 'disputed', 'client'),
  ('pending_approval', 'disputed', 'professional'),
  ('disputed', 'release_pending', 'admin'),
  ('disputed', 'refund_pending', 'admin'),
  ('refund_pending', 'refunded', 'system');

-- Pagos --------------------------------------------------------------------
create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id),
  payer_id uuid not null references users(id),
  provider payment_provider not null,
  status payment_status not null default 'created',
  amount int not null check (amount > 0),
  refunded_amount int not null default 0,
  currency text not null default 'CLP' check (currency = 'CLP'),
  idempotency_key text not null unique check (char_length(idempotency_key) between 8 and 100),
  external_id text,
  checkout_url text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, external_id),
  check (refunded_amount between 0 and amount)
);
create index payments_booking_idx on payments (booking_id);
create index payments_payer_idx on payments (payer_id);
create table payment_events (
  id bigint generated always as identity primary key,
  payment_id uuid not null references payments(id),
  provider payment_provider not null,
  provider_event_id text not null,
  reported_status payment_status not null,
  reported_amount int,
  outcome text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);
create table disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id),
  opened_by uuid not null references users(id),
  reason text not null check (reason in ('not_done', 'poor_quality', 'different_from_quote', 'damage', 'no_show', 'other')),
  description text not null check (char_length(description) between 20 and 3000),
  status dispute_status not null default 'open',
  resolution dispute_resolution,
  resolution_note text,
  refund_amount int,
  resolved_by uuid references users(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create table dispute_photos (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references disputes(id) on delete cascade,
  path text not null
);
create table payouts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id), -- impide liberar dos veces
  payment_id uuid not null references payments(id),
  professional_id uuid not null references professional_profiles(user_id),
  gross int not null check (gross > 0),
  commission int not null check (commission >= 0),
  net int not null check (net >= 0),
  provider payment_provider not null,
  status settlement_status not null default 'pending',
  external_ref text,
  last_error text,
  claimed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (commission + net = gross)
);
create index payouts_professional_idx on payouts (professional_id, status);
create table refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references payments(id), -- un reembolso por pago
  booking_id uuid not null references bookings(id),
  dispute_id uuid references disputes(id),
  amount int not null check (amount > 0),
  reason text not null,
  provider payment_provider not null,
  status settlement_status not null default 'pending',
  external_ref text,
  last_error text,
  claimed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index refunds_booking_idx on refunds (booking_id);

-- Mensajería ---------------------------------------------------------------
create table conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references users(id),
  professional_id uuid not null references professional_profiles(user_id),
  booking_id uuid unique references bookings(id),
  client_name text not null,
  professional_name text not null,
  subject text,
  last_message text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (client_id <> professional_id)
);
create unique index conversations_inquiry_idx on conversations (client_id, professional_id)
  where booking_id is null;
create index conversations_client_idx on conversations (client_id, last_message_at desc);
create index conversations_professional_idx on conversations (professional_id, last_message_at desc);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references users(id),
  body text not null default '' check (char_length(body) <= 2000),
  image_path text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (body <> '' or image_path is not null)
);
create index messages_conversation_idx on messages (conversation_id, created_at desc);
create index messages_unread_idx on messages (conversation_id, sender_id) where read_at is null;

-- Reputación ---------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id), -- una reseña por contratación
  client_id uuid not null references users(id),
  client_name text not null,
  professional_id uuid not null references professional_profiles(user_id),
  quality smallint not null check (quality between 1 and 5),
  punctuality smallint not null check (punctuality between 1 and 5),
  communication smallint not null check (communication between 1 and 5),
  value smallint not null check (value between 1 and 5),
  overall numeric(3,2) not null generated always as ((quality + punctuality + communication + value) / 4.0) stored,
  comment text not null default '' check (char_length(comment) <= 1500),
  visibility review_visibility not null default 'published',
  created_at timestamptz not null default now(),
  check (client_id <> professional_id)
);
create index reviews_professional_idx on reviews (professional_id, visibility, created_at desc);
create table review_reports (
  review_id uuid not null references reviews(id) on delete cascade,
  reporter_id uuid not null references users(id),
  reason text not null check (char_length(reason) between 5 and 500),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (review_id, reporter_id)
);

create table favorites (
  user_id uuid not null references users(id) on delete cascade,
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, professional_id)
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link text, -- ruta interna de la app
  read_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);
create index notifications_unpushed_idx on notifications (created_at) where pushed_at is null;
create table push_tokens (
  token text primary key,
  user_id uuid not null references users(id) on delete cascade,
  updated_at timestamptz not null default now()
);

-- Monetización (arquitectura; no se cobra ningún plan todavía) --------------
create table plans (
  code text primary key,
  name text not null,
  monthly_price int not null check (monthly_price >= 0),
  commission_rate numeric(5,4) check (commission_rate between 0 and 0.5), -- null = tasa general
  benefits text not null,
  is_active boolean not null default false
);
create table professional_subscriptions (
  professional_id uuid primary key references professional_profiles(user_id) on delete cascade,
  plan_code text not null references plans(code),
  ends_at timestamptz not null
);
create table sponsored_placements (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professional_profiles(user_id) on delete cascade,
  category_id int references categories(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);
create table platform_settings (
  id boolean primary key default true check (id),
  commission_rate numeric(5,4) not null default 0.10 check (commission_rate between 0 and 0.5),
  commission_fixed int not null default 0 check (commission_fixed between 0 and 100000),
  payment_provider payment_provider not null default 'sandbox',
  updated_at timestamptz not null default now()
);
insert into platform_settings default values;

create table admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid not null references users(id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table rate_limit_events (
  user_id uuid not null references users(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_idx on rate_limit_events (user_id, action, created_at);
