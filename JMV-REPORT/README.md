# JMV-REPORT — J-SPARK School Report Maker

A responsive school administration and report-card website built with HTML, CSS, JavaScript and Supabase. It is designed to use the Supabase project and database already created for JMV-REPORT.

## Included

- Supabase email/password sign-in
- DOS and teacher role-aware navigation
- DOS school details and assessment maximum settings
- Class creation
- Student registration and CSV import into a selected class
- Subject management
- Teacher account creation through a secure Supabase Edge Function
- Teacher-to-class-and-subject assignments
- Mark entry with test and exam maxima read from school settings
- Cumulative report cards: Term 1 includes Term 1; Term 2 includes Terms 1–2; Term 3 includes Terms 1–3
- Individual report preview and whole-class print / Save as PDF
- Whole-class printable student ID cards

## 1. Configure the website

1. Open `config.js`.
2. Replace `YOUR_SUPABASE_PROJECT_URL` with the Project URL from Supabase → Project Settings → API.
3. Replace `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY` with the public publishable/anon key from the same page.
4. Do not use the `service_role` key or any secret key in `config.js`.

## 2. Check the existing database

The website expects the existing tables and views created in your Supabase SQL Editor:

`schools`, `profiles`, `classes`, `students`, `subjects`, `teacher_assignments`, `terms`, `marks`, `conduct_marks`, `assessment_settings`, `report_card_details`, and the view `report_card_subject_results`.

The current application uses these expected fields:

- `profiles`: `id`, `school_id`, `full_name`, `role`
- `classes`: `id`, `school_id`, `class_name`, `academic_year`
- `students`: `id`, `school_id`, `class_id`, `student_number`, `full_name`
- `subjects`: `id`, `school_id`, `subject_name`, `subject_code`
- `teacher_assignments`: `id`, `school_id`, `teacher_id`, `class_id`, `subject_id`
- `terms`: `id`, `school_id`, `academic_year`, `term_number`
- `marks`: `id`, `student_id`, `subject_id`, `term_id`, `test_score`, `test_max`, `exam_score`, `exam_max`, `teacher_comment`
- `conduct_marks`: `student_id`, `term_id`, `conduct_score`, `conduct_max`, `conduct_comment`
- `assessment_settings`: `school_id`, `test_max`, `exam_max`, `conduct_max`
- `report_card_subject_results`: `class_id`, `student_id`, `student_name`, `student_number`, `subject_id`, `subject_name`, `academic_year`, `term_number`, `test_score`, `test_max`, `exam_score`, `exam_max`, `total_score`, `total_max`, `percentage`, `subject_rank`, `teacher_comment`

If your actual database has different column names, do not repeatedly run random SQL. Share the exact error message or a screenshot of the table columns so the app can be adjusted to your live schema.

## 3. Publish to GitHub Pages

1. Open your existing GitHub repository `JMV-REPORT`.
2. Upload all files and folders from this package. Keep the folder structure, especially `supabase/functions/create-teacher/index.ts`.
3. Commit the upload to the `main` branch.
4. In the repository, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**.
6. Select branch `main` and folder `/ (root)`, then Save.
7. Wait for GitHub Pages to publish the site. Open the Pages URL shown there.

## 4. Enable secure teacher account creation

Teacher account creation requires a server-side Edge Function. The service-role key must stay on Supabase, never in GitHub or browser JavaScript.

Deploy the function using the Supabase CLI or your preferred Supabase deployment workflow:

```bash
supabase functions deploy create-teacher
```

Set the function secrets in Supabase (Project → Edge Functions → Secrets, or CLI):

```bash
supabase secrets set SUPABASE_URL="YOUR_PROJECT_URL" SUPABASE_ANON_KEY="YOUR_PUBLIC_ANON_KEY" SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_SECRET"
```

The service-role secret is used only by the Edge Function. Never paste it into `config.js`, GitHub, a public chat, or the website.

If you cannot deploy an Edge Function yet, create the teacher in Supabase Authentication → Users, then create their `profiles` row with `role = 'teacher'` and the same school ID. The DOS should never share their own password with teachers.

## 5. CSV format for students

Create a CSV file with this exact header row:

```csv
student_number,full_name
S001,Jane Doe
S002,John Smith
```

Open the required class, then choose **Import CSV**. Use one class per import.

## 6. Generate PDF reports

Open Report Cards → choose class, academic year and the term through which results should be cumulative → Generate reports → Print all / Save PDF. In the browser print window, select **Save as PDF**.

## 7. Before real use

- Remove the demo student `TEST001` and its test marks.
- Confirm the official grading scale with the school; the app deliberately does not invent grade boundaries.
- Confirm the school's conduct policy and configured maximum.
- Test with a small sample class first.
- Review Supabase Row Level Security (RLS) policies before entering real student information.
- Do not publish real student data in a public repository.

## Current scope and honest limitations

This is a working first implementation of the core school workflow. Report cards and ID cards are browser-printable layouts, not a pixel-perfect clone of an uploaded sample template. The app currently reads conduct values for reports, while a dedicated conduct-entry screen, photo uploads, QR/barcode IDs, password reset UI, report-layout designer, and server-side database validation of mark maxima are follow-up enhancements. Assessment maximums are checked by the website at entry; strict enforcement must also be added at database level after verifying the exact `marks` table schema.
