-- لوحة التذكيرات: مين اتبعتله تذكير في يوم معين (مشترك بين المشرفين) + مين عنده إشعارات البوابة
create table if not exists public.reminder_sent (
  day date not null, kind text not null check (kind in ('family','tutor')), target uuid not null,
  sent_by uuid default auth.uid(), sent_at timestamptz not null default now(),
  primary key (day, kind, target));
alter table public.reminder_sent enable row level security;
create policy rs_sel on public.reminder_sent for select to authenticated using (public.is_active_supervisor());
create policy rs_ins on public.reminder_sent for insert to authenticated with check (public.is_active_supervisor());
create policy rs_del on public.reminder_sent for delete to authenticated using (public.is_active_supervisor());
-- reminder_board(p_day) — SECURITY DEFINER للمشرفين بس (انظر قاعدة البيانات للتعريف الكامل)
