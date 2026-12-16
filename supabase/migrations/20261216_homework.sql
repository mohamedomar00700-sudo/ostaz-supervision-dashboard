-- 📸 الواجب على التطبيق: الطالب يرفع صورة الحل، المعلم يصحح، ولي الأمر يشوف الحالة
create table if not exists public.homework_submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions(id) on delete cascade, -- حصة الطالب اللي اتدّى فيها الواجب
  student_id uuid not null references public.students(id) on delete cascade,
  tutor_id uuid references public.tutors(id) on delete set null,
  files text[] not null default '{}',
  note text,
  status text not null default 'open' check (status in ('open','submitted','ok','redo')),
  tutor_note text,
  via text not null default 'student' check (via in ('student','supervisor')),
  upload_until timestamptz,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists homework_submissions_tutor_idx on public.homework_submissions(tutor_id, status);
create index if not exists homework_submissions_student_idx on public.homework_submissions(student_id);
alter table public.homework_submissions enable row level security;
drop policy if exists hw_sup_all on public.homework_submissions;
create policy hw_sup_all on public.homework_submissions for all to authenticated using (public.is_active_supervisor()) with check (public.is_active_supervisor());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homework', 'homework', false, 8388608, array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- الرفع مسموح بس جوّه فولدر تسليم مفتوح (نص ساعة من student_hw_start)
create or replace function public._hw_upload_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from homework_submissions h
    where split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$'
      and h.id = split_part(p_name, '/', 1)::uuid and h.upload_until > now());
$$;
grant execute on function public._hw_upload_ok(text) to anon, authenticated;

drop policy if exists hw_upload on storage.objects;
create policy hw_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'homework' and (public._hw_upload_ok(name) or public.is_active_supervisor()));
drop policy if exists hw_read on storage.objects;
create policy hw_read on storage.objects for select to authenticated
  using (bucket_id = 'homework' and (public.is_active_supervisor() or exists (
    select 1 from public.homework_submissions h where split_part(name, '/', 1) = h.id::text and h.tutor_id = public.my_tutor_id())));
drop policy if exists hw_sup_delete on storage.objects;
create policy hw_sup_delete on storage.objects for delete to authenticated using (bucket_id = 'homework' and public.is_active_supervisor());

-- واجبات الطالب: آخر حصص فيها واجب (التقرير اتنشر للأسرة)
create or replace function public._hw_for(p_sid uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.scheduled_at desc), '[]') from (
    select s.id as session_id, s.scheduled_at, s.subject, public.tutor_public_name(t.name) as tutor_name, r.homework,
      h.id as sub_id, coalesce(h.status, 'none') as status, coalesce(cardinality(h.files), 0) as n_files, h.tutor_note, h.submitted_at, h.reviewed_at, h.via,
      exists (select 1 from sessions n where n.student_id = s.student_id and n.tutor_id = s.tutor_id and n.scheduled_at > s.scheduled_at and n.status = 'done') as next_done
    from sessions s join tutors t on t.id = s.tutor_id
    join lateral (select r.homework from session_reports r where (r.session_id = s.id or (s.group_key is not null and r.group_key = s.group_key))
        and r.sent_at is not null and coalesce(trim(r.homework), '') <> '' and r.attended and not (p_sid = any(coalesce(r.absent_ids, '{}'::uuid[]))) limit 1) r on true
    left join homework_submissions h on h.session_id = s.id
    where s.student_id = p_sid and s.status = 'done' and s.scheduled_at > now() - interval '30 days'
    order by s.scheduled_at desc limit 8) x;
$$;
revoke execute on function public._hw_for(uuid) from public, anon, authenticated;

