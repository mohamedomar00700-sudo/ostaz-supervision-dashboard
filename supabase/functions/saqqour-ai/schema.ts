// شكل رد صقّور (Gemini JSON schema) + ثوابت
export const AR_DAYS: Record<string, string> = { Saturday: 'السبت', Sunday: 'الأحد', Monday: 'الاتنين', Tuesday: 'التلات', Wednesday: 'الأربع', Thursday: 'الخميس', Friday: 'الجمعة' };

export const CANCEL_REASONS = ['إلغاء من الأسرة', 'إلغاء من المعلمة', 'امتحانات', 'مرض', 'إجازة', 'ظرف طارئ', 'مشكلة إنترنت / تقنية', 'لم يحضر', 'اتأجلت لميعاد تاني', 'اتسجلت بالغلط', 'أخرى'];

const SESSION_REF = { type: 'STRING', description: 'كود الحصة الموجودة من "حصص الفترة" (زي X12)' };
export const SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING', description: 'رد قصير بالعامية المصرية: فهمت إيه وهتعمل إيه' },
    questions: { type: 'ARRAY', items: { type: 'STRING' }, description: 'أسئلة مفتوحة بس لو مفيش اختيارات واضحة تتعرض' },
    choices: { type: 'ARRAY', description: 'لما تحتار بين احتمالات: سؤال قصير + من 2 لـ 4 إجابات جاهزة مكتوبة كأن المشرفة هي اللي بتقولها (مثلاً "قصدي مس إيمان بتاعة العلوم"، "ساعتين من 2 لـ 4"). المشرفة هتدوس على واحدة وهتتبعتلك كرسالة.',
      items: { type: 'OBJECT', properties: { question: { type: 'STRING' }, options: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['question', 'options'] } },
    new_tutors: { type: 'ARRAY', description: 'معلمين اتذكروا في الرسالة ومش موجودين في قايمة المعلمين خالص (مش اسم قريب من معلم موجود)',
      items: { type: 'OBJECT', properties: { name: { type: 'STRING', description: 'الاسم زي ما اتكتب من غير مس/مستر' }, subject: { type: 'STRING', nullable: true }, students: { type: 'ARRAY', items: { type: 'STRING' }, description: 'أسامي الطلبة اللي حصصهم معاه في الرسالة' } }, required: ['name', 'students'] } },
    new_students: { type: 'ARRAY', description: 'طلاب اتذكروا في الرسالة ومش موجودين في قايمة الطلاب بالاسم ده بالظبط (اسم قريب زي ليان/ليليان مش هو نفسه). ما تحطش حصصهم في add_sessions.',
      items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, family_hint: { type: 'STRING', nullable: true, description: 'اسم الأسرة/ولي الأمر لو اتقال (أم ليان)' }, grade: { type: 'STRING', nullable: true }, subject: { type: 'STRING', nullable: true }, tutor: { type: 'STRING', nullable: true, description: 'كود المعلم لو معروف' }, trial: { type: 'BOOLEAN', nullable: true } }, required: ['name'] } },
    add_sessions: {
      type: 'ARRAY', description: 'حصص جديدة مش موجودة في حصص الفترة — حصة لكل سطر في الجدول',
      items: { type: 'OBJECT', properties: {
        student: { type: 'STRING', description: 'كود الطالب (S3)' },
        tutor: { type: 'STRING', description: 'كود المعلم (T5)' },
        date: { type: 'STRING', description: 'YYYY-MM-DD' },
        time: { type: 'STRING', description: 'HH:MM بتوقيت مصر 24 ساعة' },
        subject: { type: 'STRING' },
        duration_minutes: { type: 'INTEGER' },
        kind: { type: 'STRING', enum: ['regular', 'trial', 'revision'] },
        family_block: { type: 'BOOLEAN', description: 'حصة للإخوات مع بعض (بتتحسب مرة واحدة بالمدة)' },
        status: { type: 'STRING', enum: ['scheduled', 'done'], description: 'done لو الحصة اتعملت خلاص' },
        actual_minutes: { type: 'INTEGER', nullable: true },
        tutor_rate_egp: { type: 'NUMBER', nullable: true, description: 'بس لو اتقال سعر المعلم صراحة' },
        student_price: { type: 'NUMBER', nullable: true, description: 'بس لو اتقال سعر الأسرة صراحة' },
        report_no: { type: 'INTEGER', nullable: true, description: 'رقم الحصة من تقرير المعلمة (🔢 رقم الحصة) لو الرسالة تقرير' },
        repeat_until: { type: 'STRING', nullable: true, description: 'للمواعيد الثابتة بس: آخر تاريخ YYYY-MM-DD (date = أول حصة)' },
        repeat_weekdays: { type: 'ARRAY', items: { type: 'INTEGER' }, nullable: true, description: 'أيام التكرار 0=الأحد 1=الاتنين 2=التلات 3=الأربع 4=الخميس 5=الجمعة 6=السبت. فاضي/null = كل يوم' },
        note: { type: 'STRING', nullable: true },
      }, required: ['student', 'tutor', 'date', 'time', 'subject', 'duration_minutes', 'kind', 'family_block', 'status'],
      propertyOrdering: ['student', 'tutor', 'subject', 'date', 'time', 'duration_minutes', 'kind', 'family_block', 'status', 'actual_minutes', 'tutor_rate_egp', 'student_price', 'report_no', 'repeat_until', 'repeat_weekdays', 'note'] },
    },
    status_changes: {
      type: 'ARRAY', description: 'تغيير حالة حصة موجودة: تمت أو اتلغت',
      items: { type: 'OBJECT', properties: {
        session: SESSION_REF,
        status: { type: 'STRING', enum: ['done', 'cancelled_by_student', 'cancelled_by_tutor', 'cancelled_by_academy'] },
        actual_minutes: { type: 'INTEGER', nullable: true, description: 'المدة الفعلية لو اختلفت' },
        cancel_reason: { type: 'STRING', enum: CANCEL_REASONS, nullable: true },
        report_no: { type: 'INTEGER', nullable: true, description: 'رقم الحصة من تقرير المعلمة (🔢 رقم الحصة) لو الرسالة تقرير' },
        note: { type: 'STRING', nullable: true },
      }, required: ['session', 'status'], propertyOrdering: ['session', 'status', 'actual_minutes', 'cancel_reason', 'report_no', 'note'] },
    },
    admin_ops: {
      type: 'ARRAY', description: 'للإدارة بس: دفعة من أسرة، خصم لأسرة، تحويل لمعلم، مصروف (مرتب/رسوم)، بيانات تواصل معلم أو أسرة',
      items: { type: 'OBJECT', properties: {
        kind: { type: 'STRING', enum: ['family_payment', 'family_discount', 'tutor_payout', 'expense', 'tutor_contact', 'family_contact'] },
        family: { type: 'STRING', nullable: true, description: 'كود الأسرة (F3)' },
        tutor: { type: 'STRING', nullable: true, description: 'كود المعلم (T5)' },
        amount: { type: 'NUMBER', nullable: true, description: 'دفعة/خصم الأسرة: بعملة الأسرة · تحويل المعلم/المصروف: بالجنيه' },
        received_egp: { type: 'NUMBER', nullable: true, description: 'دفعة الأسرة: الجنيهات اللي وصلت فعلاً (لو معروفة)' },
        recv_how: { type: 'STRING', enum: ['direct', 'cash_egp', 'cash_usd'], nullable: true, description: 'دفعة الأسرة: direct = نزلت على الحساب/المحفظة · cash_egp = استلمها كاش بالجنيه من البنك · cash_usd = كاش بالدولار' },
        method: { type: 'STRING', nullable: true, description: 'مثلاً "Taptap Send → محفظة أورانج" / "InstaPay" / "محفظة"' },
        dest: { type: 'STRING', nullable: true, description: 'تحويل المعلم: الرقم اللي وصل عليه لو اتقال' },
        fee_egp: { type: 'NUMBER', nullable: true, description: 'تحويل المعلم: رسوم التحويل لو اتقالت' },
        category: { type: 'STRING', enum: ['salary', 'fees', 'marketing', 'other'], nullable: true },
        payee: { type: 'STRING', nullable: true },
        period_month: { type: 'STRING', nullable: true, description: 'المصروف عن شهر إيه YYYY-MM' },
        date: { type: 'STRING', nullable: true, description: 'YYYY-MM-DD لو اتقال يوم تاني غير النهارده' },
        phone: { type: 'STRING', nullable: true }, whatsapp_group: { type: 'STRING', nullable: true }, meeting_link: { type: 'STRING', nullable: true },
        pay_type: { type: 'STRING', enum: ['wallet', 'instapay', 'bank'], nullable: true }, pay_number: { type: 'STRING', nullable: true },
        new_name: { type: 'STRING', nullable: true, description: 'اسم المعلم الكامل لو اتقال (حورية العزيزي)' },
        acquisition: { type: 'STRING', nullable: true, description: 'الأسرة جت منين (إحالة من أسرة …)' },
        note: { type: 'STRING', nullable: true },
      }, required: ['kind'] },
    },
    updates: {
      type: 'ARRAY', description: 'تعديل حصة موجودة: ميعاد/مدة/معلم/مادة',
      items: { type: 'OBJECT', properties: {
        session: SESSION_REF,
        date: { type: 'STRING', nullable: true }, time: { type: 'STRING', nullable: true },
        duration_minutes: { type: 'INTEGER', nullable: true }, tutor: { type: 'STRING', nullable: true },
        subject: { type: 'STRING', nullable: true }, tutor_rate_egp: { type: 'NUMBER', nullable: true }, note: { type: 'STRING', nullable: true },
      }, required: ['session'], propertyOrdering: ['session', 'date', 'time', 'duration_minutes', 'tutor', 'subject', 'tutor_rate_egp', 'note'] },
    },
  },
  required: ['reply', 'questions', 'add_sessions', 'status_changes', 'updates'],
  propertyOrdering: ['questions', 'choices', 'new_tutors', 'new_students', 'add_sessions', 'status_changes', 'updates', 'admin_ops', 'reply'],
};

