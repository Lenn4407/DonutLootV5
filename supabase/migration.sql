create table if not exists site_settings (
  id text primary key,
  value jsonb not null default 'false'::jsonb,
  updated_at timestamptz default now()
);

insert into site_settings (id, value) values ('maintenance', 'false'::jsonb)
on conflict (id) do nothing;

alter table site_settings enable row level security;

create policy "Service role full access"
  on site_settings for all
  using (true)
  with check (true);
