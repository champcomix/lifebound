-- LIFEBOUND Rise of the Kin - Supabase Postgres backend
-- Run once in Supabase SQL Editor. All multiplayer turns and rewards use server-side transactions.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null default 'Kin Keeper',
  kin text not null default 'nyxara' check (kin in ('nyxara','longwei','anukhet','veyra','zyphren')),
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 100 check (coins >= 0),
  food integer not null default 3 check (food >= 0),
  bond integer not null default 0 check (bond >= 0),
  hunger integer not null default 75 check (hunger between 0 and 100),
  energy integer not null default 95 check (energy between 0 and 100),
  happiness integer not null default 82 check (happiness between 0 and 100),
  step_goal integer not null default 6000 check (step_goal between 500 and 30000),
  last_pet_at timestamptz,
  last_rest_at timestamptz,
  qualifying_days integer not null default 0 check (qualifying_days between 0 and 66),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint handle_length check (char_length(handle) between 1 and 24)
);
-- Extra bond counters for 1 XP per 25 presses, max 10 XP/day.
alter table public.players add column if not exists bond_press_count integer not null default 0;
alter table public.players add column if not exists bond_press_day date;
alter table public.players add column if not exists bond_xp_today integer not null default 0;

create table if not exists public.quest_claims (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  quest_id text not null,
  day date not null default (now() at time zone 'utc')::date,
  xp_awarded integer not null,
  created_at timestamptz not null default now()
);
create index if not exists claims_player_date on public.quest_claims (player_id,day);
create table if not exists public.step_claims (
  player_id uuid not null references public.players(id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  best_steps integer not null default 0,
  xp_awarded integer not null default 0,
  primary key (player_id,day)
);
create table if not exists public.battles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host uuid not null references public.players(id),
  guest uuid references public.players(id),
  host_kin text not null,
  guest_kin text,
  host_hp integer not null default 100,
  guest_hp integer not null default 100,
  host_guard boolean not null default false,
  guest_guard boolean not null default false,
  next_actor uuid references public.players(id),
  winner uuid references public.players(id),
  status text not null default 'waiting' check (status in ('waiting','active','finished')),
  turn integer not null default 0,
  events jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint not_self_battle check (guest is null or guest <> host)
);
alter table public.battles add column if not exists host_level integer not null default 1;
alter table public.battles add column if not exists guest_level integer not null default 1;
create index if not exists battle_host_idx on public.battles (host);
create index if not exists battle_guest_idx on public.battles (guest);
create table if not exists public.duos (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  kind text not null check (kind in ('hike','game','clean','create','walk')),
  host uuid not null references public.players(id),
  guest uuid references public.players(id),
  host_kin text not null default 'nyxara',
  guest_kin text,
  host_done boolean not null default false,
  guest_done boolean not null default false,
  status text not null default 'waiting' check (status in ('waiting','active','finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint no_self_duo check (guest is null or guest <> host)
);

alter table public.duos add column if not exists host_kin text not null default 'nyxara';
alter table public.duos add column if not exists guest_kin text;

-- Shared quest board; only non-sensitive quest names/categories are public.
create table if not exists public.community_quests (
 id bigint generated always as identity primary key,
 author uuid not null references public.players(id) on delete cascade,
 name text not null,
 category text not null,
 mode text not null check (mode in ('check','timer','photo')),
 is_visible boolean not null default true,
 created_at timestamptz not null default now()
);
create index if not exists community_quests_recent on public.community_quests(created_at desc);
create table if not exists public.quest_reports (
 quest_id bigint not null references public.community_quests(id) on delete cascade,
 reporter uuid not null references public.players(id) on delete cascade,
 primary key(quest_id, reporter)
);

alter table public.players enable row level security;
alter table public.quest_claims enable row level security;
alter table public.step_claims enable row level security;
alter table public.battles enable row level security;
alter table public.duos enable row level security;
alter table public.community_quests enable row level security;
alter table public.quest_reports enable row level security;

-- Public gamer profiles are only non-sensitive: no email, location, photos, or financial data.
drop policy if exists player_visible on public.players;
create policy player_visible on public.players for select to authenticated using (id = (select auth.uid()));
drop policy if exists player_edit on public.players;
create policy player_edit on public.players for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists claim_owner on public.quest_claims;
create policy claim_owner on public.quest_claims for select to authenticated using (player_id = (select auth.uid()));
drop policy if exists step_owner on public.step_claims;
create policy step_owner on public.step_claims for select to authenticated using (player_id = (select auth.uid()));
drop policy if exists battle_participant on public.battles;
create policy battle_participant on public.battles for select to authenticated using (host = (select auth.uid()) or guest = (select auth.uid()));
drop policy if exists duo_participant on public.duos;
create policy duo_participant on public.duos for select to authenticated using (host = (select auth.uid()) or guest = (select auth.uid()));

drop policy if exists quests_viewable on public.community_quests;
create policy quests_viewable on public.community_quests for select to authenticated using (is_visible);

-- Critical: clients can edit their name and Kin choice, NOT XP, records, victories, or battles.
revoke all on public.players, public.quest_claims, public.step_claims, public.battles, public.duos, public.community_quests, public.quest_reports from anon, authenticated;
grant select on public.players, public.quest_claims, public.step_claims, public.battles, public.duos, public.community_quests to authenticated;
grant update (handle, kin, step_goal) on public.players to authenticated;

create or replace function public.setup_player()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.players(id,handle) values (new.id, 'Keeper ' || upper(left(new.id::text,4))) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created_lifebound on auth.users;
create trigger on_auth_user_created_lifebound after insert on auth.users for each row execute function public.setup_player();

-- Account bootstrap supports older auth users and is idempotent.
create or replace function public.my_player()
returns public.players language plpgsql security definer set search_path = public, pg_temp as $$
declare p public.players; u uuid := auth.uid();
begin
  if u is null then raise exception 'Please sign in'; end if;
  insert into public.players(id,handle) values(u,'Keeper ' || upper(left(u::text,4))) on conflict (id) do nothing;
  select * into p from public.players where id=u;
  return p;
end $$;

-- Immutable progression costs. Evolution unlocks by LEVEL only: 22 / 44 / 66.
create or replace function public.xp_level(p_xp integer)
returns integer language plpgsql immutable set search_path = public, pg_temp as $$
declare lvl integer := 1; target integer := 0; cost integer;
begin
 while lvl < 66 loop
  cost := case when lvl <=10 then 250 when lvl <=20 then 500 when lvl <=30 then 1000 when lvl <=40 then 1500 else 2000 end;
  if p_xp < target + cost then exit; end if;
  target := target + cost; lvl := lvl + 1;
 end loop;
 return lvl;
end $$;

-- Public leaderboard returns only the intentionally public fields, not full profiles.
create or replace function public.kin_leaderboard()
returns table(handle text, kin text, xp integer, wins integer)
language sql security definer set search_path = public, pg_temp as $$
 select p.handle, p.kin, p.xp, p.wins from public.players p
 where p.xp > 0 order by p.xp desc, p.wins desc, p.created_at asc limit 30;
$$;

create or replace function public.publish_community_quest(p_name text,p_category text,p_mode text)
returns public.community_quests language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); result public.community_quests; cleaned text := trim(p_name);
begin
 if u is null then raise exception 'Sign in first'; end if;
 if char_length(cleaned) not between 3 and 55 then raise exception 'Quest must be 3–55 characters'; end if;
 if p_category not in ('Learning','Fitness','Home','Care','Social','Creativity') then raise exception 'Invalid category'; end if;
 if p_mode not in ('check','timer','photo') then raise exception 'Invalid verification choice'; end if;
 if cleaned ~* '(https?://|www\.|@|\+?[0-9]{3}[- .]?[0-9]{3}[- .]?[0-9]{4}|nude|sext|steal|self.harm|hurt someone)' then
   raise exception 'Public quests cannot contain links, contact details, or unsafe instructions';
 end if;
 perform public.my_player();
 if (select count(*) from public.community_quests where author=u and created_at > now()-interval '24 hours')>=2 then
  raise exception 'You can publish two shared quests per 24 hours';
 end if;
 insert into public.community_quests(author,name,category,mode) values(u,cleaned,p_category,p_mode) returning * into result;
 return result;
end $$;

create or replace function public.report_community_quest(p_id bigint)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid();
begin
 if u is null then raise exception 'Sign in first'; end if;
 insert into public.quest_reports(quest_id,reporter) values(p_id,u) on conflict do nothing;
 if (select count(*) from public.quest_reports where quest_id=p_id)>=3 then
   update public.community_quests set is_visible=false where id=p_id;
 end if;
end $$;

create or replace function public.claim_quest(p_quest text, p_bonus integer default 0)
returns public.players language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'utc')::date;
        base integer; award integer; count_quest integer; count_total integer; previous integer;
