J-SPARK REPORT MAKER — SUPABASE STARTER PROJECT
================================================

IMPORTANT
---------
This is a secure-architecture starter project, not a certified or independently
audited production system. Do not enter real student records until you have:
1. Completed the setup and bootstrap steps.
2. Tested DOS/teacher permissions with separate test accounts.
3. Configured backups and tested a restore.
4. Reviewed local school/privacy requirements and obtained school authorization.
5. Tested report calculations and printed outputs against approved school rules.

PROJECT CONTENTS
----------------
index.html                         Browser app (login + basic school dashboard)
supabase/schema.sql                PostgreSQL schema, RLS and helper functions
supabase/functions/create-teacher  Server-side teacher account creation
supabase/functions/delete-school   Server-side school deletion
supabase/config.toml               Supabase function configuration
STUDENT_IMPORT_TEMPLATE.csv        Example CSV headers
.env.example                       Safe configuration template

SETUP
-----
A. Create a Supabase project.
B. Open Supabase Dashboard > SQL Editor > New query.
C. Paste and run supabase/schema.sql.
D. Open Project Settings > API. Copy:
   - Project URL
   - anon/public key
   Do NOT copy or publish the service_role key.
E. Open index.html in a text editor and replace:
   YOUR_SUPABASE_URL
   YOUR_SUPABASE_ANON_KEY
F. Publish index.html on GitHub Pages or another HTTPS host.
G. In Supabase Authentication > URL Configuration, set the Site URL and
   allowed redirect URL to the exact website URL.
H. Create the first Auth user from Authentication > Users > Add user.
   Then use SQL Editor to create the first school and assign that user as DOS.
   Replace the UUID and school details in this example:

   insert into public.schools (name, country)
   values ('Your School Name', 'Rwanda')
   returning id;

   Copy the returned school UUID, then run:
   insert into public.profiles (id, school_id, full_name, role)
   values ('AUTH_USER_UUID', 'SCHOOL_UUID', 'DOS Full Name', 'dos');

   If a profile already exists for that auth user, update it instead:
   update public.profiles
   set school_id='SCHOOL_UUID', full_name='DOS Full Name', role='dos'
   where id='AUTH_USER_UUID';

I. Sign in through the website.
J. Add classes, subjects and students using the database dashboard initially.
   The included web interface is a starter; it does not yet implement every
   advanced workflow described in the project plan.

EDGE FUNCTIONS
--------------
The Edge Functions are optional starter endpoints. Deploy them from the
Supabase CLI or supported deployment workflow. Set the server-side secret
SUPABASE_SERVICE_ROLE_KEY in Edge Function secrets only. NEVER place this key
in index.html, GitHub, screenshots, or chat.

Before deploying functions, review the code and test with non-production users.

DATABASE SECURITY
-----------------
Row Level Security (RLS) is enabled on school data tables. The SQL policies
separate schools and restrict teacher access to assigned classes/subjects.
Test both allowed and denied operations using separate DOS and teacher users.

BACKUPS
-------
Configure database backups in Supabase according to the selected plan.
Export and restore a test backup before real use. A backup that has never
been restored is not a verified recovery plan.

SUPPORT
-------
If a setup step differs in your dashboard, send a screenshot with passwords,
API keys, and personal student information hidden.
