-- 🔒 منع التواصل المباشر — 3 طبقات
-- (1) فلتر نص: public._contact_reason(text) بيمسك أرقام التليفون (أرقام/عربي/بالحروف/مفرّقة/كل رقم في سطر/حروف متفرقة)،
--     الإيميلات، اللينكات، أسماء تطبيقات التواصل، @حسابات، وعبارات "كلمني/رقمي/ضيفني". اتعرّفت في SQL مباشرة (execute_sql)
--     واتجربت على كل التقارير الموجودة: 0 إنذار كاذب.
-- (2) فحص ملفات الواجب بجيميناي (edge function hw-scan) قبل ما توصل للمعلم.
-- (3) ردع: تنبيهات في البوابات + إعلانات.

create or replace function public._contact_reason(p text) returns text
language plpgsql immutable as $$
declare s text; c text; i int; m text;
  nums text[][] := array[
    ['زيرو','0'],['زيروو','0'],['صفر','0'],['zero','0'],['ziro','0'],
    ['واحده','1'],['واحد','1'],['وحده','1'],['one','1'],['wahed','1'],
    ['اتنين','2'],['اثنين','2'],['إثنين','2'],['اثنان','2'],['إثنان','2'],['two','2'],['etnen','2'],
    ['تلاته','3'],['تلاتة','3'],['ثلاثة','3'],['ثلاثه','3'],['ثلاث','3'],['تلات','3'],['three','3'],['talata','3'],
    ['اربعه','4'],['اربعة','4'],['أربعة','4'],['أربعه','4'],['اربع','4'],['أربع','4'],['four','4'],['arba','4'],
    ['خمسه','5'],['خمسة','5'],['خمس','5'],['five','5'],['khamsa','5'],
    ['سته','6'],['ستة','6'],['six','6'],['seta','6'],
    ['سبعه','7'],['سبعة','7'],['سبع','7'],['seven','7'],['sab3a','7'],
    ['تمانيه','8'],['تمانية','8'],['ثمانية','8'],['ثمانيه','8'],['ثماني','8'],['تمنيه','8'],['تمانى','8'],['eight','8'],['tamanya','8'],
    ['تسعه','9'],['تسعة','9'],['تسع','9'],['nine','9'],['tes3a','9']];
