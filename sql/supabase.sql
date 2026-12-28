-- Supabase SQL Editor에서 실행합니다. 아래 파일은 같은 설정으로 다시 실행할 수 있습니다.
begin;

-- 승인된 관리자 계정만 등록합니다. 브라우저에서 이 목록을 직접 읽거나 수정할 수 없습니다.
create table if not exists public.aesop_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.aesop_admins enable row level security;
revoke all on public.aesop_admins from public, anon, authenticated;

-- 관리자 화면과 RLS가 같은 허용 목록을 사용합니다. 호출자는 자신의 권한만 확인합니다.
create or replace function public.is_aesop_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.aesop_admins as admin
    where admin.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_aesop_admin() from public, anon, authenticated;
grant execute on function public.is_aesop_admin() to authenticated;

-- 학생 원본 응답은 전송하지 않습니다. 선택한 회차의 별칭, 유형, 축별 합계만 저장합니다.
create table if not exists public.aesop_results (
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  record_id uuid not null,
  quiz_version smallint not null check (quiz_version = 1),
  alias text not null check (char_length(btrim(alias)) between 1 and 20),
  completed_at timestamptz not null,
  uploaded_at timestamptz not null default now(),
  personality_type text not null check (personality_type ~ '^[EI][SN][TF][JP]$'),
  e_count smallint not null check (e_count between 0 and 6),
  s_count smallint not null check (s_count between 0 and 6),
  t_count smallint not null check (t_count between 0 and 6),
  j_count smallint not null check (j_count between 0 and 6),
  primary key (uploaded_by, record_id),
  -- 동점은 자기 선택을 허용하고, 나머지는 응답 수와 글자가 일치해야 합니다.
  check (e_count = 3 or substr(personality_type, 1, 1) = case when e_count > 3 then 'E' else 'I' end),
  check (s_count = 3 or substr(personality_type, 2, 1) = case when s_count > 3 then 'S' else 'N' end),
  check (t_count = 3 or substr(personality_type, 3, 1) = case when t_count > 3 then 'T' else 'F' end),
  check (j_count = 3 or substr(personality_type, 4, 1) = case when j_count > 3 then 'J' else 'P' end)
);
create index if not exists aesop_results_owner_completed_idx
  on public.aesop_results (uploaded_by, completed_at desc);

alter table public.aesop_results enable row level security;
revoke all on public.aesop_results from public, anon, authenticated;
grant select, insert on public.aesop_results to authenticated;

-- 승인된 관리자는 자기 계정이 전송한 기록만 조회하고 본인 명의로만 추가할 수 있습니다.
drop policy if exists aesop_results_read_own on public.aesop_results;
create policy aesop_results_read_own on public.aesop_results
  for select to authenticated
  using ((select public.is_aesop_admin()) and uploaded_by = (select auth.uid()));

drop policy if exists aesop_results_insert_own on public.aesop_results;
create policy aesop_results_insert_own on public.aesop_results
  for insert to authenticated
  with check ((select public.is_aesop_admin()) and uploaded_by = (select auth.uid()));

commit;

-- 관리자는 Supabase Authentication에서 먼저 계정을 만듭니다.
-- 아래 예시의 UUID를 실제 관리자 계정의 User UID로 바꾸고 주석을 제거해 별도로 실행하세요.
-- insert into public.aesop_admins (user_id)
-- values ('00000000-0000-0000-0000-000000000000')
-- on conflict do nothing;
