begin;

create schema if not exists private;
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);
create table private.leads (
  report_id uuid primary key references public.reports(id) on delete cascade,
  created_at timestamptz not null default now(),
  email text not null check (length(email) between 3 and 254),
  company text check (length(company) <= 120),
  job_role text check (length(job_role) <= 80),
  spend_band text,
  interest text not null check (interest in ('report','alerts','consult'))
);

alter table public.reports enable row level security;
alter table private.leads enable row level security;
revoke all on public.reports, private.leads from public, anon, authenticated, service_role;
grant select (id, snapshot) on public.reports to service_role;

-- Only the trusted application can invoke this fixed transaction.
create function public.save_report(payload jsonb, contact jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare report_key uuid;
begin
  insert into public.reports(snapshot) values (payload) returning id into report_key;
  if contact is not null then
    insert into private.leads(report_id, email, company, job_role, spend_band, interest)
    values (report_key, contact->>'email', nullif(contact->>'company',''),
      nullif(contact->>'role',''), nullif(contact->>'spend',''), contact->>'interest');
  end if;
  return report_key;
end;
$$;
revoke all on function public.save_report(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.save_report(jsonb,jsonb) to service_role;
commit;
