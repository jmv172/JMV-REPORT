# JMV-REPORT — quick setup checklist

## A. Connect Supabase
- [ ] Open Supabase → Project Settings → API.
- [ ] Copy the Project URL into `config.js`.
- [ ] Copy the public publishable/anon key into `config.js`.
- [ ] Never copy the service-role secret into the website.

## B. Check the database
- [ ] Confirm your existing SQL setup includes the tables and `report_card_subject_results` view listed in README.md.
- [ ] If needed, run `supabase/SCHEMA_CHECK.sql` (read-only) in SQL Editor and compare its output with README.md.
- [ ] Confirm the DOS profile has the correct school ID and role `dos`.
- [ ] Confirm the `assessment_settings` row contains the correct maximums.

## C. Upload to GitHub
- [ ] Open the existing `JMV-REPORT` repository.
- [ ] Upload the contents of this package to the repository root.
- [ ] Commit to `main`.
- [ ] Open Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
- [ ] Open the published URL.

## D. First test
- [ ] Sign in with the DOS account.
- [ ] Open Classes & Students and check the existing class.
- [ ] Remove the demo student `TEST001` after testing.
- [ ] Add/import a small test group of students.
- [ ] Confirm subjects and academic terms.
- [ ] Set the school's official test, exam and conduct maxima.
- [ ] Create a teacher, then assign a class and subject.
- [ ] Sign in as the teacher and enter test marks.
- [ ] Generate a Term 1 report and test printing to PDF.
- [ ] Test Term 2 and Term 3 cumulative report generation.

## E. Secure teacher creation
Deploy `supabase/functions/create-teacher/index.ts` as the `create-teacher` Edge Function and configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` as server-side function secrets. The service-role secret must remain in Supabase only.
