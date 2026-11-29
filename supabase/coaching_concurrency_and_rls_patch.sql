-- =============================================================================
-- RELICUS COACHING MODULE: HIGH CONCURRENCY & PERFORMANCE PATCH
-- Run this script in Supabase Dashboard -> SQL Editor to optimize for 1,000+ users
-- =============================================================================

-- 1. SECURITY DEFINER HELPER (Prevents RLS Subquery Recursion & IOPS Spikes)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated, anon;


-- 2. OPTIMIZE RLS ON COACHING_TEST_ATTEMPTS (Replaces inline subqueries)
drop policy if exists "Admins view all test attempts" on public.coaching_test_attempts;
create policy "Admins view all test attempts"
  on public.coaching_test_attempts for select
  using (public.is_admin());


-- 3. OPTIMIZE RLS ON COACHING_DOUBTS (Replaces inline subqueries)
drop policy if exists "Admins manage all coaching doubts" on public.coaching_doubts;
create policy "Admins manage all coaching doubts"
  on public.coaching_doubts for all
  using (public.is_admin());


-- 4. ATOMIC STREAK RECORDING FUNCTION (Prevents Multi-Device Race Conditions)
create or replace function public.record_coaching_activity(p_user_id uuid, p_exam text default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_last_active text;
  v_today text;
  v_diff integer;
  v_current_streak integer;
  v_new_streak integer := 1;
begin
  v_today := to_char(now(), 'YYYY-MM-DD');

  select
    to_char(updated_at, 'YYYY-MM-DD'),
    coalesce(learning_streak, study_streak, streak_count, 1)
  into v_last_active, v_current_streak
  from public.coaching_profiles
  where user_id = p_user_id;

  if not found then
    v_new_streak := 1;
    insert into public.coaching_profiles (
      user_id, selected_exam, selected_exam_id, target_exam,
      learning_streak, study_streak, streak_count, updated_at
    ) values (
      p_user_id, p_exam, p_exam, p_exam,
      1, 1, 1, now()
    );
  else
    if v_last_active = v_today then
      v_new_streak := greatest(1, v_current_streak);
    else
      v_diff := (v_today::date - v_last_active::date);
      if v_diff = 1 then
        v_new_streak := v_current_streak + 1;
      else
        v_new_streak := 1;
      end if;
    end if;

    update public.coaching_profiles
    set
      learning_streak = v_new_streak,
      study_streak = v_new_streak,
      streak_count = v_new_streak,
      selected_exam = coalesce(p_exam, selected_exam),
      selected_exam_id = coalesce(p_exam, selected_exam_id),
      target_exam = coalesce(p_exam, target_exam),
      updated_at = now()
    where user_id = p_user_id;
  end if;

  return v_new_streak;
end;
$$;

grant execute on function public.record_coaching_activity(uuid, text) to authenticated;

-- Output confirmation
select 'Relicus High-Concurrency SQL Patch Applied Successfully' as status;
