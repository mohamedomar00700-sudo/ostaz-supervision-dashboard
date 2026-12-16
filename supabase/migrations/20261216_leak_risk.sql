-- 🕵️ إشارات تسرّب محتمل (للأدمن بس): leak_reviews (حكم المراجعة) + leak_risk()
-- الطالب وقف/قلّ مع معلم + محدش كمّل نفس المادة مع معلم تاني + (ساعات المعلم كله قلّت / الأسرة كانت مبسوطة / الأسرة وقفت كلها)
-- الإخوات مع نفس المعلم = إشارة واحدة. score >= 4 بس. "عادي" بيخفيها 45 يوم، "مراقبة" 14 يوم، وأي حصة جديدة بتلغيها.
create table if not exists public.leak_reviews (
  student_id uuid not null references public.students(id) on delete cascade,
  tutor_id uuid not null references public.tutors(id) on delete cascade,
  reviewed_at timestamptz not null default now(),
  reviewed_by uuid,
  verdict text not null default 'ok' check (verdict in ('ok','watch','leak')),
  note text,
  primary key (student_id, tutor_id)
);
alter table public.leak_reviews enable row level security;
drop policy if exists leak_admin on public.leak_reviews;
create policy leak_admin on public.leak_reviews for all to authenticated using (public.is_admin()) with check (public.is_admin());

CREATE OR REPLACE FUNCTION public.leak_risk()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
with pair as (
  select s.student_id, s.tutor_id,
    count(*) filter (where s.status = 'done' and s.scheduled_at >= now() - interval '63 days' and s.scheduled_at < now() - interval '21 days') / 6.0 as base_wk,
    count(*) filter (where s.status = 'done' and s.scheduled_at >= now() - interval '21 days') / 3.0 as recent_wk,
    count(*) filter (where s.status in ('scheduled','in_progress') and s.scheduled_at >= now()) as upcoming,
    max(s.scheduled_at) filter (where s.status = 'done') as last_done,
    (array_agg(coalesce(s.cancel_reason::text, '') || case when s.cancel_note is not null then ' — ' || s.cancel_note else '' end order by s.scheduled_at desc) filter (where s.status::text like 'cancelled%' and s.scheduled_at >= now() - interval '30 days'))[1] as last_cancel
  from sessions s where s.scheduled_at >= now() - interval '63 days' and s.kind::text is distinct from 'trial'
  group by 1, 2
),
tut as (
  select tutor_id,
    sum(coalesce(actual_minutes, duration_minutes, 60)) filter (where scheduled_at >= now() - interval '63 days' and scheduled_at < now() - interval '21 days') / 60.0 / 6 as base_h,
    sum(coalesce(actual_minutes, duration_minutes, 60)) filter (where scheduled_at >= now() - interval '21 days') / 60.0 / 3 as recent_h
  from sessions where status = 'done' and scheduled_at >= now() - interval '63 days' group by 1
),
fam as (
  select st.family_id, count(*) filter (where s.scheduled_at < now() and s.status = 'done') + count(*) filter (where s.scheduled_at >= now() and s.status = 'scheduled') as active_n
  from sessions s join students st on st.id = s.student_id where s.scheduled_at >= now() - interval '14 days' group by 1
),
c as (
  select p.*, st.name as student, st.family_id, f.name as family, t.name as tutor,
    coalesce(tu.base_h, 0) as tutor_base_h, coalesce(tu.recent_h, 0) as tutor_recent_h,
    coalesce(fm.active_n, 0) as fam_active,
    exists (select 1 from report_thanks r where r.family_id = st.family_id and r.tutor_id = p.tutor_id) as thanked,
    (select count(*) from session_reports r join sessions x on x.id = r.session_id where x.student_id = p.student_id and x.tutor_id = p.tutor_id and r.level::text in ('excellent','good')) as good_reports,
    lr.reviewed_at, lr.verdict, lr.note as review_note
  from pair p join students st on st.id = p.student_id join families f on f.id = st.family_id join tutors t on t.id = p.tutor_id
  left join tut tu on tu.tutor_id = p.tutor_id left join fam fm on fm.family_id = st.family_id
  left join leak_reviews lr on lr.student_id = p.student_id and lr.tutor_id = p.tutor_id
  where p.base_wk >= 0.65 and p.upcoming = 0 and p.recent_wk <= p.base_wk * 0.5
)
select case when not public.is_admin() then null else coalesce(json_agg(x order by x.score desc, x.last_done), '[]') end from (
  select c.student_id, c.tutor_id, c.student, c.family, c.family_id, c.tutor, round(c.base_wk::numeric, 1) as base_wk, round(c.recent_wk::numeric, 1) as recent_wk,
    c.last_done, (now()::date - (c.last_done at time zone 'Africa/Cairo')::date) as days, c.last_cancel, c.thanked, c.good_reports, c.fam_active,
    round(c.tutor_base_h::numeric, 1) as tutor_base_h, round(c.tutor_recent_h::numeric, 1) as tutor_recent_h,
    c.reviewed_at, c.verdict, c.review_note,
    ( 2 + case when c.recent_wk = 0 then 1 else 0 end
        + case when c.tutor_base_h > 0 and c.tutor_recent_h <= c.tutor_base_h * 0.7 then 2 else 0 end
        + case when c.thanked or c.good_reports >= 2 then 1 else 0 end
        + case when c.fam_active = 0 then 1 else 0 end
        - case when coalesce(c.last_cancel, '') ilike any (array['%سفر%','%امتحان%','%اجاز%','%إجاز%','%مرض%','%عيان%','%ظروف%']) then 1 else 0 end ) as score,
    array_remove(array[
      case when c.recent_wk = 0 then 'الحصص وقفت خالص' else 'الحصص قلّت للنص أو أقل' end,
      case when c.tutor_base_h > 0 and c.tutor_recent_h <= c.tutor_base_h * 0.7 then format('ساعات المعلم كله قلّت كمان (%s ← %s ساعة/أسبوع)', round(c.tutor_base_h::numeric, 1), round(c.tutor_recent_h::numeric, 1)) end,
      case when c.thanked or c.good_reports >= 2 then 'الأسرة كانت مبسوطة (شكر/تقارير كويسة)' end,
      case when c.fam_active = 0 then 'الأسرة وقفت مع الأكاديمية كلها' else 'الأسرة لسه شغالة مع معلمين تانيين' end,
      case when coalesce(c.last_cancel, '') <> '' then 'آخر إلغاء: ' || c.last_cancel end
    ], null) as reasons
  from c where c.reviewed_at is null or c.reviewed_at < c.last_done or (c.verdict = 'watch' and c.reviewed_at < now() - interval '14 days') or (c.verdict = 'ok' and c.reviewed_at < now() - interval '30 days')
) x;
$function$;
