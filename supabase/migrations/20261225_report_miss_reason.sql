-- الحصة ماتعملتش: المعلم بيقول مين لغى وليه.
-- كلام المعلم بيفضل محفوظ في session_reports زي ما كتبه، والتسجيل النهائي في sessions (الإدارة تقدر تغيّره من غير ما كلام المعلم يضيع).
begin;
alter table public.session_reports
  add column if not exists miss_by text check (miss_by in ('student','tutor','academy')),
  add column if not exists miss_reason text,
  add column if not exists miss_other text;

create or replace function public._miss_status(p_by text) returns text language sql immutable set search_path to 'public' as
$$ select case p_by when 'tutor' then 'cancelled_by_tutor' when 'academy' then 'cancelled_by_academy' else 'cancelled_by_student' end $$;
create or replace function public._miss_reason(p_by text, p_reason text) returns text language sql immutable set search_path to 'public' as
$$ select coalesce(p_reason, case p_by when 'tutor' then 'أخرى' when 'academy' then 'بلاغ من الإدارة' else 'لم يحضر' end) $$;

create or replace function public.trg_report_auto_cancel() returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  old_rsn constant text := 'تلقائي: المعلم قال في التقرير إنها ماتعملتش'; -- الحصص اللي اتلغت قبل 25/12/2026
  mark constant text := 'تلقائي من تقرير المعلم';
  nt text := mark || coalesce(': «' || nullif(concat_ws(' — ', new.miss_other, new.tutor_note), '') || '»', '');
begin
  if new.attended = false and (tg_op = 'INSERT' or old.attended is distinct from false) then
    update sessions s set status = _miss_status(new.miss_by)::session_status, cancel_reason = _miss_reason(new.miss_by, new.miss_reason),
      cancel_note = nt, cancelled_at = now(), cancelled_by_user = auth.uid(), cancel_scope = 'once'
    where s.status in ('scheduled', 'in_progress')
      and (s.id = new.session_id or (new.group_key is not null and s.group_key = new.group_key));
  elsif tg_op = 'UPDATE' and old.attended = false and (new.attended = true
      or (new.miss_by, new.miss_reason, new.miss_other, new.tutor_note) is distinct from (old.miss_by, old.miss_reason, old.miss_other, old.tutor_note)) then
    -- المعلم عدّل التقرير: نغيّر الحصة بس لو لسه زي ما التقرير سجلها (لو الإدارة غيّرتها، تسجيل الإدارة هو اللي يمشي)
    update sessions s set
      status = case when new.attended then 'scheduled' else _miss_status(new.miss_by) end::session_status,
      cancel_reason = case when not new.attended then _miss_reason(new.miss_by, new.miss_reason) end,
      cancel_note = case when not new.attended then nt end,
      cancelled_at = case when not new.attended then s.cancelled_at end,
      cancelled_by_user = case when not new.attended then s.cancelled_by_user end,
      cancel_scope = case when not new.attended then s.cancel_scope end
    where ((s.status = 'cancelled_by_tutor' and s.cancel_reason = old_rsn)
        or (s.status::text = _miss_status(old.miss_by) and s.cancel_reason = _miss_reason(old.miss_by, old.miss_reason) and s.cancel_note like mark || '%'))
      and (s.id = new.session_id or (new.group_key is not null and s.group_key = new.group_key));
  end if;
  return new;
end $function$;

-- النسخة القديمة من التطبيق بتبعت 8 قيم بس → الجداد اختياريين
drop function public.tutor_report_submit(uuid, boolean, uuid[], integer, text, text, text, text);
create function public.tutor_report_submit(p_session uuid, p_attended boolean, p_absent uuid[], p_minutes integer, p_topics text, p_homework text, p_level text, p_note text,
  p_miss_by text default null, p_miss_reason text default null, p_miss_other text default null)
 returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare tid uuid := public.my_tutor_id(); s public.sessions; rep uuid; rid uuid; old public.session_reports;
  mb text; mr text; mo text;
