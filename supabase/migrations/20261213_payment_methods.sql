-- طرق الدفع اللي بتظهر لولي الأمر في البوابة (بدل لينك دفع): حساب بنكي / إنستاباي / محفظة — مع زرار نسخ لكل قيمة
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  title text not null, icon text default '💳',
  fields jsonb not null default '[]',      -- [{"label":"IBAN","value":"EG.."}]
  note text, countries text[], currencies text[],   -- null = الكل
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz default now()
);
alter table public.payment_methods enable row level security;
create policy pm_read on public.payment_methods for select using (public.is_active_supervisor());
create policy pm_admin on public.payment_methods for all
  using (exists (select 1 from supervisors s where s.id = auth.uid() and s.role = 'admin' and s.active))
  with check (exists (select 1 from supervisors s where s.id = auth.uid() and s.role = 'admin' and s.active));
create or replace function public.parent_payment_methods(p_token text)
returns table(id uuid, title text, icon text, fields jsonb, note text)
language sql stable security definer set search_path to 'public' as $$
  select m.id, m.title, m.icon, m.fields, m.note
  from parent_links l join families f on f.id = l.family_id
  join payment_methods m on m.active
    and (m.countries is null or f.country::text = any(m.countries))
    and (m.currencies is null or f.currency::text = any(m.currencies))
  where l.token = p_token and not l.revoked and coalesce(f.portal_finance, true)
  order by m.sort, m.created_at;
$$;
grant execute on function public.parent_payment_methods(text) to anon, authenticated;