begin
  if u is null then raise exception 'Sign in first'; end if;
  perform public.my_player();
  case p_quest
    when 'dishes' then base := 35;
    when 'room' then base := 45;
    when 'shower' then base := 20;
    when 'teeth' then base := 15;
    when 'move' then base := 35;
    when 'read' then base := 35;
    when 'save' then base := 40;
    when 'meal' then base := 25;
    when 'sleep' then base := 25;
    else
      if p_quest ~ '^shared:[0-9]{1,18}$'
         and exists(select 1 from public.community_quests where is_visible=true and id=substring(p_quest from 8)::bigint)
         then base := 25;
      elsif p_quest ~ '^custom:[a-zA-Z0-9_-]{1,36}$' then base := 25;
      else raise exception 'Unknown quest'; end if;
  end case;
  if p_bonus is null or p_bonus < 0 or p_bonus > 35 or (p_quest <> 'meal' and p_bonus <> 0) then
    raise exception 'Invalid quest bonus';
  end if;
  -- Lock player row to serialize simultaneous requests and prevent reward double-spend.
  perform 1 from public.players where id=u for update;
  select count(*) into count_quest from public.quest_claims where player_id=u and day=d and quest_id=p_quest;
  select count(*) into count_total from public.quest_claims where player_id=u and day=d;
  if count_quest >= (case when p_quest like 'custom:%' or p_quest like 'shared:%' then 1 else 2 end) then raise exception 'Quest daily limit reached'; end if;
  if count_total >= 8 then raise exception 'Eight quests per day maximum'; end if;
  award := base + p_bonus;
  insert into public.quest_claims (player_id,quest_id,day,xp_awarded) values(u,p_quest,d,award);

  update public.players set xp=xp+award, coins=coins+greatest(3,award/5),
    food=food+1, bond=bond+1+(case when p_quest='meal' then 2 else 0 end),
    hunger=case when p_quest='meal' then least(100,hunger+22) else greatest(0,hunger-1) end,
    happiness=case when p_quest='meal' then least(100,happiness+7) else happiness end,
    energy=greatest(20,energy-1),
    updated_at=now() where id=u;
  return (select p from public.players p where id=u);
