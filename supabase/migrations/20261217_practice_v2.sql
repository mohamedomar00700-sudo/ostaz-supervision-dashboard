-- 🎮 تجربة الطالب v2 (17/12): أنواع أسئلة جديدة بتتصحح على السيرفر + نشاط يومي (سلسلة الأيام / مهام اليوم / تحدي الشهر / ألعاب الدرس)
--    + إحصائيات للمعلم (أكتر سؤال اتغلط فيه) ولولي الأمر (تعلّم ابنك الأسبوع ده)
-- ⚠️ لسه ما اتطبقش على قاعدة البيانات — يتطبق قبل ما الـ PR يتدمج (وبعده يتعمل deploy لـ practice-gen).
--
-- شكل السؤال في practice_sets.questions (أي سؤال من غير type = mcq زي القديم بالظبط):
--   mcq / tf / fill / listen : { type, q, options[], answer:int, explain, say? }   (fill: q فيه ___ ، listen: say = الجملة اللي بتتقري بصوت)
--   match                    : { type, q, left[4], right[4] (متلخبطة), answer:[index في right لكل left], explain }
--   order                    : { type, q, tokens[] (متلخبطة + كلمات زيادة), answer:[index في tokens بالترتيب الصح], explain }
--   type                     : { type, q, accept[] (كل الصيغ المقبولة), explain }
-- الطالب عمره ما بيشوف answer / accept / explain قبل ما يجاوب (بيتشالوا في _practice_for).

alter table public.practice_answers add column if not exists resp jsonb;
alter table public.practice_answers alter column choice drop not null;

-- تطبيع النص قبل المقارنة: من غير تشكيل/تطويل، أ=إ=آ=ا، ة=ه، ى=ي، الأرقام الهندي = العادي، ومن غير علامات ترقيم (إلا العلامة العشرية)
create or replace function public._prac_norm(t text) returns text
language sql immutable set search_path = public as $$
  select btrim(regexp_replace(regexp_replace(regexp_replace(
    translate(lower(coalesce(t, '')), 'أإآٱةىؤئ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫،', 'ااااهيوي01234567890123456789.,'),
    '[\u064B-\u0652\u0640]', '', 'g'),
    '(?<![0-9])[.,]|[.,](?![0-9])', ' ', 'g'),
    '[\s!?؟:;"''()\-]+', ' ', 'g'))
$$;

