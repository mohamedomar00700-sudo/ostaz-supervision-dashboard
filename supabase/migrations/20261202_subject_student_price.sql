-- سعر الأسرة لكل مادة: لو الخطة (student_subjects) فيها student_price، الحصة بتاخده بدل سعر الطالب العام.
alter table public.student_subjects add column if not exists student_price numeric(10,2);
comment on column public.student_subjects.student_price is 'سعر الساعة للأسرة في المادة دي (بعملة الأسرة). فاضي = سعر الطالب العام students.default_price';

create or replace function public.apply_subject_student_price() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_plan numeric; v_def numeric;
begin
  if new.kind = 'trial' or new.group_key is not null or new.subject is null then return new; end if;
  if tg_op = 'UPDATE' and new.subject is not distinct from old.subject and new.student_id is not distinct from old.student_id then return new; end if;
  select ss.student_price into v_plan from student_subjects ss
   where ss.student_id = new.student_id and ss.subject = new.subject and ss.student_price is not null
   order by (ss.tutor_id = new.tutor_id) desc nulls last limit 1;
  if v_plan is null then return new; end if;
  select default_price into v_def from students where id = new.student_id;
  -- بنبدّل بس لو السعر اللي جاي هو السعر العام (أو فاضي) — السعر اللي اتكتب يدوي مختلف بيفضل زي ما هو
  if new.student_price is null or new.student_price = 0 or new.student_price = v_def
     or (tg_op = 'UPDATE' and new.student_price = old.student_price) then
    new.student_price := v_plan;
  end if;
  return new;
end $$;

drop trigger if exists trg_aa_subject_student_price on public.sessions;
create trigger trg_aa_subject_student_price before insert or update of subject, student_id on public.sessions
  for each row execute function public.apply_subject_student_price();
