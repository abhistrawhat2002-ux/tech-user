-- DEMO DATA ONLY: run schema.sql first in a non-production project.
-- Keep the first ten event IDs and descriptions in sync with
-- tech-main/app/events/starter-catalog.ts. Seeds 30 events and fake admin
-- preview registrations, payments, scores, and winners. All events are open
-- for registration and every fee is at least INR 100.

BEGIN;

INSERT INTO public.departments (name)
VALUES ('CSE')
ON CONFLICT DO NOTHING;

WITH cse_department AS (
  SELECT id
    FROM public.departments
   WHERE lower(name) = 'cse'
),
starter_events (
  id,
  title,
  category,
  description,
  fee,
  poster_url,
  venue,
  capacity,
  team_format
) AS (
  VALUES
    (
      '71000000-0000-4000-8000-000000000001'::UUID,
      'Tech Fest',
      'College Fest',
      'A campus celebration of technology, creativity, and student innovation.',
      500,
      '/nnrg-campus-banner.png',
      'NNRG Campus',
      500,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000002'::UUID,
      'Code Mania',
      'Programming',
      'Solve programming challenges and demonstrate clear, efficient problem-solving.',
      200,
      '/event-heroes/future-lab.jpeg',
      'NNRG Campus',
      100,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000003'::UUID,
      'Quiz',
      'Technical Quiz',
      'Compete in a team quiz covering technology, computing, and general knowledge.',
      150,
      '/event-heroes/quiz.jpeg',
      'NNRG Campus',
      100,
      'exactly-two'
    ),
    (
      '71000000-0000-4000-8000-000000000004'::UUID,
      'Python Champs',
      'Programming',
      'Build Python solutions to practical programming problems.',
      200,
      '/event-heroes/future-lab.jpeg',
      'NNRG Campus',
      100,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000005'::UUID,
      'C King',
      'Programming',
      'Test your C programming fundamentals through timed coding challenges.',
      150,
      '/event-heroes/future-lab.jpeg',
      'NNRG Campus',
      100,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000006'::UUID,
      'Web Wizard',
      'Web Development',
      'Design and build a web experience that solves a clearly defined problem.',
      250,
      '/event-heroes/app-expo.jpeg',
      'NNRG Campus',
      100,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000007'::UUID,
      'App Expo',
      'Innovation',
      'Present an application prototype and explain its value to users.',
      300,
      '/event-heroes/app-expo.jpeg',
      'NNRG Campus',
      100,
      'demo-team'
    ),
    (
      '71000000-0000-4000-8000-000000000008'::UUID,
      'Paper Presentation',
      'Research',
      'Present technical research and answer questions from the judging panel.',
      400,
      '/event-heroes/paper-presentation.jpeg',
      'NNRG Campus',
      100,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000009'::UUID,
      'Cyber Hunt',
      'Cybersecurity',
      'Work through cybersecurity puzzles and explain your approach.',
      250,
      '/event-heroes/quiz.jpeg',
      'NNRG Campus',
      100,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000010'::UUID,
      'Tech Treasure Hunt',
      'Problem Solving',
      'Follow technical clues and solve challenges with your team.',
      150,
      '/event-heroes/quiz.jpeg',
      'NNRG Campus',
      100,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000011'::UUID,
      'AI Innovators',
      'Artificial Intelligence',
      'Build a practical AI prototype and explain its data, evaluation, and real-world value.',
      350,
      '/event-heroes/future-lab.jpeg',
      'Innovation Lab',
      80,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000012'::UUID,
      'Data Viz Dash',
      'Data Science',
      'Turn a supplied dataset into a clear visual story with useful findings.',
      250,
      '/event-heroes/app-expo.jpeg',
      'Data Lab',
      80,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000013'::UUID,
      'UI/UX Design Sprint',
      'Design',
      'Create and present a user-centered interface for a practical campus challenge.',
      200,
      '/event-heroes/app-expo.jpeg',
      'Design Studio',
      60,
      'exactly-two'
    ),
    (
      '71000000-0000-4000-8000-000000000014'::UUID,
      'Robotics Rally',
      'Robotics',
      'Program a robot to navigate an obstacle course and complete timed tasks.',
      400,
      '/event-heroes/future-lab.jpeg',
      'Robotics Arena',
      60,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000015'::UUID,
      'IoT Smart Campus',
      'Internet of Things',
      'Prototype a connected device that improves a campus service or experience.',
      350,
      '/event-heroes/future-lab.jpeg',
      'Innovation Lab',
      70,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000016'::UUID,
      'Startup Pitch',
      'Entrepreneurship',
      'Pitch a technology venture with a clear user problem, solution, and business model.',
      300,
      '/event-heroes/app-expo.jpeg',
      'Seminar Hall',
      80,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000017'::UUID,
      'Debugging Duel',
      'Programming',
      'Find and fix defects in short programs under a timed challenge.',
      150,
      '/event-heroes/future-lab.jpeg',
      'Programming Lab',
      100,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000018'::UUID,
      'Algorithm Arena',
      'Programming',
      'Solve algorithmic problems with attention to correctness and efficiency.',
      200,
      '/event-heroes/future-lab.jpeg',
      'Programming Lab',
      100,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000019'::UUID,
      'SQL Sprint',
      'Database',
      'Model data and write accurate SQL queries against a practical challenge schema.',
      150,
      '/event-heroes/future-lab.jpeg',
      'Computer Lab',
      80,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000020'::UUID,
      'Mobile App Marathon',
      'Mobile Development',
      'Demonstrate a mobile app prototype and explain its core user journey.',
      300,
      '/event-heroes/app-expo.jpeg',
      'Innovation Lab',
      70,
      'demo-team'
    ),
    (
      '71000000-0000-4000-8000-000000000021'::UUID,
      'Open Source Quest',
      'Open Source',
      'Explore a small codebase, identify an improvement, and present a contribution.',
      150,
      '/event-heroes/future-lab.jpeg',
      'Computer Lab',
      80,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000022'::UUID,
      'Hardware Hack',
      'Electronics',
      'Combine basic electronics and code to build a working prototype.',
      300,
      '/event-heroes/future-lab.jpeg',
      'Electronics Lab',
      60,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000023'::UUID,
      'Drone Navigation',
      'Robotics',
      'Plan a safe route through a marked course using a drone simulator.',
      400,
      '/event-heroes/future-lab.jpeg',
      'Robotics Arena',
      50,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000024'::UUID,
      'Tech Poster Showcase',
      'Research',
      'Explain a technical idea through a concise, well-designed research poster.',
      200,
      '/event-heroes/paper-presentation.jpeg',
      'Exhibition Hall',
      90,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000025'::UUID,
      'Capture the Flag',
      'Cybersecurity',
      'Solve defensive security puzzles covering web, cryptography, and forensics.',
      250,
      '/event-heroes/quiz.jpeg',
      'Computer Lab',
      80,
      'two-or-three'
    ),
    (
      '71000000-0000-4000-8000-000000000026'::UUID,
      'Cloud Deploy Challenge',
      'Cloud Computing',
      'Package and deploy a small application with a reliable cloud-ready workflow.',
      250,
      '/event-heroes/future-lab.jpeg',
      'Computer Lab',
      70,
      'up-to-two'
    ),
    (
      '71000000-0000-4000-8000-000000000027'::UUID,
      'Digital Forensics Case',
      'Cybersecurity',
      'Examine a simulated evidence bundle and present a clear incident timeline.',
      200,
      '/event-heroes/quiz.jpeg',
      'Computer Lab',
      60,
      'exactly-two'
    ),
    (
      '71000000-0000-4000-8000-000000000028'::UUID,
      'Tech Debate',
      'Technical Debate',
      'Build evidence-based arguments around a current technology question.',
      150,
      '/event-heroes/quiz.jpeg',
      'Seminar Hall',
      60,
      'exactly-two'
    ),
    (
      '71000000-0000-4000-8000-000000000029'::UUID,
      'Speed Math',
      'Aptitude',
      'Solve quantitative reasoning and logic questions in a fast-paced individual round.',
      100,
      '/event-heroes/quiz.jpeg',
      'Seminar Hall',
      120,
      'individual'
    ),
    (
      '71000000-0000-4000-8000-000000000030'::UUID,
      'Project Expo',
      'Innovation',
      'Showcase a working project and explain the problem it solves to visitors and judges.',
      300,
      '/event-heroes/app-expo.jpeg',
      'Exhibition Hall',
      100,
      'demo-team'
    )
)
INSERT INTO public.events AS existing_event (
  id,
  title,
  category,
  department_id,
  description,
  fee,
  event_date,
  venue,
  capacity,
  registration_deadline,
  poster_url,
  team_format,
  status
)
SELECT
  starter.id,
  starter.title,
  starter.category,
  department.id,
  starter.description,
  starter.fee,
  CURRENT_DATE + 90,
  starter.venue,
  starter.capacity,
  NOW() + INTERVAL '89 days',
  starter.poster_url,
  starter.team_format,
  'published'
