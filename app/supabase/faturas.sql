-- Rode no Supabase (SQL Editor) DEPOIS do schema.sql
create table cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null, bank text,
  closing_day int not null check (closing_day between 1 and 31),
  due_day int not null check (due_day between 1 and 31)
);
create table installments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  description text not null, category text,
  card_id uuid references cards on delete set null,
  total numeric not null check (total > 0),
  n int not null check (n > 0),
  start_month text not null,
  paid_ahead int not null default 0
);
alter table expenses add column card_id uuid references cards on delete set null;

do $$ declare t text; begin
  foreach t in array array['cards','installments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own_%1$s" on %1$I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;
