-- «طلابي» عند المعلم = الطلاب الحاليين بس
-- student_subjects.ended_at: المشرف يقفل خطة (⏸ في فورم الطالب) → الطالب يختفي من عند المعلم
-- tutor_students(): خطة مش مقفولة + (حصة معاه آخر 30 يوم أو جاية، أو خطة جديدة لسه مابدأتش) + طلاب من غير خطة ليهم حصة آخر 30 يوم
-- trg_plan_reopen: أي حصة جديدة لنفس الطالب والمعلم بتفتح الخطة تاني
-- tutor_session_add: المعلم يسجّل حصص لطلاب «طلابي» بس (ولو من غير خطة → بسعر آخر حصة)
-- (اتنفذ على السيرفر عن طريق apply_migration/execute_sql — النسخة النهائية من tutor_students:)
alter table public.student_subjects add column if not exists ended_at timestamptz;
create or replace function public.tutor_students() returns table(student_id uuid, student_name text, grade text, subject text, meeting_link text, rate numeric, weekly integer)
language sql stable security definer set search_path = public as $$
  select * from (
    SELECT ss.student_id, st.name, st.grade_level || CASE WHEN public.is_en_lesson(st.curriculum::text, st.grade_level, ss.subject) THEN ' · EN' ELSE '' END,
      ss.subject, ss.meeting_link, coalesce(ss.tutor_rate_egp, t.default_rate_egp), ss.weekly_sessions
    FROM public.student_subjects ss JOIN public.students st ON st.id = ss.student_id JOIN public.tutors t ON t.id = ss.tutor_id
    WHERE ss.tutor_id = public.my_tutor_id() and ss.ended_at is null
      and ( (ss.created_at > now() - interval '30 days' and not exists (select 1 from sessions s0 where s0.student_id = ss.student_id and s0.tutor_id = ss.tutor_id and s0.status = 'done'))
         or exists (select 1 from sessions s where s.student_id = ss.student_id and s.tutor_id = ss.tutor_id
            and s.status::text not like 'cancelled%' and s.scheduled_at > now() - interval '30 days') )
    UNION ALL
    SELECT x.student_id, st.name, st.grade_level || CASE WHEN public.is_en_lesson(st.curriculum::text, st.grade_level, x.subject) THEN ' · EN' ELSE '' END,
      x.subject, x.meeting_link, x.tutor_cost_egp, null::int
    FROM (select distinct on (s.student_id, coalesce(s.subject, '')) s.student_id, s.subject, s.meeting_link, s.tutor_cost_egp
          from sessions s where s.tutor_id = public.my_tutor_id() and s.status::text not like 'cancelled%' and s.kind::text <> 'trial'
            and s.scheduled_at > now() - interval '30 days'
            and not exists (select 1 from student_subjects p where p.student_id = s.student_id and p.tutor_id = s.tutor_id)
          order by s.student_id, coalesce(s.subject, ''), s.scheduled_at desc) x
    JOIN public.students st ON st.id = x.student_id
  ) r order by 2;
$$;
create or replace function public.trg_plan_reopen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if NEW.status in ('scheduled','in_progress','done') then
    update student_subjects set ended_at = null where student_id = NEW.student_id and tutor_id = NEW.tutor_id and ended_at is not null and ended_at < NEW.created_at;
  end if;
  return null;
end $$;
drop trigger if exists trg_plan_reopen on public.sessions;
create trigger trg_plan_reopen after insert on public.sessions for each row execute function public.trg_plan_reopen();
