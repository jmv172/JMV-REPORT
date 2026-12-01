# J-SPARK Report Maker

A school reporting and management platform foundation by J-SPARK.

## Included
- GitHub Pages frontend
- Supabase authentication and PostgreSQL schema
- School/DOS/teacher role foundation
- Add-class workflow with class-specific student CSV upload button
- Student list viewing
- Subject creation
- Secure Edge Function starter for DOS-created teacher accounts

## Start
Read `SETUP_GUIDE.md` carefully before deployment.

## Security
Never commit a Supabase service-role key. Only use the public anon/publishable key in `config.js`. This starter is not yet a fully audited production application; see the implementation status in the setup guide.

## Cumulative report-card workflow
- DOS configures school contact details and signatory names.
- Create Term 1, Term 2 and Term 3 once per academic year.
- Enter assessment marks and conduct marks for each student and term.
- Generate a whole-class report: Term 2 includes Terms 1–2; Term 3 includes Terms 1–3.
- Print to paper or choose Save as PDF from the browser print dialog.

Read `SETUP_GUIDE.md` for the database migration and deployment steps. Default grade bands are examples and must be confirmed by the school.

## Report card layout based on the supplied school sample
The printable A4 report uses a formal table layout: subject rows, TEST / EX / TOT / RANK / COMMENT columns grouped under each included term, totals, average, overall rank, conduct, observations, teacher and parent signatures, headteacher signature and school stamp. Term 1 includes one term group, Term 2 includes two, and Term 3 includes all three. Three-term reports switch to landscape A4 to keep the table readable.

When entering marks, include the word `Test` in test assessment names (for example `Test 1`) and `Exam` or `Final` in examination names. These are placed in the matching columns. Other assessments contribute to the total. Optional subject comments print in the COMMENT column.