end $$;

create or replace function public.claim_steps(p_steps integer)
returns public.players language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); d date := (now() at time zone 'utc')::date; before_xp integer; after_xp integer;
begin
  if u is null then raise exception 'Sign in first'; end if;
  if p_steps < 0 or p_steps > 100000 then raise exception 'Invalid step total'; end if;
  perform public.my_player();
  perform 1 from public.players where id=u for update;
  insert into public.step_claims(player_id,day,best_steps,xp_awarded) values(u,d,0,0) on conflict do nothing;
  select xp_awarded into before_xp from public.step_claims where player_id=u and day=d for update;
  after_xp := least(80,(p_steps / 1000)*10);
  if after_xp > before_xp then
    update public.step_claims set best_steps=greatest(best_steps,p_steps),xp_awarded=after_xp where player_id=u and day=d;
    update public.players set xp=xp+after_xp-before_xp,updated_at=now() where id=u;
  end if;
  return (select p from public.players p where id=u);
end $$;

create or replace function public.feed_kin()
returns public.players language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Sign in first'; end if;
  update public.players set food=food-1,bond=bond+2,xp=xp+5,
    hunger=least(100,hunger+24),happiness=least(100,happiness+5),updated_at=now() where id=u and food > 0;
  if not found then raise exception 'No food left'; end if;
  return (select p from public.players p where id=u);
