-- J-SPARK Report Maker database foundation
-- Run this in Supabase SQL Editor on a NEW project after reviewing it.
create extension if not exists pgcrypto;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid references public.schools(id) on delete cascade,
  full_name text not null,
  email text,
  role text not null check (role in ('dos','teacher')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  academic_year text,
  created_at timestamptz not null default now(),
  unique(school_id,name,academic_year)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_number text,
  full_name text not null,
  gender text,
  date_of_birth date,
  created_at timestamptz not null default now(),
  unique(school_id,student_number)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  code text,
  created_at timestamptz not null default now(),
  unique(school_id,name)
);

create table if not exists public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(teacher_id,class_id,subject_id)
);

create table if not exists public.assessment_periods (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  academic_year text,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now()
);

create table if not exists public.marks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  period_id uuid not null references public.assessment_periods(id) on delete cascade,
  assessment_name text not null,
  score numeric(7,2) not null check(score >= 0),
  maximum_score numeric(7,2) not null check(maximum_score > 0 and score <= maximum_score),
  entered_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  school_id uuid references public.schools(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id text,
  created_at timestamptz not null default now()
);

create or replace function public.current_school_id()
returns uuid language sql stable security definer set search_path=public
as $$ select school_id from public.profiles where id=auth.uid() $$;

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() $$;

create or replace function public.is_dos()
returns boolean language sql stable security definer set search_path=public
as $$ select coalesce((select role='dos' from public.profiles where id=auth.uid()),false) $$;

create or replace function public.is_assigned(p_class uuid,p_subject uuid default null)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.teacher_assignments a where a.teacher_id=auth.uid() and a.class_id=p_class and (p_subject is null or a.subject_id=p_subject)) $$;

alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.subjects enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.assessment_periods enable row level security;
alter table public.marks enable row level security;
alter table public.audit_log enable row level security;

-- School: members can view their own school; DOS updates it.
create policy "school members read own" on public.schools for select using(id=public.current_school_id());
create policy "DOS update own school" on public.schools for update using(id=public.current_school_id() and public.is_dos()) with check(id=public.current_school_id());

-- Profiles: users see same-school members; DOS can update same-school profile rows.
create policy "same school profiles read" on public.profiles for select using(school_id=public.current_school_id());
create policy "DOS update same school profiles" on public.profiles for update using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id());

create policy "classes same school read" on public.classes for select using(school_id=public.current_school_id());
create policy "DOS manage classes" on public.classes for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());

create policy "students same school read" on public.students for select using(school_id=public.current_school_id());
create policy "DOS manage students" on public.students for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());
create policy "assigned teachers read students" on public.students for select using(school_id=public.current_school_id() and public.is_assigned(class_id));

create policy "subjects same school read" on public.subjects for select using(school_id=public.current_school_id());
create policy "DOS manage subjects" on public.subjects for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());

create policy "assignments same school read" on public.teacher_assignments for select using(school_id=public.current_school_id());
create policy "DOS manage assignments" on public.teacher_assignments for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());

create policy "periods same school read" on public.assessment_periods for select using(school_id=public.current_school_id());
create policy "DOS manage periods" on public.assessment_periods for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());

create policy "marks same school read" on public.marks for select using(school_id=public.current_school_id());
create policy "DOS manage marks" on public.marks for all using(school_id=public.current_school_id() and public.is_dos()) with check(school_id=public.current_school_id() and public.is_dos());
create policy "assigned teachers insert marks" on public.marks for insert with check(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id,subject_id));
create policy "assigned teachers update marks" on public.marks for update using(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id,subject_id)) with check(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id,subject_id));

create policy "DOS read audit log" on public.audit_log for select using(school_id=public.current_school_id() and public.is_dos());

-- Bootstrap: create the first school + DOS user through the steps in SETUP_GUIDE.md.
-- Never expose a Supabase service_role key in config.js or browser JavaScript.

-- Reporting additions (safe to run after the initial schema)
alter table public.students add column if not exists student_id text;

create table if not exists public.school_settings (
  school_id uuid primary key references public.schools(id) on delete cascade,
  school_name text,
  school_email text,
  school_phone text,
  school_sign text,
  class_teacher_name text,
  head_teacher_name text,
  updated_at timestamptz not null default now()
);

create table if not exists public.student_conduct (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  period_id uuid not null references public.assessment_periods(id) on delete cascade,
  discipline numeric(5,2) not null default 0 check(discipline between 0 and 100),
  responsibility numeric(5,2) not null default 0 check(responsibility between 0 and 100),
  cooperation numeric(5,2) not null default 0 check(cooperation between 0 and 100),
  attendance numeric(5,2) not null default 0 check(attendance between 0 and 100),
  teacher_comment text,
  entered_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(student_id,period_id)
);

alter table public.school_settings enable row level security;
alter table public.student_conduct enable row level security;

create policy "same school read school settings" on public.school_settings
  for select using(school_id=public.current_school_id());
create policy "DOS manage school settings" on public.school_settings
  for all using(school_id=public.current_school_id() and public.is_dos())
  with check(school_id=public.current_school_id() and public.is_dos());

create policy "same school read conduct" on public.student_conduct
  for select using(school_id=public.current_school_id());
create policy "DOS manage conduct" on public.student_conduct
  for all using(school_id=public.current_school_id() and public.is_dos())
  with check(school_id=public.current_school_id() and public.is_dos());
create policy "assigned teachers insert conduct" on public.student_conduct
  for insert with check(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id));
create policy "assigned teachers update own conduct" on public.student_conduct
  for update using(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id))
  with check(school_id=public.current_school_id() and entered_by=auth.uid() and public.is_assigned(class_id));
