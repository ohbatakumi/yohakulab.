-- 秘書室のデータ置き場。ログインした本人の行だけを読み書きできる。何度実行してもよい。
create table if not exists public.yl_desk_items (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  c text not null check (c in ('projects','tasks','orders','people','docs','events')),
  id text not null check (length(id) between 1 and 64),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 60000),
  updated_at timestamptz not null default now(),
  primary key (owner, c, id)
);
alter table public.yl_desk_items enable row level security;
revoke all on public.yl_desk_items from anon, authenticated;
grant select, insert, update, delete on public.yl_desk_items to authenticated;
drop policy if exists yl_desk_own on public.yl_desk_items;
create policy yl_desk_own on public.yl_desk_items for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

create or replace function public.yl_desk_merge(p_c text, p_id text, p_patch jsonb)
returns jsonb language sql security invoker set search_path = public as $$
  update public.yl_desk_items set data = data || p_patch, updated_at = now()
  where owner = auth.uid() and c = p_c and id = p_id returning data;
$$;
revoke all on function public.yl_desk_merge(text, text, jsonb) from public, anon;
grant execute on function public.yl_desk_merge(text, text, jsonb) to authenticated;
