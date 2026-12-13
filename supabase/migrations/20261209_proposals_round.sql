-- ملاحظة: المايجريشنز دي اتطبقت على المشروع مباشرة (MCP) — الملف ده للتوثيق
-- family_last_reminder: families.last_reminder_at (آخر مرة اتبعت تذكير دفع)
-- tutor_materials: bucket "materials" + tutor_material_submit(p_student,p_path,p_name,p_note,p_session) → relay_tasks (requested_by='tutor', category='material', link='storage:materials/<path>')
-- payment_claims: جدول payment_claims (family_id, link_id, amount, currency, note, file_path, status pending/confirmed/rejected, decided_at, decided_by, transaction_id)
--   + bucket "receipts" (قراءة للمشرفين بس) + trigger trg_relay_tutor_file → request-nudges {action:'relay_new'}
--   الرفع بيتم من edge function "parent-receipt" (multipart: token,file,amount,currency,note) — لينك الأسرة هو الصلاحية، 5 في الساعة بالكتير
-- parent_claims_list: parent_claims(p_token) → آخر 10 إيصالات للأسرة (60 يوم)
-- tutor_month_acks: (tutor_id, month) status ok/dispute + tutor_month_ack(p_month,p_status,p_hours,p_amount,p_note) — الاعتراض بيعمل tutor_requests kind='other'
-- supervisor_notify_prefs: supervisors.notify_prefs jsonb ({requests,relay,claims,joined,storage}: false = مقفول) + supervisor_set_notify_prefs(p jsonb)
-- tutor_link_inherit: trigger trg_plan_inherit_link — خطة جديدة لمعلم كل طلابه على لينك واحد بتاخد نفس اللينك (وحصصها الجاية)
--   + tutor_set_link_all(p_link) — المعلم يحط لينكه لكل طلابه اللي مالهمش لينك + ملء لينك د. رانيا لكل طلابها
-- report_level_focus: level += 'average' · session_reports.focus · tutor_report_focus · tutor_prev_homework · students_need_followup
--   + trigger trg_level_followup ("محتاج متابعة" مرتين ورا بعض → request-nudges level_alert) · parent_portal بيرجّع focus
-- tutor_device_ping: tutors.portal_installed / portal_push / portal_device / portal_device_at + tutor_device_ping(p_installed,p_push,p_device) — البوابة بتبلّغ كل فتحة

-- family_tx_received_usd (13/12): حوالات بتتستلم دولار وتتشال في حساب الدولار
alter table family_transactions add column if not exists received_usd numeric(12,2), add column if not exists usd_rate numeric(10,4);
-- received_egp = received_usd × usd_rate يوم الاستلام (ثابت). usd_rate = سعر الدرهم يومها × 3.6725