end $$;

create or replace function public.care_kin(p_action text)
returns public.players language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); p public.players; day_utc date := (now() at time zone 'utc')::date;
        new_count integer; earned integer; already integer;
begin
 if u is null then raise exception 'Sign in first'; end if;
 if p_action not in ('pet','rest') then raise exception 'Unknown care action'; end if;
 select * into p from public.players where id=u for update;
 if not found then raise exception 'Player not found'; end if;
 if p_action='pet' then
  new_count := p.bond_press_count+1;
  already := case when p.bond_press_day=day_utc then p.bond_xp_today else 0 end;
  earned := case when new_count%25=0 and already<10 then 1 else 0 end;
  update public.players set bond_press_count=new_count,bond_press_day=day_utc,
    bond_xp_today=already+earned,bond=bond+1,xp=xp+earned,
    happiness=least(100,happiness+1),updated_at=now() where id=u;
 else
  if p.last_rest_at is not null and p.last_rest_at>now()-interval '30 minutes' then raise exception 'Rest reward is on cooldown'; end if;
  update public.players set energy=least(100,energy+20),last_rest_at=now(),updated_at=now() where id=u;
 end if;
 return (select p from public.players p where id=u);
end $$;

create or replace function public.create_battle(p_kin text)
returns public.battles language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); b public.battles;
begin
  if u is null then raise exception 'Sign in first'; end if;
  if p_kin not in ('nyxara','longwei','anukhet','veyra','zyphren') then raise exception 'Unknown Kin'; end if;
  perform public.my_player();
  insert into public.battles(code,host,host_kin,host_level)
  values(upper(left(replace(gen_random_uuid()::text,'-',''),8)),u,
  (select kin from public.players where id=u),(select public.xp_level(xp) from public.players where id=u)) returning * into b;
  return b;
end $$;

create or replace function public.join_battle(p_code text,p_kin text)
returns public.battles language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); b public.battles;
begin
  if u is null then raise exception 'Sign in first'; end if;
  if p_kin not in ('nyxara','longwei','anukhet','veyra','zyphren') then raise exception 'Unknown Kin'; end if;
  perform public.my_player();
  select * into b from public.battles where code=upper(trim(p_code)) for update;
  if not found or b.status <> 'waiting' or b.host=u then raise exception 'Battle code unavailable'; end if;
  update public.battles set guest=u,guest_kin=(select kin from public.players where id=u),guest_level=(select public.xp_level(xp) from public.players where id=u),next_actor=host,status='active',updated_at=now(),events='[{"text":"Battle started!"}]'::jsonb where id=b.id returning * into b;
  return b;
end $$;

create or replace function public.play_battle_turn(p_code text,p_move text)
returns public.battles language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); b public.battles; damage integer := 0; power integer := 0;
        att_kin text; def_kin text; att_type text; def_type text; strength text;
        this_level integer; req integer := 1; msg text; win uuid; mult numeric := 1;