begin
  if tid is null then raise exception 'not a tutor'; end if;
  select * into s from public.sessions where id = p_session and tutor_id = tid;
  if s.id is null then raise exception 'session not found'; end if;
  if s.scheduled_at > now() + interval '15 minutes' then raise exception 'not started'; end if;
  if s.scheduled_at < now() - interval '10 days' then raise exception 'too old'; end if;
  if p_attended and (p_minutes is null or p_minutes < 5 or p_minutes > 720) then raise exception 'bad duration'; end if;
  if p_attended is false and p_miss_by is not null then
    mb := p_miss_by; mr := nullif(trim(p_miss_reason), ''); mo := nullif(left(trim(p_miss_other), 200), '');
    -- السبب بيظهر لولي الأمر، فلازم يكون من القايمة. الكلام الحر بيروح للإشراف بس
    if not coalesce(case mb
      when 'student' then mr in ('لم يحضر','إلغاء من الأسرة','مرض','سفر','امتحانات / ضغط مذاكرة','مشكلة إنترنت / تقنية','أخرى')
      when 'tutor' then mr in ('ظرف طارئ','مرض','تعارض مواعيد','مشكلة إنترنت / كهرباء','أخرى')
      when 'academy' then mr = 'بلاغ من الإدارة' end, false) then raise exception 'bad miss reason'; end if;
    if mr = 'أخرى' and mo is null then raise exception 'miss other required'; end if;
    if mr <> 'أخرى' then mo := null; end if;
  end if;
  rep := s.id;
  if s.group_key is not null then
    select id into rep from public.sessions where group_key = s.group_key order by id::text limit 1;
  end if;
  select * into old from public.session_reports where session_id = rep;
  if old.sent_at is not null then raise exception 'already sent'; end if;
  -- الإدارة سجلت الإلغاء بنفسها أو غيّرته → التقرير مايتعدلش بعدها
  if s.status::text like 'cancelled%' and coalesce(s.cancel_reason, '') <> 'تلقائي: المعلم قال في التقرير إنها ماتعملتش'
     and (old.id is null or old.attended or s.status::text <> _miss_status(old.miss_by) or coalesce(s.cancel_note, '') not like 'تلقائي من تقرير المعلم%') 
     and s.group_key is null then raise exception 'already cancelled'; end if;
  insert into public.session_reports (session_id, group_key, tutor_id, attended, absent_ids, minutes, topics, homework, level, tutor_note, miss_by, miss_reason, miss_other)
  values (rep, s.group_key, tid, coalesce(p_attended, true), coalesce(p_absent, '{}'), case when p_attended then p_minutes end,
          nullif(trim(p_topics), ''), nullif(trim(p_homework), ''), nullif(p_level, ''), nullif(trim(p_note), ''), mb, mr, mo)
  on conflict (session_id) do update set attended = excluded.attended, absent_ids = excluded.absent_ids, minutes = excluded.minutes,
    topics = excluded.topics, homework = excluded.homework, level = excluded.level, tutor_note = excluded.tutor_note,
    miss_by = excluded.miss_by, miss_reason = excluded.miss_reason, miss_other = excluded.miss_other, updated_at = now()
  returning id into rid;
  return rid;
end $function$;
revoke all on function public.tutor_report_submit(uuid, boolean, uuid[], integer, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.tutor_report_submit(uuid, boolean, uuid[], integer, text, text, text, text, text, text, text) to authenticated, service_role;

drop function public.tutor_reports_mine(timestamptz, timestamptz);
create function public.tutor_reports_mine(p_from timestamptz, p_to timestamptz)
 returns table(session_id uuid, group_key uuid, attended boolean, absent_ids uuid[], minutes integer, topics text, homework text, level text, tutor_note text, sent_at timestamptz, updated_at timestamptz,
   miss_by text, miss_reason text, miss_other text)
 language sql stable security definer set search_path to 'public' as $function$
  select r.session_id, r.group_key, r.attended, r.absent_ids, r.minutes, r.topics, r.homework, r.level, r.tutor_note, r.sent_at, r.updated_at, r.miss_by, r.miss_reason, r.miss_other
  from public.session_reports r join public.sessions s on s.id = r.session_id
  where r.tutor_id = public.my_tutor_id() and s.scheduled_at >= p_from and s.scheduled_at < p_to
$function$;
revoke all on function public.tutor_reports_mine(timestamptz, timestamptz) from public, anon;
grant execute on function public.tutor_reports_mine(timestamptz, timestamptz) to authenticated, service_role;

-- سجل الحصة: نكتب المعلم قال مين وليه
create or replace function public.trg_report_events() returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if tg_op = 'UPDATE' and new.attended is not distinct from old.attended and new.minutes is not distinct from old.minutes
     and new.tutor_note is not distinct from old.tutor_note and new.absent_ids is not distinct from old.absent_ids
     and (new.miss_by, new.miss_reason, new.miss_other) is not distinct from (old.miss_by, old.miss_reason, old.miss_other) then return new; end if;
  insert into session_events(session_id, by_user, by_name, event, detail)
  values (new.session_id, auth.uid(), coalesce((select name from tutors where id = new.tutor_id), public._who(auth.uid())), 'report',
    jsonb_strip_nulls(jsonb_build_object('attended', new.attended, 'minutes', new.minutes, 'note', new.tutor_note, 'edit', tg_op = 'UPDATE',
      'miss_by', new.miss_by, 'miss_reason', new.miss_reason, 'miss_other', new.miss_other)));
  return new;
end $function$;
commit;
