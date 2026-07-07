-- Fix: 403 when creating a company.
-- INSERT..RETURNING checks the SELECT policy before the membership trigger
-- runs, so the creator must be able to see the row via created_by.
-- Run this once in the Supabase SQL editor (safe on existing data).

alter table public.companies add column if not exists created_by uuid default auth.uid();

drop policy if exists companies_select on public.companies;
create policy companies_select on public.companies
  for select using (public.is_company_member(id) or created_by = auth.uid());
