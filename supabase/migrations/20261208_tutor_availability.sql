-- مواعيد المعلمين المتاحة: قالب أسبوعي (بتوقيت القاهرة) + أوقات "مشغول" من غير تفاصيل
alter table public.tutors add column if not exists availability_updated_at timestamptz;

create table if not exists public.tutor_availability (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = الأحد
  start_time time not null, end_time time not null check (end_time > start_time),
  created_at timestamptz not null default now());
create index if not exists tutor_availability_tutor on public.tutor_availability(tutor_id);

create table if not exists public.tutor_busy (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors(id) on delete cascade,
  starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at),
  created_at timestamptz not null default now());
create index if not exists tutor_busy_tutor on public.tutor_busy(tutor_id, starts_at);

alter table public.tutor_availability enable row level security;
alter table public.tutor_busy enable row level security;
drop policy if exists ta_own on public.tutor_availability;
create policy ta_own on public.tutor_availability for all using (tutor_id = public.my_tutor_id() or public.is_active_supervisor())
  with check (tutor_id = public.my_tutor_id() or public.is_active_supervisor());
drop policy if exists tb_own on public.tutor_busy;
create policy tb_own on public.tutor_busy for all using (tutor_id = public.my_tutor_id() or public.is_active_supervisor())
  with check (tutor_id = public.my_tutor_id() or public.is_active_supervisor());

-- المعلمة بتأكد إن مواعيدها لسه زي ما هي (أو بعد ما تعدّلها)
create or replace function public.tutor_availability_touch() returns void language sql security definer set search_path = public as $$
  update tutors set availability_updated_at = now() where id = public.my_tutor_id();
$$;

-- للإشراف: مين فاضي في ميعاد معين (بتوقيت القاهرة) ولمادة معينة
create or replace function public.tutors_free_at(p_at timestamptz, p_minutes int default 60, p_subject text default null)
returns table(tutor_id uuid, name text, subject_label text, whatsapp_group text, has_template boolean, updated_at timestamptz, matches_subject boolean)
language plpgsql stable security definer set search_path = public as $$
declare loc timestamp := p_at at time zone 'Africa/Cairo'; wd int := extract(dow from loc)::int;
        t0 time := loc::time; t1 time := (loc + make_interval(mins => p_minutes))::time; p_end timestamptz := p_at + make_interval(mins => p_minutes);
begin
  if not public.is_active_supervisor() then raise exception 'forbidden'; end if;
  return query
  select t.id, t.name, t.subject_label, t.whatsapp_group,
         exists (select 1 from tutor_availability a where a.tutor_id = t.id),
         t.availability_updated_at,
         (p_subject is null or p_subject = '' or exists (select 1 from tutor_subjects ts where ts.tutor_id = t.id and norm_ar(ts.subject) like '%' || norm_ar(p_subject) || '%')
            or norm_ar(coalesce(t.subject_label,'')) like '%' || norm_ar(p_subject) || '%')
  from tutors t
  where exists (select 1 from tutor_availability a where a.tutor_id = t.id and a.weekday = wd and a.start_time <= t0 and a.end_time >= t1)
    and not exists (select 1 from sessions s where s.tutor_id = t.id and s.status in ('scheduled','in_progress','done')
                    and s.scheduled_at < p_end and s.scheduled_at + make_interval(mins => coalesce(s.actual_minutes, s.duration_minutes, 60)) > p_at)
    and not exists (select 1 from tutor_busy b where b.tutor_id = t.id and b.starts_at < p_end and b.ends_at > p_at)
  order by 7 desc, t.name;
end $$;

-- (اتعدّلت بعدها) p_en = بالإنجليزي، وملخص للإشراف، وتاريخ آخر تحديث للمعلمة
drop function if exists public.tutors_free_at(timestamptz, int, text);
-- النسخة النهائية من tutors_free_at(p_at, p_minutes, p_subject, p_en) + tutors_availability_summary() + tutor_availability_updated(p_tutor)
-- متطبّقة على قاعدة البيانات بالـ migrations: tutors_free_at_en و tutor_availability_updated_rpc