begin
 if u is null then raise exception 'Sign in first'; end if;
 if p_move not in ('strike','surge','burst','rend','special','guard','heal') then raise exception 'Invalid move'; end if;
 select * into b from public.battles where code=upper(trim(p_code)) for update;
 if not found or b.status <> 'active' then raise exception 'Battle is not active'; end if;
 if b.next_actor <> u then raise exception 'Not your turn'; end if;
 if b.turn >= 150 then raise exception 'Turn limit reached'; end if;
 this_level := case when u=b.host then b.host_level else b.guest_level end;
 req := case p_move when 'surge' then 15 when 'burst' then 30 when 'rend' then 45 when 'special' then 50 else 1 end;
 if this_level < req then raise exception 'Move unlocks at level %',req; end if;
 power := case p_move when 'strike' then 12 when 'surge' then 17 when 'burst' then 23 when 'rend' then 28 when 'special' then 35 else 0 end;
 att_kin := case when u=b.host then b.host_kin else b.guest_kin end;
 def_kin := case when u=b.host then b.guest_kin else b.host_kin end;
 att_type := case att_kin when 'nyxara' then 'Shadow' when 'longwei' then 'Astral' when 'anukhet' then 'Spirit' when 'veyra' then 'Phantom' else 'Mind' end;
 def_type := case def_kin when 'nyxara' then 'Shadow' when 'longwei' then 'Astral' when 'anukhet' then 'Spirit' when 'veyra' then 'Phantom' else 'Mind' end;
 strength := case att_type when 'Shadow' then 'Mind' when 'Mind' then 'Spirit' when 'Spirit' then 'Phantom' when 'Phantom' then 'Astral' else 'Shadow' end;
 if strength=def_type then mult:=1.35;
 elsif (case def_type when 'Shadow' then 'Mind' when 'Mind' then 'Spirit' when 'Spirit' then 'Phantom' when 'Phantom' then 'Astral' else 'Shadow' end)=att_type then mult:=0.75; end if;
 if power>0 then damage:=greatest(1,round((power+floor(random()*7)::int+this_level/12)*mult)::int);end if;
 if u=b.host then
  if p_move='heal' then b.host_hp:=least(100,b.host_hp+20);
  elsif p_move='guard' then b.host_guard:=true;
  else
   if b.guest_guard then damage:=greatest(1,damage/2);b.guest_guard:=false;end if;
   b.guest_hp:=greatest(0,b.guest_hp-damage);
  end if;
  b.next_actor:=b.guest;
  if b.guest_hp=0 then win:=b.host;end if;
 else
  if p_move='heal' then b.guest_hp:=least(100,b.guest_hp+20);
  elsif p_move='guard' then b.guest_guard:=true;
  else
   if b.host_guard then damage:=greatest(1,damage/2);b.host_guard:=false;end if;
   b.host_hp:=greatest(0,b.host_hp-damage);
  end if;
  b.next_actor:=b.host;
  if b.host_hp=0 then win:=b.guest;end if;
 end if;
 msg:=case p_move when 'strike' then 'Strike' when 'surge' then 'Pulse' when 'burst' then 'Breaker' when 'rend' then 'Rift' when 'special' then 'Signature power' when 'guard' then 'Guard' else 'Recover' end;
 if mult>1 and damage>0 then msg:=msg||' — super effective!';end if;
 if mult<1 and damage>0 then msg:=msg||' — resisted';end if;
 b.turn:=b.turn+1;
 if win is not null then
  b.winner:=win;b.status:='finished';b.next_actor:=null;
  update public.players set wins=wins+1,xp=xp+40,coins=coins+20 where id=win;
  update public.players set losses=losses+1,xp=xp+10 where id=(case when win=b.host then b.guest else b.host end);
 end if;
 b.events:=(b.events || jsonb_build_array(jsonb_build_object('move',p_move,'actor',u,'damage',damage,'text',msg,'turn',b.turn)));
 if b.turn > 30 then b.events=(select coalesce(jsonb_agg(value),'[]'::jsonb) from (select value from jsonb_array_elements(b.events) with ordinality arr(value,ordinality) order by ordinality desc limit 25) last_events);end if;
 update public.battles set host_hp=b.host_hp,guest_hp=b.guest_hp,host_guard=b.host_guard,guest_guard=b.guest_guard,next_actor=b.next_actor,winner=b.winner,status=b.status,turn=b.turn,events=b.events,updated_at=now() where id=b.id returning * into b;
 return b;