FROM starter_events AS starter
CROSS JOIN cse_department AS department
ON CONFLICT (id) DO UPDATE
SET poster_url = CASE
      WHEN existing_event.poster_url IS NULL
        OR existing_event.poster_url LIKE '/event-heroes/%'
        OR existing_event.poster_url = '/nnrg-campus-banner.png'
      THEN EXCLUDED.poster_url
      ELSE existing_event.poster_url
    END,
    fee = GREATEST(existing_event.fee, EXCLUDED.fee),
    registration_deadline = EXCLUDED.registration_deadline,
    status = EXCLUDED.status
WHERE existing_event.fee < EXCLUDED.fee
   OR existing_event.poster_url IS NULL
   OR existing_event.poster_url LIKE '/event-heroes/%'
   OR existing_event.poster_url = '/nnrg-campus-banner.png'
   OR existing_event.status IS DISTINCT FROM EXCLUDED.status
   OR existing_event.registration_deadline <= NOW();

-- Remove the four event rows created by the former separate preview seed.
-- Their registrations and payments contain only deterministic fake data.
DELETE FROM public.event_scores
 WHERE event_id IN (
   '81000000-0000-4000-8000-000000000001'::UUID,
   '81000000-0000-4000-8000-000000000002'::UUID,
   '81000000-0000-4000-8000-000000000003'::UUID,
   '81000000-0000-4000-8000-000000000004'::UUID
 );
