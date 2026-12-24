create table if not exists public.custom_questions (
  id uuid primary key default gen_random_uuid(),
  year text not null check (char_length(year) between 1 and 120),
  tag text not null check (char_length(tag) between 1 and 120),
  question text not null check (char_length(question) between 1 and 5000),
  answer text not null check (char_length(answer) between 1 and 10000),
  visual text not null default '' check (char_length(visual) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.custom_questions enable row level security;

grant select on public.custom_questions to anon, authenticated;
grant insert on public.custom_questions to authenticated;

drop policy if exists "Questions are visible to everyone" on public.custom_questions;
create policy "Questions are visible to everyone"
  on public.custom_questions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only the configured admin can add questions" on public.custom_questions;
create policy "Only the configured admin can add questions"
  on public.custom_questions
  for insert
  to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = lower('REMPLACER_PAR_EMAIL_ADMIN')
  );