end $$;

create or replace function public.create_duo(p_kind text)
returns public.duos language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid:=auth.uid(); d public.duos;
begin
 if u is null then raise exception 'Sign in first'; end if;
 if p_kind not in ('hike','game','clean','create','walk') then raise exception 'Unknown activity'; end if;
 perform public.my_player();
 insert into public.duos(code,kind,host,host_kin) values(upper(left(replace(gen_random_uuid()::text,'-',''),8)),p_kind,u,(select kin from public.players where id=u)) returning * into d;
 return d;
end $$;
create or replace function public.join_duo(p_code text)
returns public.duos language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid:=auth.uid(); d public.duos;
begin
 if u is null then raise exception 'Sign in first'; end if;
 perform public.my_player();
 select * into d from public.duos where code=upper(trim(p_code)) for update;
 if not found or d.status <> 'waiting' or d.host=u then raise exception 'Duo code unavailable'; end if;
 update public.duos set guest=u,guest_kin=(select kin from public.players where id=u),status='active',updated_at=now() where id=d.id returning * into d;
 return d;
end $$;
create or replace function public.checkin_duo(p_code text)
returns public.duos language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid:=auth.uid(); d public.duos;
begin
 if u is null then raise exception 'Sign in first'; end if;
 select * into d from public.duos where code=upper(trim(p_code)) for update;
 if not found or d.status <> 'active' or (u<>d.host and u<>d.guest) then raise exception 'Duo is not active for you'; end if;
 if u=d.host then d.host_done:=true; else d.guest_done:=true; end if;
 if d.host_done and d.guest_done then
   if (select count(*) from public.duos where status='finished' and (host=d.host or guest=d.host) and (updated_at at time zone 'utc')::date=(now() at time zone 'utc')::date)>=2
    or (select count(*) from public.duos where status='finished' and (host=d.guest or guest=d.guest) and (updated_at at time zone 'utc')::date=(now() at time zone 'utc')::date)>=2 then
     raise exception 'Daily duo reward limit reached';
   end if;
   d.status:='finished';
   update public.players set xp=xp+140,bond=bond+6,coins=coins+28,updated_at=now() where id in (d.host,d.guest);
 end if;
 update public.duos set host_done=d.host_done,guest_done=d.guest_done,status=d.status,updated_at=now() where id=d.id returning * into d;
 return d;
end $$;

-- RPCs are the only paths to trusted online rewards/turns. No user-authored profile updates to privileged fields.
revoke all on function public.xp_level(integer) from public;
revoke all on function public.kin_leaderboard() from public;
revoke all on function public.publish_community_quest(text,text,text) from public;
revoke all on function public.report_community_quest(bigint) from public;
revoke all on function public.setup_player() from public;
revoke all on function public.my_player() from public;
revoke all on function public.claim_quest(text,integer) from public;
revoke all on function public.claim_steps(integer) from public;
revoke all on function public.feed_kin() from public;
revoke all on function public.care_kin(text) from public;
revoke all on function public.create_battle(text) from public;
revoke all on function public.join_battle(text,text) from public;
revoke all on function public.play_battle_turn(text,text) from public;
revoke all on function public.create_duo(text) from public;
revoke all on function public.join_duo(text) from public;
revoke all on function public.checkin_duo(text) from public;
grant execute on function public.kin_leaderboard(),public.publish_community_quest(text,text,text),public.report_community_quest(bigint),public.xp_level(integer),public.my_player(),public.claim_quest(text,integer),public.claim_steps(integer),public.feed_kin(),public.care_kin(text),public.create_battle(text),public.join_battle(text,text),public.play_battle_turn(text,text),public.create_duo(text),public.join_duo(text),public.checkin_duo(text) to authenticated;

-- Realtime updates: Postgres Changes subscriptions require this publication and RLS.
do $$ begin alter publication supabase_realtime add table public.battles; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.duos; exception when duplicate_object then null; end $$;
