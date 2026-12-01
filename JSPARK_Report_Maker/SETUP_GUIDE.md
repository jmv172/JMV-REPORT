# J-SPARK Report Maker — Setup Guide

## Important before using with a real school
This ZIP is a working starter release, not a fully audited production school information system. The login, school/class/student/subject foundation and CSV student import are implemented. Marks entry, teacher assignment screens, printable report cards, ID-card generation, backups and uploaded-template matching still need to be completed and tested against your school's exact rules. Do not enter confidential student information until you have tested access controls with separate DOS and teacher accounts and arranged backups.

## 1. Create the Supabase project
1. Sign in at https://supabase.com and open the project you created for J-SPARK Report Maker.
2. Open **SQL Editor**.
3. Open `supabase/schema.sql` from this ZIP, copy all its contents, paste into SQL Editor and run it.
4. Open **Project Settings → API**. Copy the Project URL and the `anon` / publishable public key.
5. Open `config.js` and replace the two placeholder values. Never use the `service_role` / secret key in this file.

## 2. Create the first DOS account
1. In Supabase open **Authentication → Users → Add user**.
2. Create the school administrator's email and a strong temporary password. Confirm the user if Supabase offers that option.
3. In SQL Editor run the following after replacing the sample values. Use the exact Auth user UUID from Authentication → Users and your school name.

```sql
insert into public.schools(name) values ('YOUR SCHOOL NAME') returning id;
```

Copy the returned school UUID, then run:

```sql
insert into public.profiles(id, school_id, full_name, email, role)
values (
  'AUTH_USER_UUID_HERE',
  'SCHOOL_UUID_HERE',
  'DOS FULL NAME',
  'dos@example.com',
  'dos'
);
```

Do not share the DOS password or database credentials with teachers.

## 3. Deploy secure teacher account function
The teacher creation feature requires the `create-teacher` Edge Function. Deploy it using the Supabase Dashboard or Supabase CLI. Configure these function secrets securely in Supabase:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

The service-role key belongs only in server-side secrets. Never paste it into GitHub, `config.js`, or browser code. Deploy the folder `supabase/functions/create-teacher`.

## 4. Publish on GitHub Pages
1. Create a GitHub repository for this project.
2. Extract the ZIP on your computer.
3. Upload the contents of the `JSPARK_Report_Maker` folder to the repository root (so `index.html` is at the root).
4. Open repository **Settings → Pages**.
5. Under Build and deployment choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for GitHub Pages to publish the site and open its URL.

## 5. Add classes and upload students
1. Sign in as the DOS.
2. Open **Classes & Students**.
3. Add a class, for example `S5 Science`.
4. After the class is created, its class card appears with **Upload student list**.
5. Download the sample CSV template, fill it in, save as CSV and upload it to that class.

Required CSV headings:
`student_number,full_name,gender`

## 6. Generate the cumulative report cards

1. Sign in as DOS and open **School Settings**. Save the school name, email, phone, school sign/motto, class-teacher name and head-teacher name.
2. Open **Subjects** and add every subject taught by the school.
3. Open **Teachers**. Create teacher accounts, then assign each teacher to the correct class and subject.
4. Open **Marks** and choose **Create missing Term 1, Term 2 and Term 3**. Do this once for the academic year.
5. Enter each student's assessment marks under the correct class, subject and term. If a subject has more than one assessment, enter each assessment. Include `Test` in test names and `Exam` or `Final` in exam names to place them in the sample-style TEST and EX columns. Other assessments count toward TOT. Add a subject comment if needed. The report calculates percentages from total points earned divided by total possible points.
6. Enter conduct marks for each student and term: discipline, responsibility, cooperation and attendance. Each is scored from 0 to 100.
7. Open **Report Cards**, choose a class and the term to report, then choose **Generate class reports**.
8. The browser opens one A4 report page per student and opens the print dialog. Choose your printer or **Save as PDF**. Term 1 and Term 2 use portrait layout; Term 3 uses landscape to fit all three term groups.

Cumulative behaviour:
- Term 1 report: Term 1 column only.
- Term 2 report: Term 1 and Term 2 columns.
- Term 3 report: Term 1, Term 2 and Term 3 columns.

The default grade bands are A 80–100, B 70–79, C 60–69, D 50–59 and E below 50. These are example defaults, not a statement of Rwanda's official grading policy. Confirm and adjust the bands to the school's approved grading rules before issuing official reports.

## 7. Security and operational checklist
- Use HTTPS and strong unique passwords.
- Enable multi-factor authentication for administrator accounts where possible.
- Test with separate DOS and teacher accounts before adding real student data.
- Confirm a teacher cannot view or edit another teacher's classes or subjects.
- Keep service-role secrets only in Supabase Edge Function secrets.
- Set up regular database backups and test restoring them.
- Agree on student-number uniqueness, grading rules, term structure, report layout and data-retention policy with school leadership.
- Do not publicly share student lists, report cards or database exports.

## Current implementation status
- Implemented: sign-in, DOS/teacher role display, school-scoped database foundation, class creation, class-specific CSV upload, student list viewing, subject creation, secure teacher-account Edge Function foundation.
- Not yet complete: teacher assignment UI, marks-entry workflow, grading calculations, sample-style printable report-card layout, batch report generation, ID cards, sample-template reproduction, audit-event writing, backup automation and full production security review.
