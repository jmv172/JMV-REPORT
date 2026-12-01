-- Run this read-only diagnostic in Supabase SQL Editor if you want to verify
-- the actual columns in your existing JMV-REPORT database. It does not modify data.
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'schools','profiles','classes','students','subjects','teacher_assignments',
    'terms','marks','conduct_marks','assessment_settings','report_card_details'
  )
ORDER BY table_name, ordinal_position;

-- Check that the report-card view exists and inspect its columns.
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('report_card_subject_results','report_card_term_summary','cumulative_report_results')
ORDER BY table_name, ordinal_position;

-- Check DOS profile, school and assessment settings without exposing passwords/secrets.
SELECT p.id AS dos_user_id, p.full_name, p.role, p.school_id, s.school_name,
       a.test_max, a.exam_max, a.conduct_max
FROM public.profiles p
LEFT JOIN public.schools s ON s.id = p.school_id
LEFT JOIN public.assessment_settings a ON a.school_id = p.school_id
WHERE p.role = 'dos';
