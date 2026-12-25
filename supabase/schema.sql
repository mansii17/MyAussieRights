-- MyAussieRights database setup.
-- Paste this whole file into Supabase > SQL Editor and press Run. Safe to run again.

create extension if not exists vector with schema extensions;

-- 1. Knowledge base -----------------------------------------------------------

create table if not exists public.documents (
  id          text primary key,
  category    text not null,
  title       text not null,
  source_name text not null,
  url         text not null,
  checked     date not null,
  content     text not null,
  embedding   extensions.vector(1536) not null
);

create or replace function public.match_documents(
  query_embedding extensions.vector(1536),
  match_count int default 6
)
returns table (
  id text, category text, title text, source_name text,
  url text, checked date, content text, similarity float
)
language sql stable
set search_path = public, extensions
as $$
  select d.id, d.category, d.title, d.source_name, d.url, d.checked, d.content,
         1 - (d.embedding <=> query_embedding) as similarity
  from public.documents d
  order by d.embedding <=> query_embedding
  limit least(match_count, 20);
$$;

-- 2. Rate limiting, so strangers can't run up the AI bill ----------------------

create table if not exists public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (key, window_start)
);

-- Counts one request. Returns false once `max_hits` is exceeded in the window.
create or replace function public.hit_rate_limit(
  limit_key text, max_hits int, window_seconds int
)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  bucket timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  total int;
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';

  insert into public.rate_limits as r (key, window_start, hits)
  values (limit_key, bucket, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into total;

  return total <= max_hits;
end;
$$;

-- 3. Only the website's server (secret key) may touch any of this --------------

alter table public.documents enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.documents, public.rate_limits from anon, authenticated;
revoke execute on function public.match_documents(extensions.vector, int) from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on public.documents, public.rate_limits to service_role;
grant execute on function public.match_documents(extensions.vector, int) to service_role;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