create or replace function public.student_hw(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  if sid is null then return null; end if;
  return public._hw_for(sid);
end $$;

create or replace function public.student_hw_start(p_token text, p_session uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare sid uuid; s record; hid uuid;
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  if sid is null then raise exception 'الرابط مش شغال'; end if;
  select * into s from sessions where id = p_session and student_id = sid and status = 'done';
  if s.id is null then raise exception 'الحصة مش موجودة'; end if;
  insert into homework_submissions (session_id, student_id, tutor_id, upload_until)
  values (s.id, sid, s.tutor_id, now() + interval '30 minutes')
  on conflict (session_id) do update set upload_until = now() + interval '30 minutes'
    where homework_submissions.status <> 'ok'
  returning id into hid;
  if hid is null then raise exception 'الواجب ده اتصحح خلاص ✅'; end if;
  return hid;
end $$;

create or replace function public.student_hw_submit(p_token text, p_sub uuid, p_files text[], p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare sid uuid; h record; ok text[];
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  select * into h from homework_submissions where id = p_sub and student_id = sid;
  if sid is null or h.id is null then raise exception 'التسليم مش موجود'; end if;
  select coalesce(array_agg(o.name), '{}') into ok from storage.objects o
    where o.bucket_id = 'homework' and o.name = any(p_files) and split_part(o.name, '/', 1) = h.id::text;
  if cardinality(ok) = 0 and cardinality(h.files) = 0 then raise exception 'مفيش صور اترفعت'; end if;
  update homework_submissions set files = (select array_agg(distinct f) from unnest(h.files || ok) f),
    note = coalesce(nullif(trim(p_note), ''), note), status = 'submitted', submitted_at = now(), upload_until = null, via = 'student'
  where id = h.id;
  return public._hw_for(sid);
end $$;

-- ولي الأمر: حالة الواجب لكل حصة (من غير الصور)
create or replace function public.parent_hw(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare fid uuid;
begin
  select l.family_id into fid from parent_links l where l.token = p_token and not l.revoked;
  if fid is null then return null; end if;
  return coalesce((select json_agg(json_build_object('session_id', h.session_id, 'student_id', h.student_id, 'status', h.status,
      'n_files', cardinality(h.files), 'tutor_note', h.tutor_note, 'submitted_at', h.submitted_at, 'reviewed_at', h.reviewed_at))
    from homework_submissions h join students st on st.id = h.student_id
    where st.family_id = fid and h.status <> 'open' and h.created_at > now() - interval '90 days'), '[]');
end $$;

-- المعلم: التسليمات اللي محتاجة تصحيح + اللي صححها قريب
create or replace function public.tutor_hw_mine() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.status = 'submitted' desc, x.submitted_at desc), '[]') from (
    select h.id, h.session_id, h.status, h.files, h.note, h.tutor_note, h.submitted_at, h.reviewed_at, h.via,
      st.name as student, st.gender, s.subject, s.scheduled_at,
      (select r.homework from session_reports r where r.session_id = s.id or (s.group_key is not null and r.group_key = s.group_key) limit 1) as homework
    from homework_submissions h join sessions s on s.id = h.session_id join students st on st.id = h.student_id
    where h.tutor_id = public.my_tutor_id() and h.status in ('submitted','ok','redo')
      and (h.status = 'submitted' or h.reviewed_at > now() - interval '14 days')) x;
$$;

create or replace function public.tutor_hw_review(p_sub uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare h record; nxt uuid;
begin
  if p_status not in ('ok','redo') then raise exception 'حالة غلط'; end if;
  select * into h from homework_submissions where id = p_sub and tutor_id = public.my_tutor_id();
  if h.id is null then raise exception 'التسليم مش موجود'; end if;
  update homework_submissions set status = p_status, tutor_note = nullif(trim(p_note), ''), reviewed_at = now(),
    upload_until = case when p_status = 'redo' then null else upload_until end
  where id = h.id;
  -- لو تقرير الحصة اللي بعدها اتكتب ومفيهوش تقييم لواجب اللي فات → نحطه
  select r.id into nxt from sessions s0 join sessions n on n.student_id = s0.student_id and n.tutor_id = s0.tutor_id and n.scheduled_at > s0.scheduled_at
    join session_reports r on r.session_id = n.id where s0.id = h.session_id order by n.scheduled_at limit 1;
  if nxt is not null then
    update session_reports set hw_done = case when p_status = 'ok' then 'done' else 'partial' end where id = nxt and hw_done is null;
  end if;
end $$;

-- حالة واجب اللي فات للمعلم وهو بيكتب التقرير
create or replace function public.tutor_prev_hw_status(p_session uuid) returns text
language sql stable security definer set search_path = public as $$
  select h.status from sessions s
  join sessions p on p.tutor_id = s.tutor_id and p.student_id = s.student_id and p.scheduled_at < s.scheduled_at and p.status = 'done'
  join homework_submissions h on h.session_id = p.id
  where s.id = p_session and s.tutor_id = public.my_tutor_id()
  order by p.scheduled_at desc limit 1;
$$;

-- المشرف: يرفع واجب جاله على الواتساب
create or replace function public.sup_hw_add(p_session uuid, p_files text[], p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare s record; hid uuid;
begin
  if not public.is_active_supervisor() then raise exception 'مش مسموح'; end if;
  select * into s from sessions where id = p_session;
  if s.id is null then raise exception 'الحصة مش موجودة'; end if;
  insert into homework_submissions (session_id, student_id, tutor_id, files, note, status, via, submitted_at)
  values (s.id, s.student_id, s.tutor_id, p_files, nullif(trim(p_note), ''), 'submitted', 'supervisor', now())
  on conflict (session_id) do update set files = (select array_agg(distinct f) from unnest(homework_submissions.files || excluded.files) f),
    note = coalesce(excluded.note, homework_submissions.note), status = 'submitted', via = 'supervisor', submitted_at = now(), upload_until = null
  returning id into hid;
  return hid;
end $$;

-- لوحة التذكيرات: الطلاب اللي عندهم حصة النهارده وواجبهم الأخير لسه متسلّمش
create or replace function public.reminder_board(p_day date) returns json
language sql stable security definer set search_path = public as $$
  select case when not public.is_active_supervisor() then null else json_build_object(
    'sent', coalesce((select json_agg(json_build_object('kind', r.kind, 'target', r.target, 'at', r.sent_at, 'by', s.name)) from reminder_sent r left join supervisors s on s.id = r.sent_by where r.day = p_day), '[]'),
    'fam_push', coalesce((select json_agg(distinct l.family_id) from parent_push p join parent_links l on l.id = p.link_id where not l.revoked), '[]'),
    'tut_push', coalesce((select json_agg(distinct t.id) from push_subscriptions p join tutors t on t.user_id = p.user_id), '[]'),
    'hw_pending', coalesce((select json_agg(json_build_object('student_id', x.student_id, 'tutor_id', x.tutor_id, 'subject', x.subject, 'homework', x.homework)) from (
        select distinct on (d.student_id, d.tutor_id) d.student_id, d.tutor_id, p.subject, r.homework, h.status
        from sessions d
        join sessions p on p.student_id = d.student_id and p.tutor_id = d.tutor_id and p.status = 'done' and p.scheduled_at < d.scheduled_at and p.scheduled_at > d.scheduled_at - interval '10 days'
        join session_reports r on (r.session_id = p.id or (p.group_key is not null and r.group_key = p.group_key)) and r.sent_at is not null and coalesce(trim(r.homework), '') <> ''
        left join homework_submissions h on h.session_id = p.id
        where d.status in ('scheduled','in_progress') and (d.scheduled_at at time zone 'Africa/Cairo')::date = p_day
        order by d.student_id, d.tutor_id, p.scheduled_at desc) x where coalesce(x.status, 'open') in ('open','redo')), '[]')
  ) end $$;

-- لاحقاً: صوت مسموح (واجبات القراءة)، و"لا يوجد" مش واجب، وsup_hw_add بملفات فاضية بيعمل التسليم من غير ما يعلّمه اتسلّم
update storage.buckets set file_size_limit = 15728640, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf','audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/webm','audio/ogg','audio/wav'] where id = 'homework';
create or replace function public._hw_real(t text) returns boolean language sql immutable as $$
  select coalesce(trim(t), '') <> '' and trim(t) !~* '^\s*(لا\s*يوجد|لايوجد|مفيش|مافيش|لا شيء|لا شئ|none|no|n/?a|-+|\.+)\s*[.!]*\s*$' $$;
-- (_hw_for و reminder_board اتعدّلوا يستخدموا public._hw_real(r.homework) بدل الشرط النصي)
-- تصليح: anon مايقدرش ينادي is_active_supervisor → بوليسي منفصلة لكل دور، وقراءة المعلم عن طريق دالة definer (جدول التسليمات عليه RLS)
drop policy if exists hw_upload on storage.objects;
create policy hw_upload_anon on storage.objects for insert to anon with check (bucket_id = 'homework' and public._hw_upload_ok(name));
create policy hw_upload_auth on storage.objects for insert to authenticated with check (bucket_id = 'homework' and (public._hw_upload_ok(name) or public.is_active_supervisor()));
create policy hw_read_uploading on storage.objects for select to anon using (bucket_id = 'homework' and public._hw_upload_ok(name));
create or replace function public._hw_tutor_can(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from homework_submissions h where h.id::text = split_part(p_name, '/', 1) and h.tutor_id = public.my_tutor_id());
$$;
grant execute on function public._hw_tutor_can(text) to authenticated;
drop policy if exists hw_read on storage.objects;
create policy hw_read on storage.objects for select to authenticated
  using (bucket_id = 'homework' and (public.is_active_supervisor() or public._hw_tutor_can(name) or public._hw_upload_ok(name)));