-- التصحيح: true لو رد الطالب صح
create or replace function public._prac_grade(q jsonb, r jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare t text := coalesce(q->>'type', 'mcq'); n int; a text; b text;
begin
  if r is null or jsonb_typeof(r) = 'null' then return false; end if;
  if t in ('mcq', 'tf', 'fill', 'listen') then
    return jsonb_typeof(r) = 'number' and (r #>> '{}') = (q->>'answer');
  elsif t = 'match' then
    return jsonb_typeof(r) = 'array' and r = q->'answer';
  elsif t = 'order' then
    if jsonb_typeof(r) <> 'array' then return false; end if;
    n := jsonb_array_length(q->'tokens');
    -- لازم: نفس عدد الكلمات، أرقام صحيحة جوه المدى، ومن غير تكرار
    if jsonb_array_length(r) <> jsonb_array_length(q->'answer') then return false; end if;
    if exists (select 1 from jsonb_array_elements(r) e where jsonb_typeof(e) <> 'number' or case when (e #>> '{}') ~ '^[0-9]{1,4}$' then (e #>> '{}')::int >= n else true end) then return false; end if;
    if (select count(distinct e) from jsonb_array_elements(r) e) <> jsonb_array_length(r) then return false; end if;
    -- بنقارن النص مش الأرقام (عشان لو نفس الكلمة متكررة)
    select string_agg(public._prac_norm(q->'tokens'->>((e #>> '{}')::int)), ' ' order by o) into a from jsonb_array_elements(r) with ordinality x(e, o);
    select string_agg(public._prac_norm(q->'tokens'->>((e #>> '{}')::int)), ' ' order by o) into b from jsonb_array_elements(q->'answer') with ordinality x(e, o);
    return a = b;
  elsif t = 'type' then
    if jsonb_typeof(r) <> 'string' or public._prac_norm(r #>> '{}') = '' then return false; end if;
    return exists (select 1 from jsonb_array_elements_text(q->'accept') x where public._prac_norm(x) = public._prac_norm(r #>> '{}'));
  end if;
  return false;
end $$;

-- الحل اللي بيظهر للطالب بعد ما يجاوب (للـ type: أول صيغة مقبولة)
create or replace function public._prac_solution(q jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when coalesce(q->>'type', 'mcq') = 'type' then q->'accept'->0 else q->'answer' end
$$;

revoke execute on function public._prac_norm(text) from public, anon, authenticated;
revoke execute on function public._prac_grade(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public._prac_solution(jsonb) from public, anon, authenticated;

-- التمارين للطالب: من غير الإجابات، ومعاها وقت كل إجابة (للسلسلة والمهام)
create or replace function public._practice_for(p_sid uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.session_at desc), '[]') from (
    select p.id, p.title, p.topic, p.subject, (select s.scheduled_at from sessions s where s.id = p.session_id) session_at,
      public.tutor_public_name((select t.name from tutors t where t.id = p.tutor_id)) tutor_name,
      (select json_agg(q - 'answer' - 'accept' - 'explain' order by i) from jsonb_array_elements(p.questions) with ordinality e(q, i)) questions,
      (select json_agg(json_build_object('qi', a.qi, 'choice', a.choice, 'resp', coalesce(a.resp, to_jsonb(a.choice)), 'correct', a.correct,
          'answer', public._prac_solution(p.questions->a.qi), 'explain', p.questions->a.qi->>'explain', 'at', a.answered_at) order by a.qi)
        from practice_answers a where a.set_id = p.id and a.student_id = p_sid) answers
    from practice_sets p where p.status = 'approved' and p_sid = any(p.student_ids) and p.approved_at > now() - interval '60 days') x $$;
revoke execute on function public._practice_for(uuid) from public, anon, authenticated;

-- إجابة سؤال (أي نوع) — الإجابة الأولى بس هي اللي بتتحسب
create or replace function public.student_practice_answer2(p_token text, p_set uuid, p_qi integer, p_resp jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare sid uuid; p practice_sets; q jsonb; prev practice_answers; ok boolean;
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  if sid is null then raise exception 'bad token'; end if;
  if p_resp is null or pg_column_size(p_resp) > 2000 then raise exception 'bad answer'; end if;
  select * into p from practice_sets where id = p_set and status = 'approved' and sid = any(student_ids);
  if p.id is null or p_qi < 0 or p_qi >= jsonb_array_length(p.questions) then raise exception 'not found'; end if;
  q := p.questions->p_qi;
  ok := public._prac_grade(q, p_resp);
  select * into prev from practice_answers where set_id = p.id and student_id = sid and qi = p_qi;
  if prev.set_id is null then
    insert into practice_answers (set_id, student_id, qi, choice, correct, resp)
    values (p.id, sid, p_qi, case when jsonb_typeof(p_resp) = 'number' and (p_resp #>> '{}') ~ '^[0-9]{1,3}$' then (p_resp #>> '{}')::int end, ok, p_resp);
  end if;
  return json_build_object('answer', public._prac_solution(q), 'explain', q->>'explain', 'correct', coalesce(prev.correct, ok), 'first', prev.set_id is null);
end $$;
grant execute on function public.student_practice_answer2(text, uuid, integer, jsonb) to anon, authenticated;

-- النسخة القديمة (للأجهزة اللي لسه ما اتحدثتش): نفس التصحيح الجديد
create or replace function public.student_practice_answer(p_token text, p_set uuid, p_qi integer, p_choice integer) returns json
language sql security definer set search_path = public as $$
  select public.student_practice_answer2(p_token, p_set, p_qi, to_jsonb(p_choice))
$$;

-- ✨ النشاط اليومي: مراجعة سريعة / لعبة درس / مهمة يوم / صندوق المكافأة / تحدي الشهر
-- الطالب بيكتب هنا بس من خلال الدالة (حدود يومية + النقط بتتحسب على السيرفر). مفيش policies = مفيش قراءة/كتابة مباشرة.
create table if not exists public.student_activity (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  kind text not null check (kind in ('review', 'fix', 'game', 'quest', 'chest', 'challenge')),
  ref text, n int not null default 0, xp int not null default 0,
  at timestamptz not null default now());
create index if not exists student_activity_sid_at on public.student_activity (student_id, at desc);
alter table public.student_activity enable row level security;

create or replace function public.student_activity_add(p_token text, p_kind text, p_ref text default null, p_n integer default 0) returns json
language plpgsql security definer set search_path = public as $$
declare sid uuid; v_cnt int; v_xp int := 0; v_n int := greatest(0, least(coalesce(p_n, 0), 50)); v_ref text := nullif(left(coalesce(p_ref, ''), 40), '');
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  if sid is null then raise exception 'bad token'; end if;
  select count(*) into v_cnt from student_activity a where a.student_id = sid and a.kind = p_kind and a.at > now() - interval '20 hours';
  if p_kind = 'review' then if v_cnt >= 5 then return json_build_object('ok', false, 'xp', 0); end if; v_xp := least(v_n, 10);   -- نقطة لكل إجابة صح في المراجعة
  elsif p_kind = 'fix' then if v_cnt >= 5 then return json_build_object('ok', false, 'xp', 0); end if; v_xp := least(v_n, 5);    -- صحّح أخطاءك
  elsif p_kind = 'game' then if v_cnt >= 3 then return json_build_object('ok', false, 'xp', 0); end if; v_xp := least(v_n, 10);  -- 3 ألعاب في اليوم بس
  elsif p_kind = 'quest' then
    if v_ref is null or v_ref not in ('ans5', 'ans10', 'prac1', 'rev1', 'combo3', 'combo5', 'game1', 'fix1') or v_cnt >= 3 or exists (select 1 from student_activity a where a.student_id = sid and a.kind = 'quest' and a.ref = v_ref and a.at > now() - interval '20 hours') then
      return json_build_object('ok', false, 'xp', 0); end if;
    v_xp := 5;
  elsif p_kind = 'chest' then
    if v_cnt >= 1 or (select count(*) from student_activity a where a.student_id = sid and a.kind = 'quest' and a.at > now() - interval '20 hours') < 3 then
      return json_build_object('ok', false, 'xp', 0); end if;
    v_xp := 15;
  elsif p_kind = 'challenge' then -- ref = 'YYYY-MM' — مرة واحدة في الشهر، ولازم 30 مهمة في آخر 31 يوم
    if coalesce(v_ref, '') !~ '^[0-9]{4}-[0-9]{2}$' or exists (select 1 from student_activity a where a.student_id = sid and a.kind = 'challenge' and a.ref = v_ref)
      or (select count(*) from student_activity a where a.student_id = sid and a.kind = 'quest' and a.at > now() - interval '31 days') < 30 then
      return json_build_object('ok', false, 'xp', 0); end if;
    v_xp := 50;
  else raise exception 'bad kind';
  end if;
  insert into student_activity (student_id, kind, ref, n, xp) values (sid, p_kind, v_ref, v_n, v_xp);
  return json_build_object('ok', true, 'xp', v_xp);
end $$;
grant execute on function public.student_activity_add(text, text, text, integer) to anon, authenticated;

create or replace function public._activity_for(p_sid uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'log', coalesce((select json_agg(json_build_object('k', a.kind, 'ref', a.ref, 'n', a.n, 'xp', a.xp, 'at', a.at) order by a.at)
      from student_activity a where a.student_id = p_sid and a.at > now() - interval '62 days'), '[]'),
    'ans', coalesce((select json_agg(json_build_object('at', a.answered_at, 'ok', a.correct, 't', coalesce(p.questions->a.qi->>'type', 'mcq')) order by a.answered_at)
      from practice_answers a join practice_sets p on p.id = a.set_id where a.student_id = p_sid and a.answered_at > now() - interval '62 days'), '[]'))
$$;
revoke execute on function public._activity_for(uuid) from public, anon, authenticated;

create or replace function public.student_activity(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare sid uuid;
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  if sid is null then return null; end if;
  return public._activity_for(sid);
end $$;
grant execute on function public.student_activity(text) to anon, authenticated;

-- ولي الأمر: نشاط ولاده هو بس (كل ابن لوحده — مفيش مقارنة بطلاب تانيين)
create or replace function public.parent_activity(p_token text) returns json
language plpgsql stable security definer set search_path = public as $$
declare fid uuid;
begin
  select l.family_id into fid from parent_links l where l.token = p_token and not l.revoked;
  if fid is null then return null; end if;
  return coalesce((select json_object_agg(st.id, public._activity_for(st.id)) from students st where st.family_id = fid), '{}');
end $$;
grant execute on function public.parent_activity(text) to anon, authenticated;

-- المعلم: نفس tutor_practice_mine + أكتر سؤال اتغلط فيه (qstats) عشان يعرف يعيد شرح إيه
create or replace function public.tutor_practice_mine() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.created_at desc), '[]') from (
    select p.id, p.session_id, p.status, p.title, p.topic, p.subject, p.grade, p.questions, p.created_at, p.approved_at,
      (select string_agg(st.name, ' و') from students st where st.id = any(p.student_ids)) as students,
      (select s.scheduled_at from sessions s where s.id = p.session_id) as session_at,
      (select json_agg(json_build_object('name', st.name, 'score', a.sc, 'total', jsonb_array_length(p.questions), 'done', a.n)) from
         (select student_id, count(*) n, count(*) filter (where correct) sc from practice_answers where set_id = p.id group by student_id) a join students st on st.id = a.student_id) as results,
      (select json_agg(z order by z.qi) from (select qi, count(*) n, count(*) filter (where not correct) wrong from practice_answers where set_id = p.id group by qi) z) as qstats
    from practice_sets p where p.tutor_id = public.my_tutor_id() and p.created_at > now() - interval '30 days' and p.status <> 'failed') x $$;
revoke execute on function public.tutor_practice_mine() from public, anon;
grant execute on function public.tutor_practice_mine() to authenticated;
