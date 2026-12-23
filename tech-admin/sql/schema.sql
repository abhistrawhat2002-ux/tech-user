-- Fresh schema for the shared event platform.
-- Apply reset.sql first only when you intend to delete existing public data.
-- IF NOT EXISTS keeps existing objects from causing duplicate-object errors; it does not migrate existing table definitions.

BEGIN;

CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Administrator',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
); 

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS departments_name_ci_key ON public.departments (lower(name));

CREATE TABLE IF NOT EXISTS public.coordinators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 160),
  email TEXT NOT NULL CHECK (email = lower(btrim(email))),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS coordinators_email_ci_key ON public.coordinators (lower(email));
-- Existing department assignments are removed; assign each coordinator to events in the admin app.
DROP INDEX IF EXISTS public.coordinators_department_id_idx;
ALTER TABLE public.coordinators DROP COLUMN IF EXISTS department_id;

CREATE TABLE IF NOT EXISTS public.event_participant_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 160),
  college_name TEXT,
  year_of_study TEXT NOT NULL
    CHECK (year_of_study IN ('1st year', '2nd year', '3rd year', '4th year', 'PG / Other')),
  phone TEXT NOT NULL CHECK (phone ~ '^[+0-9 ()-]{8,20}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.create_event_participant_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_full_name TEXT := btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''));
  v_year TEXT := btrim(COALESCE(NEW.raw_user_meta_data ->> 'year_of_study', ''));
  v_phone TEXT := btrim(COALESCE(NEW.raw_user_meta_data ->> 'phone', ''));
BEGIN
  IF length(v_full_name) NOT BETWEEN 1 AND 160
     OR v_year NOT IN ('1st year', '2nd year', '3rd year', '4th year', 'PG / Other')
     OR v_phone !~ '^[+0-9 ()-]{8,20}$' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.event_participant_profiles (user_id, full_name, year_of_study, phone)
  VALUES (NEW.id, v_full_name, v_year, v_phone)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS create_event_participant_profile ON auth.users;
CREATE TRIGGER create_event_participant_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_event_participant_profile();

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  category TEXT NOT NULL DEFAULT 'General' CHECK (length(btrim(category)) BETWEEN 1 AND 80),
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 5000),
  fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  event_date DATE NOT NULL,
  venue TEXT NOT NULL CHECK (length(btrim(venue)) BETWEEN 1 AND 200),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  registration_deadline TIMESTAMPTZ NOT NULL,
  poster_url TEXT,
  team_format TEXT NOT NULL DEFAULT 'individual'
    CHECK (team_format IN ('individual', 'up-to-two', 'exactly-two', 'two-or-three', 'demo-team')),
  display_details JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(display_details) = 'object'),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'closed', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS events_status_date_idx ON public.events (status, event_date);
CREATE INDEX IF NOT EXISTS events_department_date_idx ON public.events (department_id, event_date);

CREATE TABLE IF NOT EXISTS public.coordinator_events (
  coordinator_id UUID NOT NULL REFERENCES public.coordinators(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (coordinator_id, event_id)
);
CREATE INDEX IF NOT EXISTS coordinator_events_event_id_idx ON public.coordinator_events (event_id);

-- A coordinator may own only one event assignment. Keep the oldest assignment
-- when upgrading from the previous multi-event model; admins can change it later.
WITH ranked_assignments AS (
  SELECT ctid,
         row_number() OVER (
           PARTITION BY coordinator_id
           ORDER BY created_at, event_id
         ) AS assignment_number
    FROM public.coordinator_events
)
DELETE FROM public.coordinator_events assignment
 USING ranked_assignments ranked
 WHERE assignment.ctid = ranked.ctid
   AND ranked.assignment_number > 1;
CREATE UNIQUE INDEX IF NOT EXISTS coordinator_events_coordinator_id_key
  ON public.coordinator_events (coordinator_id);

DROP FUNCTION IF EXISTS public.set_coordinator_event_assignments(UUID, UUID[]);
CREATE OR REPLACE FUNCTION public.set_coordinator_event_assignments(
  p_coordinator_id UUID,
  p_event_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_coordinator_id UUID;
BEGIN
  IF p_event_id IS NULL THEN
    RAISE EXCEPTION 'select one event' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.events WHERE id = p_event_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'selected event does not exist' USING ERRCODE = '22023';
  END IF;

  SELECT coordinator.id INTO v_coordinator_id
    FROM public.coordinators coordinator
   WHERE coordinator.id = p_coordinator_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'coordinator does not exist' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.coordinator_events
   WHERE coordinator_id = p_coordinator_id;

  INSERT INTO public.coordinator_events (coordinator_id, event_id)
  VALUES (p_coordinator_id, p_event_id);
END;
$$;

CREATE SEQUENCE IF NOT EXISTS public.event_registration_reference_seq
  AS INTEGER MINVALUE 1 MAXVALUE 99999 START WITH 1 NO CYCLE;

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE
    DEFAULT lpad(nextval('public.event_registration_reference_seq')::TEXT, 5, '0')
    CHECK (reference_code ~ '^[0-9]{5}$'),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  participant_name TEXT NOT NULL CHECK (length(btrim(participant_name)) BETWEEN 1 AND 160),
  participant_email TEXT NOT NULL CHECK (length(btrim(participant_email)) BETWEEN 3 AND 320),
  participant_phone TEXT NOT NULL CHECK (length(btrim(participant_phone)) BETWEEN 5 AND 32),
  college_name TEXT,
  team_name TEXT,
  leader_roll_number TEXT,
  leader_department TEXT,
  leader_section TEXT,
  leader_year TEXT,
  organizer_notes TEXT,
  team_members JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(team_members) = 'array'),
  fee_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  status TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'cancelled')),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, event_id)
);
ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS leader_section TEXT;
-- Non-unique indexes support status lookups; the registration trigger prevents
-- a second active entry for the same authenticated account and event.
DROP INDEX IF EXISTS public.event_registrations_event_user_key;
DROP INDEX IF EXISTS public.event_registrations_event_email_key;
CREATE INDEX IF NOT EXISTS event_registrations_event_user_idx
  ON public.event_registrations (event_id, auth_user_id) WHERE auth_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS event_registrations_event_email_idx
  ON public.event_registrations (event_id, lower(btrim(participant_email)));
