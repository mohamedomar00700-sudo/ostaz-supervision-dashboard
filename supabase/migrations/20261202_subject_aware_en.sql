-- الحصة بالإنجليزي: منهج لغات/دولي، أو اسم المادة إنجليزي (ماث/ساينس…)، أو طالب "متقدم"/أمريكي/بريطاني في مادة علمية
create or replace function public.is_en_lesson(p_curr text, p_grade text, p_subject text) returns boolean
language sql immutable as $$
  select case when coalesce(p_subject, '') ~ '(عربي|إسلام|اسلام|قرآن|قران|تجويد)' then false else
     coalesce(p_curr, 'arabic') <> 'arabic'
      or coalesce(p_subject, '') ~* '(ماث|ساينس|فيزيكس|كيمستري|بيولوجي|math|science|physics|chemistry|biology|\(إنجليزي\))'
      or (coalesce(p_grade, '') ~* '(متقدم|inspire|أمريكي|امريكي|بريطاني|british|american|igcse|\mib\M)'
          and coalesce(p_subject, '') ~* '(رياض|ماث|math|علوم|ساينس|science|فيزي|physic|كيمي|chem|أحياء|احياء|بيولوج|bio)') end
$$;

do $$
declare f record; d text;
  old_case constant text := $q$CASE WHEN st.curriculum IS NOT NULL AND st.curriculum::text <> 'arabic' THEN ' · EN' ELSE '' END$q$;
begin
  for f in select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('tutor_sessions', 'tutor_students') loop
    d := pg_get_functiondef(f.oid);
    if position(old_case in d) = 0 then raise exception 'pattern not found in %', f.proname; end if;
    d := replace(d, old_case, format($q$CASE WHEN public.is_en_lesson(st.curriculum::text, st.grade_level, %s) THEN ' · EN' ELSE '' END$q$,
                                     case f.proname when 'tutor_sessions' then 's.subject' else 'ss.subject' end));
    execute d;
  end loop;
end $$;
