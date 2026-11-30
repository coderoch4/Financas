-- Opcional e seguro: só ADICIONA (não altera nem apaga nada existente)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
drop policy if exists "own_profile" on public.profiles;
create policy "own_profile" on public.profiles for select to authenticated using (auth.uid() = id);

insert into public.profiles (id, username)
select id, split_part(email, '@', 1) from auth.users on conflict do nothing;

create or replace function public.handle_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username) values (new.id, split_part(new.email, '@', 1)) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_profile on auth.users;
create trigger on_auth_user_profile after insert on auth.users
  for each row execute function public.handle_profile();