CREATE INDEX IF NOT EXISTS event_registrations_event_registered_at_idx
  ON public.event_registrations (event_id, registered_at DESC);

CREATE TABLE IF NOT EXISTS public.event_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID NOT NULL UNIQUE
    REFERENCES public.event_registrations(id) ON DELETE RESTRICT,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'success', 'failed', 'expired', 'not_required')),
  transaction_id TEXT,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  payment_provider TEXT NOT NULL DEFAULT 'manual'
    CHECK (payment_provider IN ('manual', 'cashfree')),
  cashfree_order_id TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (status = 'not_required' AND amount = 0)
    OR (status <> 'not_required' AND amount > 0)
  ),
  CHECK (
    (status = 'success' AND verified_at IS NOT NULL)
    OR (status <> 'success' AND verified_at IS NULL AND verified_by IS NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS event_payments_transaction_id_key ON public.event_payments (transaction_id)
  WHERE transaction_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS event_payments_cashfree_order_id_key ON public.event_payments (cashfree_order_id)
  WHERE cashfree_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS event_payments_status_created_at_idx
  ON public.event_payments (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.event_payment_orders (
  order_id TEXT PRIMARY KEY,
  payment_id UUID NOT NULL REFERENCES public.event_payments(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS event_payment_orders_payment_id_idx ON public.event_payment_orders (payment_id);

CREATE TABLE IF NOT EXISTS public.event_winners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  registration_id UUID NOT NULL,
  position INTEGER NOT NULL CHECK (position > 0),
  award_title TEXT,
  total_score NUMERIC(10,2) CHECK (total_score IS NULL OR total_score >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, registration_id),
  FOREIGN KEY (registration_id, event_id)
    REFERENCES public.event_registrations(id, event_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS event_winners_event_status_idx ON public.event_winners (event_id, status);

CREATE TABLE IF NOT EXISTS public.event_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_id UUID NOT NULL,
  judge_name TEXT NOT NULL CHECK (length(btrim(judge_name)) BETWEEN 1 AND 120),
  score NUMERIC(8,2) NOT NULL CHECK (score >= 0 AND score <= 1000),
  notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, registration_id, judge_name),
  FOREIGN KEY (registration_id, event_id)
    REFERENCES public.event_registrations(id, event_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS event_scores_event_registration_idx
  ON public.event_scores (event_id, registration_id);

CREATE TABLE IF NOT EXISTS public.event_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  registration_id UUID NOT NULL,
  certificate_type TEXT NOT NULL CHECK (certificate_type IN ('participation', 'winner')),
  winner_position INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, registration_id, certificate_type),
  FOREIGN KEY (registration_id, event_id)
    REFERENCES public.event_registrations(id, event_id) ON DELETE RESTRICT,
  CHECK (
    (certificate_type = 'participation' AND winner_position IS NULL)
    OR (certificate_type = 'winner' AND winner_position IS NOT NULL AND winner_position > 0)
  ),
  CHECK (
    (status = 'published' AND published_at IS NOT NULL)
    OR (status = 'draft' AND published_at IS NULL)
  )
);
CREATE INDEX IF NOT EXISTS event_certificates_event_type_status_idx
  ON public.event_certificates (event_id, certificate_type, status);

CREATE OR REPLACE FUNCTION public.validate_event_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_registered_count INTEGER;
  v_member_count INTEGER;
  v_claims_seat BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_event
    FROM public.events
   WHERE id = NEW.event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;

  IF NEW.auth_user_id IS NOT NULL THEN
    IF length(btrim(NEW.participant_phone)) NOT BETWEEN 8 AND 20
       OR btrim(NEW.participant_phone) !~ '^[+0-9 ()-]{8,20}$'
       OR length(btrim(COALESCE(NEW.leader_roll_number, ''))) NOT BETWEEN 1 AND 80
       OR length(btrim(COALESCE(NEW.leader_department, ''))) NOT BETWEEN 1 AND 120
       OR (TG_OP = 'INSERT' AND length(btrim(COALESCE(NEW.leader_section, ''))) NOT BETWEEN 1 AND 40)
       OR (NEW.leader_section IS NOT NULL AND length(btrim(NEW.leader_section)) NOT BETWEEN 1 AND 40)
       OR COALESCE(NEW.leader_year, '') NOT IN ('1st year', '2nd year', '3rd year', '4th year', 'PG / Other')
       OR length(COALESCE(NEW.team_name, '')) > 120
       OR length(COALESCE(NEW.organizer_notes, '')) > 1000 THEN
      RAISE EXCEPTION 'participant registration details are invalid' USING ERRCODE = '22023';
    END IF;

    IF NEW.team_members IS NULL OR jsonb_typeof(NEW.team_members) <> 'array' THEN
      RAISE EXCEPTION 'team members must be an array' USING ERRCODE = '22023';
    END IF;
    v_member_count := jsonb_array_length(NEW.team_members);
    IF (v_event.team_format = 'individual' AND v_member_count <> 0)
       OR (v_event.team_format IN ('up-to-two', 'exactly-two') AND v_member_count > 1)
       OR (v_event.team_format IN ('two-or-three', 'demo-team') AND v_member_count > 2) THEN
      RAISE EXCEPTION 'team members do not match the event format' USING ERRCODE = '22023';
    END IF;
    IF v_event.team_format <> 'individual' AND length(btrim(COALESCE(NEW.team_name, ''))) = 0 THEN
      RAISE EXCEPTION 'team name is required for this event' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1
        FROM jsonb_array_elements(NEW.team_members) AS members(member)
       WHERE jsonb_typeof(member) <> 'object'
          OR length(btrim(COALESCE(member ->> 'name', ''))) NOT BETWEEN 1 AND 160
          OR length(btrim(COALESCE(member ->> 'rollNumber', ''))) NOT BETWEEN 1 AND 80
          OR (length(btrim(COALESCE(member ->> 'phone', ''))) > 0
              AND btrim(member ->> 'phone') !~ '^[+0-9 ()-]{8,20}$')
    ) THEN
      RAISE EXCEPTION 'team member details are invalid' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.fee_amount := v_event.fee;
    IF NEW.auth_user_id IS NOT NULL THEN NEW.registered_at := NOW(); END IF;
    v_claims_seat := NEW.status = 'registered';
  ELSE
    IF NEW.event_id IS DISTINCT FROM OLD.event_id THEN
      RAISE EXCEPTION 'registration event cannot be changed' USING ERRCODE = '22023';
    END IF;
    NEW.fee_amount := OLD.fee_amount;
    v_claims_seat := NEW.status = 'registered' AND OLD.status <> 'registered';
  END IF;

  -- The event-row lock above serializes submissions before this duplicate check.
  IF v_claims_seat
     AND NEW.auth_user_id IS NOT NULL
     AND EXISTS (
       SELECT 1
         FROM public.event_registrations AS existing_registration
        WHERE existing_registration.event_id = NEW.event_id
          AND existing_registration.auth_user_id = NEW.auth_user_id
          AND existing_registration.status = 'registered'
          AND existing_registration.id <> NEW.id
     ) THEN
    RAISE EXCEPTION 'You already have an active registration for this event. Continue or retry its payment from your Payments page.'
      USING ERRCODE = '22023';
  END IF;

  IF v_claims_seat THEN
    IF v_event.status <> 'published' OR v_event.registration_deadline < NOW() THEN
      RAISE EXCEPTION 'event is not open for registration' USING ERRCODE = '22023';
    END IF;
    SELECT count(*) INTO v_registered_count
      FROM public.event_registrations
     WHERE event_id = NEW.event_id
       AND status = 'registered'
       AND (TG_OP = 'INSERT' OR id <> NEW.id);
    IF v_registered_count >= v_event.capacity THEN
      RAISE EXCEPTION 'event has reached its registration capacity' USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.initialize_event_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.event_payments (registration_id, amount)
  VALUES (NEW.id, NEW.fee_amount);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_event_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_registration_amount NUMERIC(10,2);
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT fee_amount INTO v_registration_amount
      FROM public.event_registrations WHERE id = NEW.registration_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'registration does not exist' USING ERRCODE = '22023';
    END IF;
    NEW.amount := v_registration_amount;
    NEW.status := CASE WHEN v_registration_amount = 0 THEN 'not_required' ELSE 'pending' END;
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
  ELSE
    IF NEW.registration_id IS DISTINCT FROM OLD.registration_id
       OR NEW.amount IS DISTINCT FROM OLD.amount THEN
      RAISE EXCEPTION 'payment registration and amount cannot be changed' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF NEW.status = 'success' THEN
    NEW.verified_by := COALESCE(NEW.verified_by, auth.uid());
    IF NEW.verified_by IS NULL
       AND NOT (NEW.payment_provider = 'cashfree' AND NEW.transaction_id IS NOT NULL) THEN
      RAISE EXCEPTION 'admin identity is required to verify a payment' USING ERRCODE = '22023';
    END IF;
    NEW.verified_at := COALESCE(NEW.verified_at, NOW());
  ELSE
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
    IF TG_OP = 'UPDATE' AND EXISTS (
      SELECT 1 FROM public.event_winners WHERE registration_id = OLD.registration_id
    ) THEN
      RAISE EXCEPTION 'remove the registration from winners before changing its payment status'
        USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_event_winner()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment_status TEXT;
  v_event_status TEXT;
BEGIN
  SELECT status INTO v_payment_status FROM public.event_payments
   WHERE registration_id = NEW.registration_id;
  IF v_payment_status IS NULL OR v_payment_status NOT IN ('success', 'not_required') THEN
    RAISE EXCEPTION 'winner must have a successful or zero-fee registration payment'
      USING ERRCODE = '22023';
  END IF;
  IF NEW.status = 'published' THEN
    SELECT status INTO v_event_status FROM public.events WHERE id = NEW.event_id;
    IF v_event_status <> 'completed' THEN
      RAISE EXCEPTION 'winners can only be published for completed events' USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_event_winners(
  p_event_id UUID,
  p_top_count INTEGER
)
RETURNS TABLE (id UUID, registration_id UUID, "position" INTEGER, total_score NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
  v_inserted_count INTEGER;
BEGIN
  IF p_top_count IS NULL OR p_top_count NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'choose between 1 and 100 winner positions' USING ERRCODE = '22023';
  END IF;

  SELECT status INTO v_event_status FROM public.events WHERE events.id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status NOT IN ('closed', 'completed') THEN
    RAISE EXCEPTION 'calculate winners after registration is closed' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.event_winners
     WHERE event_id = p_event_id AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'published winners already exist; unpublish them before recalculating'
      USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.event_winners
   WHERE event_id = p_event_id AND status = 'draft';

  WITH totals AS (
    SELECT score.event_id,
           score.registration_id,
           SUM(score.score)::NUMERIC(10,2) AS total_score
      FROM public.event_scores score
      JOIN public.event_registrations registration
        ON registration.id = score.registration_id
       AND registration.event_id = score.event_id
      JOIN public.event_payments payment
        ON payment.registration_id = registration.id
     WHERE score.event_id = p_event_id
       AND registration.status = 'registered'
       AND payment.status IN ('success', 'not_required')
     GROUP BY score.event_id, score.registration_id
  ),
  ranked AS (
    SELECT totals.event_id,
           totals.registration_id,
           totals.total_score,
           DENSE_RANK() OVER (ORDER BY totals.total_score DESC)::INTEGER AS rank_position
      FROM totals
  )
  INSERT INTO public.event_winners (event_id, registration_id, position, total_score, status)
  SELECT ranked.event_id, ranked.registration_id, ranked.rank_position, ranked.total_score, 'draft'
    FROM ranked
   WHERE ranked.rank_position <= p_top_count;

  GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
  IF v_inserted_count = 0 THEN
    RAISE EXCEPTION 'no scored eligible registrations were found' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT winner.id, winner.registration_id, winner.position, winner.total_score
    FROM public.event_winners winner
   WHERE winner.event_id = p_event_id AND winner.status = 'draft'
   ORDER BY winner.position, winner.total_score DESC, winner.registration_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_coordinator_event_score(
  p_event_id UUID,
  p_registration_id UUID,
  p_coordinator_id UUID,
  p_user_id UUID,
  p_score NUMERIC,
  p_notes TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
  v_judge_name TEXT;
BEGIN
  PERFORM 1
    FROM public.coordinator_events assignment
   WHERE assignment.coordinator_id = p_coordinator_id
     AND assignment.event_id = p_event_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event is not assigned to this coordinator' USING ERRCODE = '42501';
  END IF;

  SELECT status INTO v_event_status
    FROM public.events
   WHERE id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status NOT IN ('closed', 'completed') THEN
    RAISE EXCEPTION 'marks can be entered after registration is closed' USING ERRCODE = '22023';
  END IF;
  IF p_score IS NULL OR p_score < 0 OR p_score > 1000
     OR length(COALESCE(p_notes, '')) > 1000 THEN
    RAISE EXCEPTION 'marks or notes are invalid' USING ERRCODE = '22023';
  END IF;

  PERFORM 1
    FROM public.coordinators
   WHERE id = p_coordinator_id
     AND user_id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'coordinator account does not match' USING ERRCODE = '42501';
  END IF;
  v_judge_name := 'Coordinator [' || p_coordinator_id::TEXT || ']';
  IF EXISTS (
    SELECT 1 FROM public.event_winners
     WHERE event_id = p_event_id AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'published winners are locked' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1
      FROM public.event_registrations registration
      JOIN public.event_payments payment
        ON payment.registration_id = registration.id
     WHERE registration.id = p_registration_id
       AND registration.event_id = p_event_id
       AND registration.status = 'registered'
       AND payment.status IN ('success', 'not_required')
  ) THEN
    RAISE EXCEPTION 'marks can only be saved for active, paid registrations' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.event_scores (
    event_id, registration_id, judge_name, score, notes, updated_by
  )
  VALUES (
    p_event_id, p_registration_id, v_judge_name, p_score, COALESCE(p_notes, ''), p_user_id
  )
  ON CONFLICT (event_id, registration_id, judge_name)
  DO UPDATE SET
    score = EXCLUDED.score,
    notes = EXCLUDED.notes,
    updated_by = EXCLUDED.updated_by,
    updated_at = NOW();

  DELETE FROM public.event_winners
   WHERE event_id = p_event_id AND status = 'draft';
END;
$$;

CREATE OR REPLACE FUNCTION public.coordinator_manage_assigned_event(
  p_event_id UUID,
  p_coordinator_id UUID,
  p_action TEXT,
  p_capacity INTEGER,
  p_registration_deadline TIMESTAMPTZ
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status TEXT;
  v_capacity INTEGER;
  v_event_date DATE;
  v_registration_deadline TIMESTAMPTZ;
BEGIN
  PERFORM 1
    FROM public.coordinator_events assignment
   WHERE assignment.coordinator_id = p_coordinator_id
     AND assignment.event_id = p_event_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event is not assigned to this coordinator' USING ERRCODE = '42501';
  END IF;

  SELECT event.status, event.capacity, event.event_date, event.registration_deadline
    INTO v_status, v_capacity, v_event_date, v_registration_deadline
    FROM public.events event
   WHERE event.id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;

  IF p_action = 'close' THEN
    IF v_status <> 'published' THEN
      RAISE EXCEPTION 'only an open event can be closed' USING ERRCODE = '22023';
    END IF;
    UPDATE public.events SET status = 'closed' WHERE id = p_event_id;
  ELSIF p_action = 'reopen' THEN
    IF v_status <> 'closed' THEN
      RAISE EXCEPTION 'only a closed event can be reopened' USING ERRCODE = '22023';
    END IF;
    IF v_registration_deadline <= NOW() THEN
      RAISE EXCEPTION 'set a future registration deadline before reopening' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.event_winners
       WHERE event_id = p_event_id AND status = 'published'
    ) THEN
      RAISE EXCEPTION 'published results prevent reopening this event' USING ERRCODE = '22023';
    END IF;
    DELETE FROM public.event_winners
     WHERE event_id = p_event_id AND status = 'draft';
    UPDATE public.events SET status = 'published' WHERE id = p_event_id;
  ELSIF p_action = 'update' THEN
    IF v_status NOT IN ('published', 'closed') THEN
      RAISE EXCEPTION 'only active or closed events can be updated by a coordinator' USING ERRCODE = '22023';
    END IF;
    IF p_capacity IS NULL AND p_registration_deadline IS NULL THEN
      RAISE EXCEPTION 'change capacity or registration deadline before saving' USING ERRCODE = '22023';
    END IF;
    IF p_capacity IS NOT NULL AND (p_capacity < v_capacity OR p_capacity > 1000000) THEN
      RAISE EXCEPTION 'capacity can only be increased, up to 1,000,000' USING ERRCODE = '22023';
    END IF;
    IF p_registration_deadline IS NOT NULL THEN
      IF p_registration_deadline <= NOW() THEN
        RAISE EXCEPTION 'registration deadline must be in the future' USING ERRCODE = '22023';
      END IF;
      IF (p_registration_deadline AT TIME ZONE 'Asia/Kolkata')::DATE > v_event_date THEN
        RAISE EXCEPTION 'registration deadline cannot be after the event date' USING ERRCODE = '22023';
      END IF;
    END IF;

    UPDATE public.events
       SET capacity = COALESCE(p_capacity, capacity),
           registration_deadline = COALESCE(p_registration_deadline, registration_deadline)
     WHERE id = p_event_id;
  ELSE
    RAISE EXCEPTION 'choose close, reopen, or update' USING ERRCODE = '22023';
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.save_event_winner_drafts(UUID, UUID, JSONB);
CREATE FUNCTION public.save_event_winner_drafts(
  p_event_id UUID,
  p_coordinator_id UUID,
  p_winners JSONB
)
RETURNS TABLE (id UUID, registration_id UUID, "position" INTEGER, award_title TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
BEGIN
  IF p_winners IS NULL OR jsonb_typeof(p_winners) <> 'array' THEN
    RAISE EXCEPTION 'submit a JSON array with no more than 100 winners' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_winners) > 100 THEN
    RAISE EXCEPTION 'submit a JSON array with no more than 100 winners' USING ERRCODE = '22023';
  END IF;

  PERFORM 1
    FROM public.coordinator_events assignment
   WHERE assignment.coordinator_id = p_coordinator_id
     AND assignment.event_id = p_event_id
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event is not assigned to this coordinator' USING ERRCODE = '22023';
  END IF;

  SELECT e.status INTO v_event_status
    FROM public.events e
   WHERE e.id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status <> 'completed' THEN
    RAISE EXCEPTION 'save winners after the event is completed' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.event_winners
     WHERE event_id = p_event_id AND status = 'published'
  ) THEN
    RAISE EXCEPTION 'published winners are locked' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM jsonb_to_recordset(p_winners) AS candidate(
        registration_id UUID,
        rank_position INTEGER,
        award_title TEXT
      )
     WHERE candidate.registration_id IS NULL
        OR candidate.rank_position IS NULL
        OR candidate.rank_position NOT BETWEEN 1 AND 100
        OR length(COALESCE(candidate.award_title, '')) > 120
  ) THEN
    RAISE EXCEPTION 'winner selections contain invalid values' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT candidate.registration_id
      FROM jsonb_to_recordset(p_winners) AS candidate(
        registration_id UUID,
        rank_position INTEGER,
        award_title TEXT
      )
     GROUP BY candidate.registration_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'a participant can only receive one winner place' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM jsonb_to_recordset(p_winners) AS candidate(
        registration_id UUID,
        rank_position INTEGER,
        award_title TEXT
      )
     WHERE NOT EXISTS (
       SELECT 1
         FROM public.event_registrations registration
         JOIN public.event_payments payment
           ON payment.registration_id = registration.id
        WHERE registration.id = candidate.registration_id
          AND registration.event_id = p_event_id
          AND registration.status = 'registered'
          AND payment.status IN ('success', 'not_required')
     )
  ) THEN
    RAISE EXCEPTION 'winners must be active participants with successful or no-fee payments'
      USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.event_winners
   WHERE event_id = p_event_id AND status = 'draft';

  RETURN QUERY
  INSERT INTO public.event_winners (
    event_id,
    registration_id,
    position,
    award_title,
    status
  )
  SELECT p_event_id,
         candidate.registration_id,
         candidate.rank_position,
         NULLIF(btrim(candidate.award_title), ''),
         'draft'
    FROM jsonb_to_recordset(p_winners) AS candidate(
      registration_id UUID,
      rank_position INTEGER,
      award_title TEXT
    )
   ORDER BY candidate.rank_position, candidate.registration_id
  RETURNING event_winners.id,
            event_winners.registration_id,
            event_winners.position,
            event_winners.award_title;
END;
$$;

DROP FUNCTION IF EXISTS public.publish_coordinator_event_winners(UUID, UUID);
CREATE FUNCTION public.publish_coordinator_event_winners(
  p_event_id UUID,
  p_coordinator_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
  v_published_count INTEGER;
BEGIN
  PERFORM 1
    FROM public.coordinator_events assignment
   WHERE assignment.coordinator_id = p_coordinator_id
     AND assignment.event_id = p_event_id
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event is not assigned to this coordinator' USING ERRCODE = '22023';
  END IF;

  SELECT e.status INTO v_event_status
    FROM public.events e
   WHERE e.id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status <> 'completed' THEN
    RAISE EXCEPTION 'publish winners after the event is completed' USING ERRCODE = '22023';
  END IF;

  UPDATE public.event_winners
     SET status = 'published'
   WHERE event_id = p_event_id AND status = 'draft';
  GET DIAGNOSTICS v_published_count = ROW_COUNT;
  IF v_published_count = 0 THEN
    RAISE EXCEPTION 'save at least one draft winner before publishing' USING ERRCODE = '22023';
  END IF;

  RETURN v_published_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_event_certificates(
  p_event_id UUID,
  p_certificate_type TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
  v_generated_count INTEGER;
BEGIN
  IF p_certificate_type NOT IN ('participation', 'winner') THEN
    RAISE EXCEPTION 'choose participation or winner certificates' USING ERRCODE = '22023';
  END IF;

  SELECT event.status INTO v_event_status
    FROM public.events event
   WHERE event.id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status <> 'completed' THEN
    RAISE EXCEPTION 'generate certificates after the event is completed' USING ERRCODE = '22023';
  END IF;

  IF p_certificate_type = 'participation' THEN
    DELETE FROM public.event_certificates certificate
     WHERE certificate.event_id = p_event_id
       AND certificate.certificate_type = p_certificate_type
       AND certificate.status = 'draft'
       AND NOT EXISTS (
         SELECT 1
           FROM public.event_registrations registration
           JOIN public.event_payments payment
             ON payment.registration_id = registration.id
          WHERE registration.id = certificate.registration_id
            AND registration.event_id = p_event_id
            AND registration.status = 'registered'
            AND payment.status IN ('success', 'not_required')
       );

    INSERT INTO public.event_certificates AS existing_certificate (
      event_id, registration_id, certificate_type, winner_position
    )
    SELECT p_event_id, registration.id, p_certificate_type, NULL
      FROM public.event_registrations registration
      JOIN public.event_payments payment
        ON payment.registration_id = registration.id
     WHERE registration.event_id = p_event_id
       AND registration.status = 'registered'
       AND payment.status IN ('success', 'not_required')
    ON CONFLICT (event_id, registration_id, certificate_type)
    DO UPDATE SET
      winner_position = NULL,
      status = 'draft',
      published_at = NULL,
      updated_at = NOW()
    WHERE existing_certificate.status = 'draft';
  ELSE
    DELETE FROM public.event_certificates certificate
     WHERE certificate.event_id = p_event_id
       AND certificate.certificate_type = p_certificate_type
       AND certificate.status = 'draft'
       AND NOT EXISTS (
         SELECT 1
           FROM public.event_winners winner
          WHERE winner.event_id = p_event_id
            AND winner.registration_id = certificate.registration_id
       );

    INSERT INTO public.event_certificates AS existing_certificate (
      event_id, registration_id, certificate_type, winner_position
    )
    SELECT winner.event_id, winner.registration_id, p_certificate_type, winner.position
      FROM public.event_winners winner
     WHERE winner.event_id = p_event_id
    ON CONFLICT (event_id, registration_id, certificate_type)
    DO UPDATE SET
      winner_position = EXCLUDED.winner_position,
      status = 'draft',
      published_at = NULL,
      updated_at = NOW()
    WHERE existing_certificate.status = 'draft';
  END IF;

  GET DIAGNOSTICS v_generated_count = ROW_COUNT;
  RETURN v_generated_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.publish_event_certificates(
  p_event_id UUID,
  p_certificate_type TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event_status TEXT;
  v_published_count INTEGER;
BEGIN
  IF p_certificate_type NOT IN ('participation', 'winner') THEN
    RAISE EXCEPTION 'choose participation or winner certificates' USING ERRCODE = '22023';
  END IF;

  SELECT event.status INTO v_event_status
    FROM public.events event
   WHERE event.id = p_event_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'event does not exist' USING ERRCODE = '22023';
  END IF;
  IF v_event_status <> 'completed' THEN
    RAISE EXCEPTION 'publish certificates after the event is completed' USING ERRCODE = '22023';
  END IF;
  IF p_certificate_type = 'participation' AND EXISTS (
    SELECT 1
      FROM public.event_certificates certificate
     WHERE certificate.event_id = p_event_id
       AND certificate.certificate_type = p_certificate_type
       AND certificate.status = 'draft'
       AND NOT EXISTS (
         SELECT 1
           FROM public.event_registrations registration
           JOIN public.event_payments payment
             ON payment.registration_id = registration.id
          WHERE registration.id = certificate.registration_id
            AND registration.event_id = p_event_id
            AND registration.status = 'registered'
            AND payment.status IN ('success', 'not_required')
       )
  ) THEN
    RAISE EXCEPTION 're-prepare certificates after registration or payment changes' USING ERRCODE = '22023';
  END IF;
  IF p_certificate_type = 'winner' AND EXISTS (
    SELECT 1
      FROM public.event_certificates certificate
      LEFT JOIN public.event_winners winner
        ON winner.event_id = certificate.event_id
       AND winner.registration_id = certificate.registration_id
     WHERE certificate.event_id = p_event_id
       AND certificate.certificate_type = p_certificate_type
       AND certificate.status = 'draft'
       AND (
         winner.registration_id IS NULL
         OR winner.status <> 'published'
         OR winner.position <> certificate.winner_position
       )
  ) THEN
    RAISE EXCEPTION 're-prepare winner certificates after publishing the current event results' USING ERRCODE = '22023';
  END IF;

  UPDATE public.event_certificates
     SET status = 'published',
         published_at = NOW(),
         updated_at = NOW()
   WHERE event_id = p_event_id
     AND certificate_type = p_certificate_type
     AND status = 'draft';
  GET DIAGNOSTICS v_published_count = ROW_COUNT;
  RETURN v_published_count;
END;
$$;

DROP TRIGGER IF EXISTS event_registrations_validate ON public.event_registrations;
CREATE TRIGGER event_registrations_validate
  BEFORE INSERT OR UPDATE ON public.event_registrations
  FOR EACH ROW EXECUTE FUNCTION public.validate_event_registration();
DROP TRIGGER IF EXISTS event_registrations_initialize_payment ON public.event_registrations;
CREATE TRIGGER event_registrations_initialize_payment
  AFTER INSERT ON public.event_registrations
  FOR EACH ROW EXECUTE FUNCTION public.initialize_event_payment();
DROP TRIGGER IF EXISTS event_payments_validate ON public.event_payments;
CREATE TRIGGER event_payments_validate
  BEFORE INSERT OR UPDATE ON public.event_payments
  FOR EACH ROW EXECUTE FUNCTION public.validate_event_payment();
DROP TRIGGER IF EXISTS event_winners_validate ON public.event_winners;
CREATE TRIGGER event_winners_validate
  BEFORE INSERT OR UPDATE ON public.event_winners
  FOR EACH ROW EXECUTE FUNCTION public.validate_event_winner();

DROP TRIGGER IF EXISTS departments_set_updated_at ON public.departments;
CREATE TRIGGER departments_set_updated_at BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS events_set_updated_at ON public.events;
CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS event_registrations_set_updated_at ON public.event_registrations;
CREATE TRIGGER event_registrations_set_updated_at BEFORE UPDATE ON public.event_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS event_payments_set_updated_at ON public.event_payments;
CREATE TRIGGER event_payments_set_updated_at BEFORE UPDATE ON public.event_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS event_winners_set_updated_at ON public.event_winners;
CREATE TRIGGER event_winners_set_updated_at BEFORE UPDATE ON public.event_winners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS event_scores_set_updated_at ON public.event_scores;
CREATE TRIGGER event_scores_set_updated_at BEFORE UPDATE ON public.event_scores
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_public_event_catalog()
RETURNS TABLE (
  id UUID,
  title TEXT,
  category TEXT,
  department_name TEXT,
  description TEXT,
  fee NUMERIC,
  event_date DATE,
  venue TEXT,
  capacity INTEGER,
  registration_deadline TIMESTAMPTZ,
  poster_url TEXT,
  team_format TEXT,
  display_details JSONB,
  status TEXT,
  registration_count BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT e.id, e.title, e.category, d.name, e.description, e.fee, e.event_date,
         e.venue, e.capacity, e.registration_deadline, e.poster_url, e.team_format,
         e.display_details, e.status, count(r.id)::BIGINT
    FROM public.events e
    JOIN public.departments d ON d.id = e.department_id
    LEFT JOIN public.event_registrations r
      ON r.event_id = e.id AND r.status = 'registered'
   WHERE e.status <> 'draft'
   GROUP BY e.id, d.name
   ORDER BY e.event_date;
$$;

CREATE OR REPLACE FUNCTION public.get_public_event_winners(p_event_id UUID)
RETURNS TABLE (
   id UUID,
   participant_name TEXT,
   team_name TEXT,
   "position" INTEGER,
   award_title TEXT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
   SELECT winner.id,
          registration.participant_name,
          registration.team_name,
          winner.position,
          winner.award_title
     FROM public.event_winners winner
     JOIN public.event_registrations registration
       ON registration.id = winner.registration_id
      AND registration.event_id = winner.event_id
     JOIN public.events event
       ON event.id = winner.event_id
    WHERE winner.event_id = p_event_id
      AND winner.status = 'published'
      AND event.status = 'completed'
    ORDER BY winner.position, registration.participant_name;
$$;

CREATE OR REPLACE FUNCTION public.submit_event_payment_reference(
  p_registration_id UUID,
  p_transaction_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_reference TEXT := btrim(COALESCE(p_transaction_id, ''));
  v_updated_count INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000';
  END IF;
  IF length(v_reference) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'enter a transaction reference up to 120 characters' USING ERRCODE = '22023';
  END IF;
  UPDATE public.event_payments p
     SET transaction_id = v_reference, updated_at = NOW()
    FROM public.event_registrations r
   WHERE p.registration_id = p_registration_id
     AND r.id = p.registration_id
     AND r.auth_user_id = v_user_id
     AND r.status = 'registered'
     AND p.status = 'pending'
     AND p.payment_provider = 'manual';
  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  IF v_updated_count = 0 THEN
    RAISE EXCEPTION 'no pending manual payment was found for this account' USING ERRCODE = '22023';
  END IF;
END;
$$;

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coordinators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coordinator_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_participant_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admins_read_own_row ON public.admins;
CREATE POLICY admins_read_own_row ON public.admins
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS admins_manage_departments ON public.departments;
CREATE POLICY admins_manage_departments ON public.departments
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS admins_manage_coordinators ON public.coordinators;
CREATE POLICY admins_manage_coordinators ON public.coordinators
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS coordinators_read_own_profile ON public.coordinators;
CREATE POLICY coordinators_read_own_profile ON public.coordinators
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS admins_manage_coordinator_events ON public.coordinator_events;
CREATE POLICY admins_manage_coordinator_events ON public.coordinator_events
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS coordinators_read_own_event_assignments ON public.coordinator_events;
CREATE POLICY coordinators_read_own_event_assignments ON public.coordinator_events
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1
        FROM public.coordinators coordinator
       WHERE coordinator.id = coordinator_events.coordinator_id
         AND coordinator.user_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS admins_manage_events ON public.events;
CREATE POLICY admins_manage_events ON public.events
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS public_read_non_draft_events ON public.events;
CREATE POLICY public_read_non_draft_events ON public.events
  FOR SELECT TO anon, authenticated USING (status <> 'draft');
DROP POLICY IF EXISTS participants_manage_own_profile ON public.event_participant_profiles;
CREATE POLICY participants_manage_own_profile ON public.event_participant_profiles
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS admins_manage_registrations ON public.event_registrations;
CREATE POLICY admins_manage_registrations ON public.event_registrations
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS participants_register_for_events ON public.event_registrations;
CREATE POLICY participants_register_for_events ON public.event_registrations
  FOR INSERT TO authenticated WITH CHECK (
    auth_user_id = auth.uid()
    AND lower(btrim(participant_email)) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    AND status = 'registered'
  );
DROP POLICY IF EXISTS participants_read_own_registrations ON public.event_registrations;
CREATE POLICY participants_read_own_registrations ON public.event_registrations
  FOR SELECT TO authenticated USING (auth_user_id = auth.uid());
DROP POLICY IF EXISTS admins_manage_payments ON public.event_payments;
CREATE POLICY admins_manage_payments ON public.event_payments
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS admins_manage_payment_orders ON public.event_payment_orders;
CREATE POLICY admins_manage_payment_orders ON public.event_payment_orders
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS participants_read_own_payments ON public.event_payments;
CREATE POLICY participants_read_own_payments ON public.event_payments
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.event_registrations r
       WHERE r.id = event_payments.registration_id AND r.auth_user_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS admins_manage_participant_profiles ON public.event_participant_profiles;
CREATE POLICY admins_manage_participant_profiles ON public.event_participant_profiles
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS admins_manage_winners ON public.event_winners;
CREATE POLICY admins_manage_winners ON public.event_winners
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS admins_manage_scores ON public.event_scores;
CREATE POLICY admins_manage_scores ON public.event_scores
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS admins_read_event_certificates ON public.event_certificates;
CREATE POLICY admins_read_event_certificates ON public.event_certificates
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS participants_read_own_published_certificates ON public.event_certificates;
CREATE POLICY participants_read_own_published_certificates ON public.event_certificates
  FOR SELECT TO authenticated USING (
    status = 'published'
    AND EXISTS (
      SELECT 1
        FROM public.event_registrations registration
       WHERE registration.id = event_certificates.registration_id
         AND registration.event_id = event_certificates.event_id
         AND registration.auth_user_id = auth.uid()
    )
  );

GRANT SELECT ON public.events TO anon, authenticated;
GRANT SELECT ON public.event_certificates TO authenticated;
GRANT SELECT ON public.admins TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.departments,
  public.coordinators,
  public.coordinator_events,
  public.event_participant_profiles,
  public.events,
  public.event_registrations,
  public.event_payments,
  public.event_payment_orders,
  public.event_winners,
  public.event_scores
TO authenticated;
GRANT USAGE ON SEQUENCE public.event_registration_reference_seq TO authenticated, service_role;
GRANT ALL PRIVILEGES ON
  public.admins,
  public.departments,
  public.coordinators,
  public.coordinator_events,
  public.event_participant_profiles,
  public.events,
  public.event_registrations,
  public.event_payments,
  public.event_payment_orders,
  public.event_winners,
  public.event_scores,
  public.event_certificates
TO service_role;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.create_event_participant_profile() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_event_registration() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.initialize_event_payment() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_event_payment() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_event_winner() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.calculate_event_winners(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_event_winners(UUID, INTEGER) TO service_role;
REVOKE ALL ON FUNCTION public.save_coordinator_event_score(UUID, UUID, UUID, UUID, NUMERIC, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_coordinator_event_score(UUID, UUID, UUID, UUID, NUMERIC, TEXT) TO service_role;
REVOKE ALL ON FUNCTION public.coordinator_manage_assigned_event(UUID, UUID, TEXT, INTEGER, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.coordinator_manage_assigned_event(UUID, UUID, TEXT, INTEGER, TIMESTAMPTZ) TO service_role;
REVOKE ALL ON FUNCTION public.set_coordinator_event_assignments(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_coordinator_event_assignments(UUID, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.save_event_winner_drafts(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_event_winner_drafts(UUID, UUID, JSONB) TO service_role;
REVOKE ALL ON FUNCTION public.publish_coordinator_event_winners(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_coordinator_event_winners(UUID, UUID) TO service_role;
REVOKE ALL ON FUNCTION public.generate_event_certificates(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_event_certificates(UUID, TEXT) TO service_role;
REVOKE ALL ON FUNCTION public.publish_event_certificates(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_event_certificates(UUID, TEXT) TO service_role;
REVOKE ALL ON FUNCTION public.get_public_event_catalog() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_event_catalog() TO anon, authenticated;
REVOKE ALL ON FUNCTION public.get_public_event_winners(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_event_winners(UUID) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_event_payment_reference(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_event_payment_reference(UUID, TEXT) TO authenticated;

INSERT INTO public.departments (name)
VALUES ('CSE')
ON CONFLICT DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