begin
  if coalesce(trim(p), '') = '' then return null; end if;
  s := lower(p);
  s := translate(s, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹０１２３４５６７８９', '012345678901234567890123456789');
  s := regexp_replace(s, '[ً-ْـ️⃣​-‏]', '', 'g');
  s := translate(s, 'أإآىة', 'اااىه');
  c := regexp_replace(s, '[\s\.\-_,،؛;:|/\\*~''"`()\[\]{}<>]+', '', 'g');
  if s ~ '[a-z0-9._%+-]+\s*(@|\(at\)|\[at\]| at )\s*[a-z0-9-]+\s*(\.|dot|دوت)\s*[a-z]{2,}' then return 'إيميل'; end if;
  if c ~ '(whatsap|watsap|watsab|whatsab|wame|واتس|وتساب|telegram|telegrm|تليجرام|تلجرام|تيليجرام|تلغرام|instagram|انستا|إنستا|انستجرام|snapchat|سناب|facebook|فيسبوك|messenger|ماسنجر|tiktok|تيكتوك|gmail|hotmail|yahoo|outlook|icloud|جيميل|هوتميل|botim|بوتيم|viber|فايبر)' then return 'اسم تطبيق تواصل أو إيميل'; end if;
  if c ~ '(http|www|\.com|dotcom|bitly|linktr|wa\.link|chatwhatsapp)' or s ~ '[a-z0-9-]+\s*\.\s*(com|net|org|me|ly|link|io|co|eg|ae|sa)\M' or s ~ 't\s*\.\s*me\s*/' then return 'لينك'; end if;
  if s ~ '(رقمي|نمرتي|رقم\s*(تليفوني|موبايلي|تلفوني|جوالي|هاتفي|الواتس|واتسي|التليفون|الموبايل|الجوال|الهاتف)|كلمني|كلميني|كلمنى|اتصل\s*(بي|عليا|عليه)|اتصلي\s*(بي|عليا)|رن\s*عليا|رني\s*عليا|ابعتلي\s*(على|ع)\s*(الخاص|الواتس|رقم)|راسلني|راسليني|تواصل\s*(معايا|معي|معاي)|تواصلي\s*(معايا|معي)|ضيفني|ضيفيني|add\s*me|call\s*me|text\s*me|dm\s*me|my\s*(number|phone|mobile|whats))' then return 'طلب تواصل مباشر'; end if;
  if s ~ '(^|[^a-z0-9_])@[a-z0-9_.]{3,}' then return 'حساب سوشيال (@)'; end if;
  c := regexp_replace(s, '[\s\.\-_,،؛;:|\\~''"`()\[\]{}<>#]+', '', 'g'); -- بنسيب + = × ÷ / عشان المعادلات
  for i in 1 .. array_length(nums, 1) loop c := replace(c, nums[i][1], nums[i][2]); end loop;
  for i in 1 .. 4 loop c := regexp_replace(c, '([0-9])(و|and|w)([0-9])', '\1\3', 'g'); end loop;
  m := substring(c from '(\+?(00|0)[0-9]{8,}|1[0125][0-9]{8}|(20|966|971|965|974|973|968)[0-9]{8,}|5[0-9]{8}|[0-9]{11,})');
  if m is not null then return 'رقم شبه رقم تليفون'; end if;
  return null;
end $$;

-- التقارير: لو فيها بيانات تواصل → بتتوقف (held) ومش بتتنشر للأسرة غير لما المشرف يشوفها
alter table public.session_reports add column if not exists contact_flag text;
create or replace function public.trg_report_contact_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if TG_OP = 'INSERT' or NEW.topics is distinct from OLD.topics or NEW.homework is distinct from OLD.homework or NEW.focus is distinct from OLD.focus then
    r := public._contact_reason(concat_ws(E'\n', NEW.topics, NEW.homework, NEW.focus));
    NEW.contact_flag := r;
    if r is not null then NEW.held := true; NEW.sent_at := null; end if;
  end if;
  return NEW;
end $$;
drop trigger if exists trg_report_contact_guard on public.session_reports;
create trigger trg_report_contact_guard before insert or update on public.session_reports for each row execute function public.trg_report_contact_guard();

-- لينك الحصة: لازم Zoom / Google Meet / Teams / Webex بس (ولو المعلم لزق دعوة زووم كاملة بناخد اللينك منها)
create or replace function public._meeting_link(p text) returns text language sql immutable as $$
  select substring(coalesce(p, '') from '(https://([a-z0-9-]+\.)*(zoom\.us|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|webex\.com)/[^\s<>"'']*)')
$$;
create or replace function public.tutor_set_link(p_student uuid, p_subject text, p_link text) returns integer
language plpgsql security definer set search_path = public as $$
DECLARE tid uuid := public.my_tutor_id(); n int; l text;
BEGIN
  IF tid IS NULL THEN RAISE EXCEPTION 'not a tutor'; END IF;
  l := public._meeting_link(p_link);
  IF nullif(trim(p_link), '') IS NOT NULL AND l IS NULL THEN RAISE EXCEPTION 'اللينك لازم يكون لينك Zoom أو Google Meet أو Teams'; END IF;
  UPDATE public.student_subjects SET meeting_link = l WHERE tutor_id = tid AND student_id = p_student AND (p_subject IS NULL OR subject = p_subject);
  UPDATE public.sessions SET meeting_link = l WHERE tutor_id = tid AND student_id = p_student AND status = 'scheduled' AND scheduled_at > now() - interval '2 hours'
    AND (p_subject IS NULL OR subject = p_subject OR subject IS NULL);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
create or replace function public.tutor_set_link_all(p_link text) returns integer
language plpgsql security definer set search_path = public as $$
declare tid uuid := my_tutor_id(); n int; l text;
begin
  if tid is null then raise exception 'not a tutor'; end if;
  l := public._meeting_link(p_link);
  if nullif(trim(p_link), '') is null then return 0; end if;
  if l is null then raise exception 'اللينك لازم يكون لينك Zoom أو Google Meet أو Teams'; end if;
  update student_subjects set meeting_link = l where tutor_id = tid and meeting_link is null;
  get diagnostics n = row_count;
  update sessions set meeting_link = l where tutor_id = tid and meeting_link is null and status = 'scheduled' and scheduled_at > now() - interval '2 hours';
  return n;
end $$;

-- التمارين: المعلم يقدر يشيل أسئلة بس — مايقدرش يكتب نص جديد
create or replace function public.tutor_practice_decide(p_set uuid, p_action text, p_questions jsonb default null) returns text
language plpgsql security definer set search_path = public as $$
declare tid uuid := public.my_tutor_id(); p practice_sets; sec text;
begin
  select * into p from practice_sets where id = p_set and (tutor_id = tid or public.is_active_supervisor());
  if p.id is null then raise exception 'not found'; end if;
  if exists (select 1 from practice_answers where set_id = p.id) and p_action <> 'approve' then raise exception 'already answered'; end if;
  if p_action = 'approve' then
    if p_questions is not null then
      if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) < 2 then raise exception 'too few'; end if;
      if not (p.questions @> p_questions) then raise exception 'تقدري تشيلي أسئلة بس'; end if;
      update practice_sets set questions = p_questions where id = p.id;
    end if;
    update practice_sets set status = 'approved', approved_at = now(), approved_by = auth.uid() where id = p.id;
  elsif p_action = 'reject' then update practice_sets set status = 'rejected' where id = p.id;
  elsif p_action = 'regen' then
    update practice_sets set status = 'pending', questions = '[]' where id = p.id;
    select value into sec from app_secrets where key = 'cron_secret';
    perform net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/practice-gen',
      body := jsonb_build_object('session_id', p.session_id, 'regen', true), headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', sec), timeout_milliseconds := 120000);
  else raise exception 'bad action'; end if;
  return 'ok';
