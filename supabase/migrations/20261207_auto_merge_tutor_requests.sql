-- طلبات المعلمين (إضافة حصة / طالب جديد) بتتقفل لوحدها لو الحصة متسجلة أصلاً من جدول الإشراف
create or replace function public.norm_ar(t text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(coalesce(t,'')), 'أإآةىـ', 'اااهي'), '\s+|\(.*\)', '', 'g')
$$;

create or replace function public.req_match_session(p_tutor uuid, p_student uuid, p_name text, p_at timestamptz)
returns table(session_id uuid, student_id uuid) language sql stable security definer set search_path = public as $$
  select s.id, s.student_id from sessions s join students st on st.id = s.student_id
   where s.tutor_id = p_tutor
     and s.status in ('done','scheduled','in_progress')
     and (s.scheduled_at at time zone 'Africa/Cairo')::date = (p_at at time zone 'Africa/Cairo')::date
     and (case when p_student is not null then s.student_id = p_student
               else norm_ar(st.name) = norm_ar(p_name) or norm_ar(st.name) like norm_ar(p_name) || '%' end)
     and not exists (select 1 from tutor_requests r where r.session_id = s.id and r.status = 'approved')
   order by abs(extract(epoch from s.scheduled_at - p_at)) limit 1
$$;

-- 1) الطلب جه والحصة موجودة
create or replace function public.trg_req_auto_merge() returns trigger language plpgsql security definer set search_path = public as $$
declare m record; n int;
begin
  if new.status <> 'pending' or new.kind not in ('add_session','new_student') or new.proposed_at is null then return new; end if;
  if new.kind = 'new_student' and new.student_id is null then
    -- لازم يبقى فيه طالب واحد بس بالاسم ده مع المعلمة في اليوم ده
    select count(distinct s.student_id) into n from sessions s join students st on st.id=s.student_id
     where s.tutor_id=new.tutor_id and s.status in ('done','scheduled','in_progress')
       and (s.scheduled_at at time zone 'Africa/Cairo')::date=(new.proposed_at at time zone 'Africa/Cairo')::date
       and (norm_ar(st.name)=norm_ar(new.old_value) or norm_ar(st.name) like norm_ar(new.old_value)||'%');
    if n <> 1 then return new; end if;
  end if;
  select * into m from req_match_session(new.tutor_id, new.student_id, new.old_value, new.proposed_at);
  if m.session_id is null then return new; end if;
  new.status := 'approved'; new.session_id := m.session_id; new.student_id := coalesce(new.student_id, m.student_id);
  new.decided_at := now(); new.decision_note := 'اتقفل تلقائياً: الحصة متسجلة أصلاً من جدول الإشراف';
  return new;
end $$;
drop trigger if exists trg_req_auto_merge on public.tutor_requests;
create trigger trg_req_auto_merge before insert on public.tutor_requests for each row execute function public.trg_req_auto_merge();

-- 2) الحصة اتسجلت بعد الطلب
create or replace function public.trg_session_merge_requests() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; n int; sname text;
begin
  if new.status not in ('done','scheduled','in_progress') then return null; end if;
  if exists (select 1 from tutor_requests x where x.session_id = new.id and x.status='approved') then return null; end if;
  select name into sname from students where id = new.student_id;
  for r in select * from tutor_requests q where q.status='pending' and q.tutor_id=new.tutor_id and q.kind in ('add_session','new_student')
             and q.proposed_at is not null and (q.proposed_at at time zone 'Africa/Cairo')::date=(new.scheduled_at at time zone 'Africa/Cairo')::date
             and (q.student_id = new.student_id or (q.student_id is null and q.kind='new_student' and (norm_ar(sname)=norm_ar(q.old_value) or norm_ar(sname) like norm_ar(q.old_value)||'%')))
           order by abs(extract(epoch from q.proposed_at - new.scheduled_at)) limit 1 loop
    update tutor_requests set status='approved', session_id=new.id, student_id=coalesce(student_id,new.student_id), decided_at=now(),
      decision_note='اتقفل تلقائياً: الحصة اتسجلت من جدول الإشراف' where id=r.id;
  end loop;
  return null;
end $$;
drop trigger if exists trg_session_merge_requests on public.sessions;
create trigger trg_session_merge_requests after insert on public.sessions for each row execute function public.trg_session_merge_requests();

-- 3) الطلب اللي اتقفل تلقائياً وقت إدخاله يبعت للمعلمة إشعار "اتوافق" مش "طلب جديد" للمشرفين
create or replace function public.trg_tutor_request_notify() returns trigger language plpgsql security definer set search_path = public as $$
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    PERFORM net.http_post(
      url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/session-alerts',
      headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(SELECT value FROM public.app_secrets WHERE key='cron_secret')),
      body := jsonb_build_object('action', CASE WHEN TG_OP = 'INSERT' AND NEW.status = 'pending' THEN 'tutor_request' ELSE 'tutor_request_decided' END, 'id', NEW.id),
      timeout_milliseconds := 15000);
  END IF;
  RETURN NULL;
END $$;
