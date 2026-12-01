-- J-SPARK REPORT MAKER database starter
-- Run only in a NEW Supabase project after reviewing this file.
create extension if not exists pgcrypto;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null default 'Rwanda',
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('dos','teacher')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.school_classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_name text not null,
  academic_year text not null,
  created_at timestamptz not null default now(),
  unique (school_id, class_name, academic_year),
  unique (id, school_id)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  subject_name text not null,
  subject_code text,
  created_at timestamptz not null default now(),
  unique (school_id, subject_name),
  unique (id, school_id)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  student_number text not null,
  full_name text not null,
  gender text,
  date_of_birth date,
  guardian_name text,
  guardian_phone text,
  photo_path text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (class_id, school_id)
    references public.school_classes(id, school_id) on delete restrict,
  unique (school_id, student_number),
  unique (id, school_id)
);

create table if not exists public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  class_id uuid not null,
  subject_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (class_id, school_id)
    references public.school_classes(id, school_id) on delete cascade,
  foreign key (subject_id, school_id)
    references public.subjects(id, school_id) on delete cascade,
  unique (teacher_id, class_id, subject_id)
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  subject_id uuid not null,
  title text not null,
  term text not null,
  max_score numeric(7,2) not null check (max_score > 0),
  assessment_date date,
  created_by uuid not null references public.profiles(id),
  status text not null default 'draft'
    check (status in ('draft','submitted','approved')),
  created_at timestamptz not null default now(),
  foreign key (class_id, school_id)
    references public.school_classes(id, school_id) on delete cascade,
  foreign key (subject_id, school_id)
    references public.subjects(id, school_id) on delete cascade
);

create table if not exists public.marks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null,
  score numeric(7,2) not null check (score >= 0),
  entered_by uuid not null references public.profiles(id),
  updated_at timestamptz not null default now(),
  foreign key (student_id, school_id)
    references public.students(id, school_id) on delete cascade,
  unique (assessment_id, student_id)
);

create table if not exists public.report_templates (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  template_name text not null,
  storage_path text not null,
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  action text not null,
  table_name text not null,
  record_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.current_school_id()
returns uuid language sql stable security definer
set search_path = public
as $$
  select school_id from public.profiles
  where id = auth.uid() and active = true
$$;

create or replace function public.current_role()
returns text language sql stable security definer
set search_path = public
as $$
  select role from public.profiles
  where id = auth.uid() and active = true
$$;

create or replace function public.is_dos()
returns boolean language sql stable security definer
set search_path = public
as $$
  select coalesce(public.current_role() = 'dos', false)
$$;

create or replace function public.teacher_has_assignment(p_class uuid, p_subject uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.teacher_assignments ta
    where ta.teacher_id = auth.uid()
      and ta.school_id = public.current_school_id()
      and ta.class_id = p_class
      and ta.subject_id = p_subject
  )
$$;

-- RLS
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.school_classes enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.assessments enable row level security;
alter table public.marks enable row level security;
alter table public.report_templates enable row level security;
alter table public.audit_logs enable row level security;

create policy "school members read own school"
on public.schools for select to authenticated
using (id = public.current_school_id());

create policy "DOS updates own school"
on public.schools for update to authenticated
using (id = public.current_school_id() and public.is_dos())
with check (id = public.current_school_id() and public.is_dos());

create policy "members read profiles in own school"
on public.profiles for select to authenticated
using (school_id = public.current_school_id());

create policy "DOS manages profiles in own school"
on public.profiles for update to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "members read classes"
on public.school_classes for select to authenticated
using (school_id = public.current_school_id());

create policy "DOS manages classes"
on public.school_classes for all to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "members read subjects"
on public.subjects for select to authenticated
using (school_id = public.current_school_id());

create policy "DOS manages subjects"
on public.subjects for all to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "DOS manages students"
on public.students for all to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "teachers read assigned class students"
on public.students for select to authenticated
using (
  school_id = public.current_school_id()
  and exists (
    select 1 from public.teacher_assignments ta
    where ta.teacher_id = auth.uid()
      and ta.class_id = students.class_id
      and ta.school_id = students.school_id
  )
);

create policy "members read assignments"
on public.teacher_assignments for select to authenticated
using (school_id = public.current_school_id());

create policy "DOS manages assignments"
on public.teacher_assignments for all to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "members read assessments"
on public.assessments for select to authenticated
using (
  school_id = public.current_school_id()
  and (
    public.is_dos()
    or public.teacher_has_assignment(class_id, subject_id)
  )
);

create policy "DOS or assigned teacher creates assessments"
on public.assessments for insert to authenticated
with check (
  school_id = public.current_school_id()
  and created_by = auth.uid()
  and (
    public.is_dos()
    or public.teacher_has_assignment(class_id, subject_id)
  )
);

create policy "DOS or assigned teacher updates draft assessments"
on public.assessments for update to authenticated
using (
  school_id = public.current_school_id()
  and status = 'draft'
  and (
    public.is_dos()
    or public.teacher_has_assignment(class_id, subject_id)
  )
)
with check (
  school_id = public.current_school_id()
  and (
    public.is_dos()
    or public.teacher_has_assignment(class_id, subject_id)
  )
);

create policy "members read marks for permitted assessments"
on public.marks for select to authenticated
using (
  school_id = public.current_school_id()
  and exists (
    select 1 from public.assessments a
    where a.id = marks.assessment_id
      and a.school_id = marks.school_id
      and (
        public.is_dos()
        or public.teacher_has_assignment(a.class_id, a.subject_id)
      )
  )
);

create policy "DOS or assigned teacher enters marks"
on public.marks for insert to authenticated
with check (
  school_id = public.current_school_id()
  and entered_by = auth.uid()
  and exists (
    select 1 from public.assessments a
    join public.students s
      on s.id = marks.student_id and s.school_id = marks.school_id
    where a.id = marks.assessment_id
      and a.school_id = marks.school_id
      and s.class_id = a.class_id
      and marks.score <= a.max_score
      and a.status = 'draft'
      and (
        public.is_dos()
        or public.teacher_has_assignment(a.class_id, a.subject_id)
      )
  )
);

create policy "DOS or assigned teacher updates marks"
on public.marks for update to authenticated
using (
  school_id = public.current_school_id()
  and exists (
    select 1 from public.assessments a
    where a.id = marks.assessment_id
      and a.school_id = marks.school_id
      and a.status = 'draft'
      and (
        public.is_dos()
        or public.teacher_has_assignment(a.class_id, a.subject_id)
      )
  )
)
with check (
  school_id = public.current_school_id()
  and entered_by = auth.uid()
  and exists (
    select 1 from public.assessments a
    join public.students s
      on s.id = marks.student_id and s.school_id = marks.school_id
    where a.id = marks.assessment_id
      and a.school_id = marks.school_id
      and s.class_id = a.class_id
      and marks.score <= a.max_score
      and a.status = 'draft'
      and (
        public.is_dos()
        or public.teacher_has_assignment(a.class_id, a.subject_id)
      )
  )
);

create policy "DOS manages report templates"
on public.report_templates for all to authenticated
using (school_id = public.current_school_id() and public.is_dos())
with check (school_id = public.current_school_id() and public.is_dos());

create policy "DOS reads audit logs"
on public.audit_logs for select to authenticated
using (school_id = public.current_school_id() and public.is_dos());

-- Storage bucket: create this private bucket in Storage UI, named school-files.
-- Configure storage policies separately before uploading student photos/templates.
