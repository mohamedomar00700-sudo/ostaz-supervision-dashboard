-- تذكيرات الطلبات: المعلمة تفكّر الإشراف بطلب مستني (مرة كل 24 ساعة) أو تسحبه،
-- والإشراف يفكّر المعلمة بحاجة (يظهرلها كارت + إشعار، ونشوف إنها شافته)،
-- وملخص يومي للإشراف بالطلبات اللي مستنية أكتر من 3 أيام.

alter table public.tutor_requests add column if not exists nudged_at timestamptz;
alter table public.tutor_requests add column if not exists nudge_count int not null default 0;
alter table public.tutor_requests drop constraint if exists tutor_requests_status_check;
alter table public.tutor_requests add constraint tutor_requests_status_check check (status in ('pending','approved','rejected','withdrawn'));

drop function if exists public.tutor_requests_mine();
create function public.tutor_requests_mine()
returns table(id uuid, kind text, status text, session_id uuid, student_name text, session_at timestamptz, proposed_at timestamptz, proposed_minutes int, reason text, decision_note text, created_at timestamptz, decided_at timestamptz, nudged_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.kind, r.status, r.session_id, coalesce(st.name, case when r.kind = 'new_student' then r.old_value else r.new_value end), s.scheduled_at, r.proposed_at, r.proposed_minutes, r.reason, r.decision_note, r.created_at, r.decided_at, r.nudged_at
  from public.tutor_requests r left join public.students st on st.id = r.student_id left join public.sessions s on s.id = r.session_id
  where r.tutor_id = public.my_tutor_id() and r.created_at > now() - interval '45 days'
  order by r.created_at desc limit 40
$$;
grant execute on function public.tutor_requests_mine() to authenticated;

create or replace function public.tutor_request_nudge(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare r public.tutor_requests;
begin
  select * into r from tutor_requests where id = p_id and tutor_id = public.my_tutor_id();
  if not found then raise exception 'الطلب مش موجود'; end if;
  if r.status <> 'pending' then raise exception 'الطلب ده اتردّ عليه خلاص'; end if;
  if now() - greatest(r.created_at, coalesce(r.nudged_at, r.created_at)) < interval '24 hours' then
    raise exception 'تقدري تفكّري الإشراف بعد ما يعدّي يوم على الطلب أو على آخر تذكير'; end if;
  update tutor_requests set nudged_at = now(), nudge_count = nudge_count + 1 where id = p_id;
  perform net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/request-nudges',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_secrets where key='cron_secret')),
    body := jsonb_build_object('action','tutor_request_nudge','id',p_id), timeout_milliseconds := 15000);
  return now();
end $$;
grant execute on function public.tutor_request_nudge(uuid) to authenticated;

create or replace function public.tutor_request_withdraw(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tutor_requests set status = 'withdrawn', decided_at = now(), decision_note = 'المعلمة سحبت الطلب'
  where id = p_id and tutor_id = public.my_tutor_id() and status = 'pending';
  if not found then raise exception 'الطلب مش موجود أو اتردّ عليه خلاص'; end if;
end $$;
grant execute on function public.tutor_request_withdraw(uuid) to authenticated;

-- سحب الطلب مش محتاج إشعار للمعلمة
create or replace function public.trg_tutor_request_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if NEW.status = 'withdrawn' then return null; end if;
  if TG_OP = 'INSERT' or (TG_OP = 'UPDATE' and OLD.status is distinct from NEW.status) then
    perform net.http_post(
      url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/session-alerts',
      headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from public.app_secrets where key='cron_secret')),
      body := jsonb_build_object('action', case when TG_OP = 'INSERT' and NEW.status = 'pending' then 'tutor_request' else 'tutor_request_decided' end, 'id', NEW.id),
      timeout_milliseconds := 15000);
  end if;
  return null;
end $$;

-- تذكير من الإشراف للمعلمة
create table if not exists public.tutor_nudges (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  request_id uuid references public.tutor_requests(id) on delete set null,
  message text not null check (length(message) between 2 and 600),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists tutor_nudges_tutor_idx on public.tutor_nudges(tutor_id, created_at desc);
alter table public.tutor_nudges enable row level security;
drop policy if exists tn_sup on public.tutor_nudges;
create policy tn_sup on public.tutor_nudges for all using (public.is_active_supervisor()) with check (public.is_active_supervisor());

create or replace function public.tutor_nudges_mine()
returns table(id uuid, session_id uuid, message text, created_at timestamptz, session_at timestamptz, student_name text)
language sql stable security definer set search_path = public as $$
  select n.id, n.session_id, n.message, n.created_at, s.scheduled_at, coalesce(s.group_name, st.name)
  from tutor_nudges n left join sessions s on s.id = n.session_id left join students st on st.id = s.student_id
  where n.tutor_id = public.my_tutor_id() and n.seen_at is null and n.created_at > now() - interval '14 days'
  order by n.created_at desc limit 5
$$;
grant execute on function public.tutor_nudges_mine() to authenticated;

create or replace function public.tutor_nudge_seen(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update tutor_nudges set seen_at = now() where id = p_id and tutor_id = public.my_tutor_id() and seen_at is null
$$;
grant execute on function public.tutor_nudge_seen(uuid) to authenticated;

create or replace function public.trg_tutor_nudge_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/request-nudges',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_secrets where key='cron_secret')),
    body := jsonb_build_object('action','tutor_nudge','id',NEW.id), timeout_milliseconds := 15000);
  return null;
end $$;
drop trigger if exists trg_tutor_nudge_push on public.tutor_nudges;
create trigger trg_tutor_nudge_push after insert on public.tutor_nudges for each row execute function public.trg_tutor_nudge_push();

-- ملخص يومي (9:40 الصبح بتوقيت القاهرة) بالطلبات اللي مستنية أكتر من 3 أيام
select cron.unschedule('stale-requests-daily') where exists (select 1 from cron.job where jobname = 'stale-requests-daily');
select cron.schedule('stale-requests-daily', '40 7 * * *', $c$
  select net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/request-nudges',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from public.app_secrets where key='cron_secret')),
    body := jsonb_build_object('action','stale_requests'), timeout_milliseconds := 15000)
$c$);
