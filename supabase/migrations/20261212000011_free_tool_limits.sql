-- Free tools on the marketing site: daily usage limits for the tools that call outside services
-- (AI name ideas, domain lookups), and a check for whether a free web address is still free.

create table if not exists public.tool_hits (
  day date not null default current_date,
  tool text not null,
  who text not null,
  n integer not null default 0,
  primary key (day, tool, who)
);
alter table public.tool_hits enable row level security;
-- No policies: only the function below reads or writes it.

-- Counts one use. False when this visitor (p_who, a hash made on the server) or everyone together
-- has reached today's limit for the tool.
create or replace function public.tool_hit(p_tool text, p_who text, p_limit integer, p_global integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_mine integer;
begin
  if p_tool !~ '^[a-z-]{1,40}$' or p_who is null or length(p_who) not between 8 and 80
     or p_limit not between 1 and 1000 or p_global not between 1 and 100000 then
    return false;
  end if;
  if random() < 0.01 then
    delete from tool_hits where day < current_date - 7;
  end if;
  select coalesce(sum(n), 0) into v_total from tool_hits where day = current_date and tool = p_tool;
  if v_total >= p_global then
    return false;
  end if;
  insert into tool_hits (day, tool, who, n) values (current_date, p_tool, p_who, 1)
  on conflict (day, tool, who) do update set n = tool_hits.n + 1
  returning n into v_mine;
  return v_mine <= p_limit;
end;
$$;
revoke all on function public.tool_hit(text, text, integer, integer) from public;
grant execute on function public.tool_hit(text, text, integer, integer) to anon, authenticated;

-- Whether "<name>.caspa.website" is free to use. Only says yes or no.
create or replace function public.site_name_free(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_name ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'
     and not exists (select 1 from sites where slug = p_name);
$$;
revoke all on function public.site_name_free(text) from public;
grant execute on function public.site_name_free(text) to anon, authenticated;
