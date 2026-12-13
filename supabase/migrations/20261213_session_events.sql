-- سجل الحصة (session_events): كل حاجة بتحصل للحصة بتتسجل ومش بتتمسح — إنشاء، تغيير حالة، تأجيل، تغيير مدة/معلم، حذف، وتقارير المعلم.
-- الهدف: لو حصلت لخبطة بعدين (حصة اتلغت وطلع إنها اتعملت مثلاً) نرجع نعرف مين عمل إيه وإمتى.
create table if not exists public.session_events (
  id bigserial primary key,
  session_id uuid not null,            -- من غير FK عشان السجل يفضل حتى لو الحصة اتمسحت
  at timestamptz not null default now(),
  by_user uuid,
  by_name text,
  event text not null,                 -- created | request | status | moved | duration | tutor | deleted | report
  old_status text, new_status text,
  detail jsonb
);
create index if not exists session_events_sid on public.session_events(session_id, at);
alter table public.session_events enable row level security;
drop policy if exists se_read on public.session_events;
create policy se_read on public.session_events for select using (public.is_active_supervisor());

create or replace function public._who(u uuid) returns text language sql stable security definer set search_path to 'public' as $$
  select coalesce((select name from supervisors where id = u), (select name from tutors where user_id = u), case when u is null then 'النظام' end)
$$;

create or replace function public.trg_session_events() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); nm text := public._who(auth.uid());
begin
  if tg_op = 'INSERT' then
    insert into session_events(session_id, by_user, by_name, event, new_status, detail)
    values (new.id, coalesce(u, new.created_by), public._who(coalesce(u, new.created_by)), 'created', new.status::text,
      jsonb_build_object('at', new.scheduled_at, 'min', new.duration_minutes, 'tutor', new.tutor_id, 'note', new.notes));
    return new;
  elsif tg_op = 'DELETE' then
    insert into session_events(session_id, by_user, by_name, event, old_status, detail)
    values (old.id, u, nm, 'deleted', old.status::text, jsonb_build_object('at', old.scheduled_at, 'min', old.duration_minutes, 'tutor', old.tutor_id, 'student', old.student_id, 'note', old.notes));
    return old;
  end if;
  if new.status is distinct from old.status then
    insert into session_events(session_id, by_user, by_name, event, old_status, new_status, detail)
    values (new.id, u, nm, 'status', old.status::text, new.status::text,
      jsonb_strip_nulls(jsonb_build_object('reason', new.cancel_reason, 'note', new.cancel_note, 'actual', new.actual_minutes,
        'prev_reason', case when new.status::text = 'scheduled' then old.cancel_reason end, 'prev_note', case when new.status::text = 'scheduled' then old.cancel_note end)));
  end if;
  if new.scheduled_at is distinct from old.scheduled_at then
    insert into session_events(session_id, by_user, by_name, event, detail) values (new.id, u, nm, 'moved', jsonb_build_object('from', old.scheduled_at, 'to', new.scheduled_at));
  end if;
  if new.duration_minutes is distinct from old.duration_minutes or (new.actual_minutes is distinct from old.actual_minutes and new.status = old.status) then
    insert into session_events(session_id, by_user, by_name, event, detail) values (new.id, u, nm, 'duration',
      jsonb_strip_nulls(jsonb_build_object('from', old.duration_minutes, 'to', new.duration_minutes, 'actual_from', old.actual_minutes, 'actual_to', new.actual_minutes)));
  end if;
  if new.tutor_id is distinct from old.tutor_id then
    insert into session_events(session_id, by_user, by_name, event, detail) values (new.id, u, nm, 'tutor', jsonb_build_object('from', old.tutor_id, 'to', new.tutor_id));
  end if;
  return new;
end $$;
drop trigger if exists trg_session_events on public.sessions;
create trigger trg_session_events after insert or update or delete on public.sessions for each row execute function public.trg_session_events();

create or replace function public.trg_report_events() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'UPDATE' and new.attended is not distinct from old.attended and new.minutes is not distinct from old.minutes
     and new.tutor_note is not distinct from old.tutor_note and new.absent_ids is not distinct from old.absent_ids then return new; end if;
  insert into session_events(session_id, by_user, by_name, event, detail)
  values (new.session_id, auth.uid(), coalesce((select name from tutors where id = new.tutor_id), public._who(auth.uid())), 'report',
    jsonb_strip_nulls(jsonb_build_object('attended', new.attended, 'minutes', new.minutes, 'note', new.tutor_note, 'edit', tg_op = 'UPDATE')));
  return new;
end $$;
drop trigger if exists trg_report_events on public.session_reports;
create trigger trg_report_events after insert or update on public.session_reports for each row execute function public.trg_report_events();

-- backfill من البيانات الموجودة
insert into session_events(session_id, at, by_name, event, detail)
select r.session_id, r.created_at, t.name, 'report', jsonb_strip_nulls(jsonb_build_object('attended', r.attended, 'minutes', r.minutes, 'note', r.tutor_note))
from session_reports r left join tutors t on t.id = r.tutor_id;
insert into session_events(session_id, at, by_user, by_name, event, detail)
select s.id, coalesce(s.created_at, s.scheduled_at), s.created_by, public._who(s.created_by), 'created',
  jsonb_build_object('at', s.scheduled_at, 'min', s.duration_minutes, 'tutor', s.tutor_id, 'note', s.notes, 'backfill', true)
from sessions s;
insert into session_events(session_id, at, by_user, by_name, event, new_status, detail)
select s.id, s.cancelled_at, s.cancelled_by_user, public._who(s.cancelled_by_user), 'status', s.status::text,
  jsonb_strip_nulls(jsonb_build_object('reason', s.cancel_reason, 'note', s.cancel_note, 'backfill', true))
from sessions s where s.cancelled_at is not null;
insert into session_events(session_id, at, by_name, event, detail)
select s.id, tr.created_at, t.name, 'request', jsonb_build_object('reason', tr.reason, 'approved_at', tr.decided_at, 'approved_by', public._who(tr.decided_by))
from tutor_requests tr join tutors t on t.id = tr.tutor_id
join sessions s on s.tutor_id = tr.tutor_id and s.notes like 'بطلب %' || tr.reason || '%'
  and s.created_at between tr.decided_at - interval '1 minute' and tr.decided_at + interval '1 minute'
where tr.kind = 'add_session' and tr.status = 'approved';

-- report_auto_cancel: المعلم يقول في التقرير "ماتعملتش" → الحصة تتلغي لوحدها (ملغاة من المعلم، مش متحاسبة).
-- لو صحّح التقرير لـ"اتعملت" → ترجع مجدولة (لو كانت اتلغت تلقائي بس). كله بيتسجل في session_events.
-- (الدالة trg_report_auto_cancel متطبقة على القاعدة؛ التريجر اسمه trg_report_z_auto_cancel عشان يشتغل بعد تسجيل التقرير في السجل)
