-- Additive, service-only storage. Does not modify existing CZ application data.
create table if not exists public.administration_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.administration_state enable row level security;
revoke all on public.administration_state from public, anon, authenticated;
grant all on public.administration_state to service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('administration-private', 'administration-private', false, 15728640,
array['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update set public = false;

-- A restrictive policy also blocks this bucket if the existing project has
-- broad permissive Storage policies. Other buckets retain their existing rules.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage'
    and tablename = 'objects' and policyname = 'administration_private_server_only') then
    create policy administration_private_server_only on storage.objects
      as restrictive for all to anon, authenticated
      using (bucket_id <> 'administration-private')
      with check (bucket_id <> 'administration-private');
  end if;
end $$;
