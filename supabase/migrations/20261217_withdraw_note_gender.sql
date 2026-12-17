-- ملاحظة سحب الطلب بصيغة المعلم/ة (tutors.gender) بدل "المعلمة سحبت الطلب" للكل
create or replace function public.tutor_request_withdraw(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update tutor_requests set status = 'withdrawn', decided_at = now(),
    decision_note = case when (select gender from tutors where id = public.my_tutor_id()) = 'm' then 'المعلم سحب الطلب' else 'المعلمة سحبت الطلب' end
  where id = p_id and tutor_id = public.my_tutor_id() and status = 'pending';
  if not found then raise exception 'الطلب مش موجود أو اتردّ عليه خلاص'; end if;
end $$;
grant execute on function public.tutor_request_withdraw(uuid) to authenticated;