DELETE FROM public.event_winners
 WHERE event_id IN (
   '81000000-0000-4000-8000-000000000001'::UUID,
   '81000000-0000-4000-8000-000000000002'::UUID,
   '81000000-0000-4000-8000-000000000003'::UUID,
   '81000000-0000-4000-8000-000000000004'::UUID
 );
DELETE FROM public.event_payments
 WHERE registration_id IN (
   SELECT id
     FROM public.event_registrations
    WHERE event_id IN (
      '81000000-0000-4000-8000-000000000001'::UUID,
      '81000000-0000-4000-8000-000000000002'::UUID,
      '81000000-0000-4000-8000-000000000003'::UUID,
      '81000000-0000-4000-8000-000000000004'::UUID
    )
 );
DELETE FROM public.event_registrations
 WHERE event_id IN (
   '81000000-0000-4000-8000-000000000001'::UUID,
   '81000000-0000-4000-8000-000000000002'::UUID,
   '81000000-0000-4000-8000-000000000003'::UUID,
   '81000000-0000-4000-8000-000000000004'::UUID
 );
DELETE FROM public.events
 WHERE id IN (
   '81000000-0000-4000-8000-000000000001'::UUID,
   '81000000-0000-4000-8000-000000000002'::UUID,
   '81000000-0000-4000-8000-000000000003'::UUID,
   '81000000-0000-4000-8000-000000000004'::UUID
 );

