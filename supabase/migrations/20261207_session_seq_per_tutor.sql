-- عدّاد التقرير ("الحصة رقم N في شهر …") بقى للطالب مع نفس المعلم في نفس المادة، مش مع كل المعلمين
do $$ declare d text; begin
  d := pg_get_functiondef('public.session_seq'::regproc);
  if position('x.tutor_id = s.tutor_id' in d) > 0 then return; end if;
  d := replace(d, 'WHERE x.student_id = s.student_id AND', 'WHERE x.student_id = s.student_id AND x.tutor_id = s.tutor_id AND');
  if position('x.tutor_id = s.tutor_id' in d) = 0 then raise exception 'pattern not found'; end if;
  execute d;
end $$;
