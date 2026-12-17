-- مراجعة تحذيرات الأمان 17/12 (Supabase Security Advisor)
-- الملف ده بيقفل اللي فعلاً مش المفروض يتنادى من غير تسجيل دخول، ومن غير ما يلمس أي حاجة الموقع بيعتمد عليها.
--
-- اللي فضل مفتوح عن قصد (anon): دوال parent_* و student_* — كلها بتاخد توكن اللينك (٦٤ حرف عشوائي) وبتتأكد منه جوه.
-- _hw_upload_ok فاضلة anon لأن سياسة رفع صور الواجب في storage (hw_upload_anon) بتستخدمها.

-- 1) دوال داخلية: الـ cron (بيشتغل كـ postgres) والتريجرز بس. التريجر مابيحتاجش EXECUTE وقت ما يشتغل.
--    hw_scan_retry كانت بتتنادى من أي حد من غير لوجين → بتشغّل فحص الواجب (Gemini) تاني وتعلّم تسليمات "محتاج مراجعة".
revoke execute on function public.hw_scan_retry() from public, anon, authenticated;
revoke execute on function public.trg_hw_scan() from public, anon, authenticated;
revoke execute on function public.trg_plan_reopen() from public, anon, authenticated;
revoke execute on function public.trg_report_contact_guard() from public, anon, authenticated;

-- 2) دوال المعلمين والمشرفين: بتشتغل بعد تسجيل الدخول بس (authenticated) — نفس نظام 20261214.
--    جواها my_tutor_id / is_active_supervisor / is_admin، فمن غير لوجين كانت بترجع فاضي؛ ده تنضيف عشان مايبقاش فيه باب مفتوح.
revoke execute on function public._hw_tutor_can(text) from public, anon;
revoke execute on function public.leak_risk() from public, anon;
revoke execute on function public.price_memory(uuid, uuid) from public, anon;
revoke execute on function public.sup_hw_add(uuid, text[], text) from public, anon;
revoke execute on function public.tutor_hw_mine() from public, anon;
revoke execute on function public.tutor_hw_review(uuid, text, text) from public, anon;
revoke execute on function public.tutor_prev_hw_status(uuid) from public, anon;
revoke execute on function public.tutor_rate_book(uuid) from public, anon;
revoke execute on function public.tutor_thanks_list() from public, anon;
revoke execute on function public.tutor_thanks_mine() from public, anon;
revoke execute on function public.tutor_thanks_reply(uuid, text) from public, anon;

-- 3) search_path ثابت للدوال المساعدة (بتستخدم دوال postgres العادية بس)
alter function public._contact_reason(text) set search_path = public;
alter function public._hw_real(text) set search_path = public;
alter function public._meeting_link(text) set search_path = public;

-- 4) tutor_claim: الربط التلقائي بالإيميل (من غير لينك دعوة) يبقى بس لإيميل متأكد منه.
--    كل الحسابات الحالية Google (إيميلها متأكد)، فمفيش حد هيتأثر؛ ده بيمنع إن حد يعمل حساب بإيميل معلمة ويتربط بيها.
create or replace function public.tutor_claim(p_invite text default null::text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare em text; em_ok text; t public.tutors; inv public.tutor_invites;
begin
  select email, case when email_confirmed_at is not null then email end into em, em_ok from auth.users where id = auth.uid();
  select * into t from tutors where user_id = auth.uid();
  if t.id is null and not exists (select 1 from supervisors where id = auth.uid() and active) then
    if coalesce(p_invite, '') <> '' then
      select * into inv from tutor_invites where token = p_invite;
      if inv.token is null then return json_build_object('error', 'لينك الدعوة ده مش صحيح — اطلبي لينك جديد من الإشراف'); end if;
      if inv.used_at is not null then return json_build_object('error', 'لينك الدعوة ده اتستخدم قبل كده — اطلبي لينك جديد من الإشراف'); end if;
      if inv.expires_at < now() then return json_build_object('error', 'لينك الدعوة انتهى — اطلبي لينك جديد من الإشراف'); end if;
      update tutors set user_id = auth.uid(), email = coalesce(email, em) where id = inv.tutor_id and user_id is null returning * into t;
      if t.id is null then return json_build_object('error', 'الحساب ده متربط بالفعل — لو محتاجة تدخلي بحساب تاني كلّمي الإشراف'); end if;
      update tutor_invites set used_at = now(), used_by = auth.uid() where token = p_invite;
    elsif em_ok is not null then
      update tutors set user_id = auth.uid() where lower(email) = lower(em_ok) and user_id is null returning * into t;
    end if;
  end if;
  if t.id is null then return null; end if;
  update tutors set portal_last_seen = now(), portal_joined_at = coalesce(portal_joined_at, now()) where id = t.id returning * into t;
  return json_build_object('id', t.id, 'name', t.name, 'gender', t.gender, 'joined', t.portal_joined_at, 'rate', t.default_rate_egp, 'pay', coalesce(t.bank_account, t.vodafone_cash), 'group', t.whatsapp_group);
end $function$;
-- create or replace بيحافظ على الصلاحيات الحالية (authenticated + service_role بس)