end $$;

-- ===== الواجب =====
alter table public.homework_submissions add column if not exists scan_status text not null default 'pending' check (scan_status in ('pending','clean','flagged','approved','removed'));
alter table public.homework_submissions add column if not exists scan_note text;
alter table public.homework_submissions add column if not exists scan_tries int not null default 0;
alter table public.homework_submissions add column if not exists scanned_at timestamptz;

-- المعلم مايشوفش أي ملف غير بعد الفحص (سليم أو المشرف عدّاه)
create or replace function public._hw_tutor_can(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from homework_submissions h where h.id::text = split_part(p_name, '/', 1) and h.tutor_id = public.my_tutor_id() and h.scan_status in ('clean','approved'));
$$;
create or replace function public.tutor_hw_mine() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x order by x.status = 'submitted' desc, x.submitted_at desc), '[]') from (
    select h.id, h.session_id, h.status, h.files, h.note, h.tutor_note, h.submitted_at, h.reviewed_at, h.via,
      st.name as student, st.gender, s.subject, s.scheduled_at,
      (select r.homework from session_reports r where r.session_id = s.id or (s.group_key is not null and r.group_key = s.group_key) limit 1) as homework
    from homework_submissions h join sessions s on s.id = h.session_id join students st on st.id = h.student_id
    where h.tutor_id = public.my_tutor_id() and h.status in ('submitted','ok','redo') and h.scan_status in ('clean','approved')
      and (h.status = 'submitted' or h.reviewed_at > now() - interval '14 days')) x;
$$;

