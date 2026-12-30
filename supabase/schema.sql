create table public.tracks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  path text not null,
  settings jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.tracks enable row level security;
create policy "own tracks" on public.tracks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into storage.buckets (id, name, public) values ('tracks', 'tracks', false);
create policy "own files" on storage.objects for all to authenticated
  using (bucket_id = 'tracks' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'tracks' and (storage.foldername(name))[1] = auth.uid()::text);
