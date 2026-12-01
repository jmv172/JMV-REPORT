alter table public.marks add column if not exists comment text;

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