-- ملاحظة الطالب ورد المعلم: ممنوع فيهم أي بيانات تواصل
create or replace function public.student_hw_submit(p_token text, p_sub uuid, p_files text[], p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare sid uuid; h record; ok text[]; r text;
begin
  select l.student_id into sid from student_links l where l.token = p_token and not l.revoked;
  select * into h from homework_submissions where id = p_sub and student_id = sid;
  if sid is null or h.id is null then raise exception 'التسليم مش موجود'; end if;
  r := public._contact_reason(p_note);
  if r is not null then raise exception 'ممنوع مشاركة أرقام أو حسابات أو لينكات — الإشراف هو حلقة الوصل (%)', r; end if;
  select coalesce(array_agg(o.name), '{}') into ok from storage.objects o
    where o.bucket_id = 'homework' and o.name = any(p_files) and split_part(o.name, '/', 1) = h.id::text;
  if cardinality(ok) = 0 and cardinality(h.files) = 0 then raise exception 'مفيش صور اترفعت'; end if;
  update homework_submissions set files = (select array_agg(distinct f) from unnest(h.files || ok) f),
    note = coalesce(nullif(trim(p_note), ''), note), status = 'submitted', submitted_at = now(), upload_until = null, via = 'student',
    scan_status = case when cardinality(ok) > 0 then 'pending' else scan_status end, scan_tries = case when cardinality(ok) > 0 then 0 else scan_tries end
  where id = h.id;
  return public._hw_for(sid);
end $$;

create or replace function public.tutor_hw_review(p_sub uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare h record; nxt uuid; r text;
begin
  if p_status not in ('ok','redo') then raise exception 'حالة غلط'; end if;
  select * into h from homework_submissions where id = p_sub and tutor_id = public.my_tutor_id() and scan_status in ('clean','approved');
  if h.id is null then raise exception 'التسليم مش موجود'; end if;
  r := public._contact_reason(p_note);
  if r is not null then raise exception 'ممنوع مشاركة أرقام أو حسابات أو لينكات في الرد — الإشراف هو حلقة الوصل (%)', r; end if;
  update homework_submissions set status = p_status, tutor_note = nullif(trim(p_note), ''), reviewed_at = now(),
    upload_until = case when p_status = 'redo' then null else upload_until end
  where id = h.id;
  select r2.id into nxt from sessions s0 join sessions n on n.student_id = s0.student_id and n.tutor_id = s0.tutor_id and n.scheduled_at > s0.scheduled_at
    join session_reports r2 on r2.session_id = n.id where s0.id = h.session_id order by n.scheduled_at limit 1;
  if nxt is not null then
    update session_reports set hw_done = case when p_status = 'ok' then 'done' else 'partial' end where id = nxt and hw_done is null;
  end if;
end $$;

-- رفع المشرف: بيتفحص برضه
create or replace function public.sup_hw_add(p_session uuid, p_files text[], p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare s record; hid uuid; empty boolean := coalesce(cardinality(p_files), 0) = 0;
begin
  if not public.is_active_supervisor() then raise exception 'مش مسموح'; end if;
  select * into s from sessions where id = p_session;
  if s.id is null then raise exception 'الحصة مش موجودة'; end if;
  if empty then
    insert into homework_submissions (session_id, student_id, tutor_id) values (s.id, s.student_id, s.tutor_id)
    on conflict (session_id) do update set session_id = excluded.session_id returning id into hid;
    return hid;
  end if;
  insert into homework_submissions (session_id, student_id, tutor_id, files, note, status, via, submitted_at)
  values (s.id, s.student_id, s.tutor_id, p_files, nullif(trim(p_note), ''), 'submitted', 'supervisor', now())
  on conflict (session_id) do update set files = (select array_agg(distinct f) from unnest(homework_submissions.files || excluded.files) f),
    note = coalesce(excluded.note, homework_submissions.note), status = 'submitted', via = 'supervisor', submitted_at = now(), upload_until = null,
    scan_status = 'pending', scan_tries = 0
  returning id into hid;
  return hid;
end $$;

-- أول ما يتسلّم ملف جديد → فحص بجيميناي
create or replace function public.trg_hw_scan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if NEW.status = 'submitted' and NEW.scan_status = 'pending' and cardinality(NEW.files) > 0
     and (TG_OP = 'INSERT' or OLD.scan_status is distinct from 'pending' or OLD.files is distinct from NEW.files or OLD.status is distinct from NEW.status) then
    perform net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/hw-scan',
      headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_secrets where key='cron_secret')),
      body := jsonb_build_object('id', NEW.id), timeout_milliseconds := 120000);
  end if;
  return null;
end $$;
drop trigger if exists trg_hw_scan on public.homework_submissions;
create trigger trg_hw_scan after insert or update on public.homework_submissions for each row execute function public.trg_hw_scan();

-- إعادة المحاولة كل 5 دقايق؛ بعد 4 محاولات فاشلة → يروح للمشرف يراجعه بنفسه
create or replace function public.hw_scan_retry() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; h record;
begin
  update homework_submissions set scan_status = 'flagged', scan_note = 'الفحص التلقائي ماخلصش — محتاج مراجعة يدوية'
  where status = 'submitted' and scan_status = 'pending' and scan_tries >= 4;
  for h in select id from homework_submissions where status = 'submitted' and scan_status = 'pending' and cardinality(files) > 0
      and coalesce(scanned_at, submitted_at) < now() - interval '4 minutes' order by submitted_at limit 3 loop
    perform net.http_post(url := 'https://jdddypykpsrxezfepacf.supabase.co/functions/v1/hw-scan',
      headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_secrets where key='cron_secret')),
      body := jsonb_build_object('id', h.id), timeout_milliseconds := 120000);
    n := n + 1;
  end loop;
  return n;
end $$;
select cron.unschedule('hw-scan-retry') where exists (select 1 from cron.job where jobname = 'hw-scan-retry');
select cron.schedule('hw-scan-retry', '*/5 * * * *', 'select public.hw_scan_retry()');