INSERT INTO public.event_registrations (
  id, event_id, participant_name, participant_email, participant_phone,
  team_name, leader_roll_number, leader_department, leader_section, leader_year, status
)
VALUES
  ('82000000-0000-4000-8000-000000000001'::UUID, '71000000-0000-4000-8000-000000000001'::UUID,
   'Asha Preview', 'asha.preview@example.test', '+91 90000 10001', NULL, 'PREVIEW-001', 'CSE', 'A', '3rd year', 'registered'),
  ('82000000-0000-4000-8000-000000000002'::UUID, '71000000-0000-4000-8000-000000000001'::UUID,
   'Bharat Preview', 'bharat.preview@example.test', '+91 90000 10002', NULL, 'PREVIEW-002', 'CSE', 'B', '3rd year', 'registered'),
  ('82000000-0000-4000-8000-000000000003'::UUID, '71000000-0000-4000-8000-000000000001'::UUID,
   'Chaya Preview', 'chaya.preview@example.test', '+91 90000 10003', NULL, 'PREVIEW-003', 'ECE', 'A', '2nd year', 'cancelled'),
  ('82000000-0000-4000-8000-000000000004'::UUID, '71000000-0000-4000-8000-000000000002'::UUID,
   'Dev Preview', 'dev.preview@example.test', '+91 90000 10004', NULL, 'PREVIEW-004', 'ECE', 'B', '4th year', 'registered'),
  ('82000000-0000-4000-8000-000000000005'::UUID, '71000000-0000-4000-8000-000000000003'::UUID,
   'Esha Preview', 'esha.preview@example.test', '+91 90000 10005', 'Robot Crew', 'PREVIEW-005', 'IT', 'A', '3rd year', 'cancelled')
ON CONFLICT (id) DO NOTHING;

UPDATE public.event_payments AS payment
   SET status = 'success',
       payment_provider = 'cashfree',
       cashfree_order_id = sample.order_id,
       transaction_id = sample.transaction_id,
       payment_method = 'upi',
       verified_at = NOW(),
       verified_by = NULL
  FROM (VALUES
    ('82000000-0000-4000-8000-000000000001'::UUID, 'preview_order_paid_001', 'preview_cf_payment_001'),
    ('82000000-0000-4000-8000-000000000002'::UUID, 'preview_order_paid_002', 'preview_cf_payment_002'),
    ('82000000-0000-4000-8000-000000000004'::UUID, 'preview_order_paid_004', 'preview_cf_payment_004')
  ) AS sample(registration_id, order_id, transaction_id)
 WHERE payment.registration_id = sample.registration_id;

UPDATE public.event_payments AS payment
   SET status = 'failed',
       payment_provider = 'cashfree',
       cashfree_order_id = sample.order_id,
       transaction_id = sample.transaction_id,
       payment_method = 'card',
       verified_at = NULL,
       verified_by = NULL
  FROM (VALUES
    ('82000000-0000-4000-8000-000000000003'::UUID, 'preview_order_failed_003', 'preview_cf_payment_failed_003'),
    ('82000000-0000-4000-8000-000000000005'::UUID, 'preview_order_failed_005', 'preview_cf_payment_failed_005')
  ) AS sample(registration_id, order_id, transaction_id)
 WHERE payment.registration_id = sample.registration_id;

INSERT INTO public.event_payment_orders (order_id, payment_id, amount)
SELECT payment.cashfree_order_id, payment.id, payment.amount
  FROM public.event_payments AS payment
 WHERE payment.cashfree_order_id LIKE 'preview_order_%'
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO public.event_scores (event_id, registration_id, judge_name, score)
VALUES
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000001'::UUID, 'Judge 1', 45),
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000001'::UUID, 'Judge 2', 46),
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000002'::UUID, 'Judge 1', 44),
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000002'::UUID, 'Judge 2', 47),
  ('71000000-0000-4000-8000-000000000002'::UUID, '82000000-0000-4000-8000-000000000004'::UUID, 'Judge 1', 43),
  ('71000000-0000-4000-8000-000000000002'::UUID, '82000000-0000-4000-8000-000000000004'::UUID, 'Judge 2', 42)
ON CONFLICT (event_id, registration_id, judge_name)
DO UPDATE SET score = EXCLUDED.score;

INSERT INTO public.event_winners (
  event_id, registration_id, position, total_score, status
)
VALUES
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000001'::UUID, 1, 91, 'draft'),
  ('71000000-0000-4000-8000-000000000001'::UUID, '82000000-0000-4000-8000-000000000002'::UUID, 1, 91, 'draft'),
  ('71000000-0000-4000-8000-000000000002'::UUID, '82000000-0000-4000-8000-000000000004'::UUID, 1, 85, 'draft')
ON CONFLICT (event_id, registration_id) DO UPDATE
SET position = EXCLUDED.position,
    total_score = EXCLUDED.total_score,
    status = 'draft';

COMMIT;
