-- السلسلة (الحماسة) بتتحسب بس يوم ما الطالب يخلّص تمرين كامل أو مراجعة سريعة.
-- عشان ولي الأمر يشوف نفس السلسلة، النشاط بقى بيرجّع كمان «done»: يوم ما كل تمرين اتقفل (آخر إجابة فيه).
create or replace function public._activity_for(p_sid uuid)
 returns json
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select json_build_object(
    'log', coalesce((select json_agg(json_build_object('k', a.kind, 'ref', a.ref, 'n', a.n, 'xp', a.xp, 'at', a.at) order by a.at)
      from student_activity a where a.student_id = p_sid and a.at > now() - interval '62 days'), '[]'),
    'ans', coalesce((select json_agg(json_build_object('at', a.answered_at, 'ok', a.correct, 't', coalesce(p.questions->a.qi->>'type', 'mcq')) order by a.answered_at)
      from practice_answers a join practice_sets p on p.id = a.set_id where a.student_id = p_sid and a.answered_at > now() - interval '62 days'), '[]'),
    'done', coalesce((select json_agg(json_build_object('set', d.set_id, 'at', d.at) order by d.at) from (
        select a.set_id, max(a.answered_at) as at
        from practice_answers a join practice_sets p on p.id = a.set_id
        where a.student_id = p_sid
        group by a.set_id, p.questions
        having count(distinct a.qi) >= greatest(case when jsonb_typeof(p.questions) = 'array' then jsonb_array_length(p.questions) else 0 end, 1)
      ) d where d.at > now() - interval '62 days'), '[]'))
$function$;
