-- Supabase Database Schema for WannaWatch
-- Run this script in the Supabase SQL Editor (https://supabase.com/dashboard) to set up your database tables, triggers, and security policies.

-- Disable triggers temporarily to avoid errors if re-running
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- 1. PROFILES TABLE (linked to auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text,
  username text unique,
  email text,
  avatar_url text,
  favorite_genres text[] default '{}'::text[],
  favorite_platforms text[] default '{}'::text[],
  onboarding_completed boolean default false,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

-- Profiles Policies
drop policy if exists "Allow public read access to profiles" on public.profiles;
create policy "Allow public read access to profiles" on public.profiles
  for select using (true);

drop policy if exists "Allow users to insert their own profile" on public.profiles;
create policy "Allow users to insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Allow users to update their own profile" on public.profiles;
create policy "Allow users to update their own profile" on public.profiles
  for update using (auth.uid() = id);



-- Trigger to automatically create a profile when a new user signs up in Auth
create or replace function public.handle_new_user()
returns trigger as $$
declare
  invite_record record;
begin
  -- Insert profile
  insert into public.profiles (id, name, username, email, avatar_url, favorite_genres, favorite_platforms, onboarding_completed)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'New User'),
    coalesce(new.raw_user_meta_data->>'preferred_username', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', 'https://api.dicebear.com/7.x/adventurer/svg?seed=' || new.id::text),
    '{}'::text[],
    '{}'::text[],
    false
  );

  -- Process any pending invitations for this email
  for invite_record in select * from public.invitations where email = new.email and status = 'PENDING' loop
    insert into public.watchlist_members (watchlist_id, user_id, role)
    values (invite_record.watchlist_id, new.id, 'MEMBER')
    on conflict (watchlist_id, user_id) do nothing;
    
    update public.invitations set status = 'ACCEPTED' where id = invite_record.id;
  end loop;

  return new;
end;
$$ language plpgsql security definer;


create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- Helper functions to avoid RLS infinite recursion

create or replace function public.is_watchlist_member(watchlist_id uuid, user_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.watchlist_members m
    where m.watchlist_id = $1 and m.user_id = $2
  );
end;
$$ language plpgsql security definer;

create or replace function public.is_watchlist_owner(watchlist_id uuid, user_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.watchlists w
    where w.id = $1 and w.owner_id = $2
  );
end;
$$ language plpgsql security definer;



-- 2. WATCHLISTS TABLE
create table if not exists public.watchlists (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  is_private boolean default false not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on watchlists
alter table public.watchlists enable row level security;


-- 3. WATCHLIST MEMBERS TABLE
create table if not exists public.watchlist_members (
  id uuid default gen_random_uuid() primary key,
  watchlist_id uuid references public.watchlists(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text default 'MEMBER' not null, -- 'OWNER', 'MEMBER'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (watchlist_id, user_id)
);

-- Enable RLS on watchlist_members
alter table public.watchlist_members enable row level security;


-- Watchlist & Members Policies (Avoiding infinite recursion using simple helper checks)
drop policy if exists "Allow members to read watchlists" on public.watchlists;
create policy "Allow members to read watchlists" on public.watchlists
  for select using (
    owner_id = auth.uid() or 
    public.is_watchlist_member(id, auth.uid())
  );

drop policy if exists "Allow users to create watchlists" on public.watchlists;
create policy "Allow users to create watchlists" on public.watchlists
  for insert with check (owner_id = auth.uid());

drop policy if exists "Allow owners to update watchlists" on public.watchlists;
create policy "Allow owners to update watchlists" on public.watchlists
  for update using (owner_id = auth.uid());

drop policy if exists "Allow owners to delete watchlists" on public.watchlists;
create policy "Allow owners to delete watchlists" on public.watchlists
  for delete using (owner_id = auth.uid());

drop policy if exists "Allow members to view list memberships" on public.watchlist_members;
create policy "Allow members to view list memberships" on public.watchlist_members
  for select using (
    user_id = auth.uid() or 
    public.is_watchlist_member(watchlist_id, auth.uid()) or
    public.is_watchlist_owner(watchlist_id, auth.uid())
  );

drop policy if exists "Allow watchlist owners to add members" on public.watchlist_members;
create policy "Allow watchlist owners to add members" on public.watchlist_members
  for insert with check (
    public.is_watchlist_owner(watchlist_id, auth.uid())
  );

drop policy if exists "Allow watchlist owners to delete members" on public.watchlist_members;
create policy "Allow watchlist owners to delete members" on public.watchlist_members
  for delete using (
    public.is_watchlist_owner(watchlist_id, auth.uid())
  );



-- 4. WATCH ITEMS TABLE
create table if not exists public.watch_items (
  id uuid default gen_random_uuid() primary key,
  watchlist_id uuid references public.watchlists(id) on delete cascade not null,
  imdb_id text not null,
  title text not null,
  type text not null, -- 'MOVIE', 'TV'
  poster text,
  overview text,
  genres text,
  runtime text,
  status text default 'TO_WATCH' not null, -- 'TO_WATCH', 'WATCHING', 'WATCHED'
  tmdb_id text,
  added_by uuid references public.profiles(id) on delete cascade not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (watchlist_id, imdb_id)
);

-- Enable RLS on watch_items
alter table public.watch_items enable row level security;

-- Watch Items Policies
drop policy if exists "Allow watchlist members to read items" on public.watch_items;
create policy "Allow watchlist members to read items" on public.watch_items
  for select using (public.is_watchlist_member(watchlist_id, auth.uid()));

drop policy if exists "Allow watchlist members to insert items" on public.watch_items;
create policy "Allow watchlist members to insert items" on public.watch_items
  for insert with check (public.is_watchlist_member(watchlist_id, auth.uid()));

drop policy if exists "Allow watchlist members to update items" on public.watch_items;
create policy "Allow watchlist members to update items" on public.watch_items
  for update using (public.is_watchlist_member(watchlist_id, auth.uid()));

drop policy if exists "Allow watchlist members to delete items" on public.watch_items;
create policy "Allow watchlist members to delete items" on public.watch_items
  for delete using (public.is_watchlist_member(watchlist_id, auth.uid()));



-- 5. VOTES TABLE
create table if not exists public.votes (
  id uuid default gen_random_uuid() primary key,
  watch_item_id uuid references public.watch_items(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (watch_item_id, user_id)
);

-- Enable RLS on votes
alter table public.votes enable row level security;

-- Votes Policies
drop policy if exists "Allow watchlist members to view votes" on public.votes;
create policy "Allow watchlist members to view votes" on public.votes
  for select using (
    exists (
      select 1 from public.watch_items i
      where i.id = votes.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );

drop policy if exists "Allow watchlist members to cast votes" on public.votes;
create policy "Allow watchlist members to cast votes" on public.votes
  for insert with check (
    user_id = auth.uid() and
    exists (
      select 1 from public.watch_items i
      where i.id = votes.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );

drop policy if exists "Allow users to delete their own votes" on public.votes;
create policy "Allow users to delete their own votes" on public.votes
  for delete using (user_id = auth.uid());



-- 6. COMMENTS TABLE
create table if not exists public.comments (
  id uuid default gen_random_uuid() primary key,
  watch_item_id uuid references public.watch_items(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on comments
alter table public.comments enable row level security;

-- Comments Policies
drop policy if exists "Allow watchlist members to view comments" on public.comments;
create policy "Allow watchlist members to view comments" on public.comments
  for select using (
    exists (
      select 1 from public.watch_items i
      where i.id = comments.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );

drop policy if exists "Allow watchlist members to post comments" on public.comments;
create policy "Allow watchlist members to post comments" on public.comments
  for insert with check (
    user_id = auth.uid() and
    exists (
      select 1 from public.watch_items i
      where i.id = comments.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );

drop policy if exists "Allow users to delete their own comments" on public.comments;
create policy "Allow users to delete their own comments" on public.comments
  for delete using (user_id = auth.uid());



-- 7. ACTIVITIES TABLE
create table if not exists public.activities (
  id uuid default gen_random_uuid() primary key,
  watchlist_id uuid references public.watchlists(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  action text not null, -- 'ADDED_ITEM', 'VOTED', 'COMMENTED', 'STATUS_CHANGED', etc.
  metadata jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on activities
alter table public.activities enable row level security;

-- Activities Policies
drop policy if exists "Allow watchlist members to read activities" on public.activities;
create policy "Allow watchlist members to read activities" on public.activities
  for select using (public.is_watchlist_member(watchlist_id, auth.uid()));

drop policy if exists "Allow watchlist members to create activities" on public.activities;
create policy "Allow watchlist members to create activities" on public.activities
  for insert with check (
    user_id = auth.uid() and
    public.is_watchlist_member(watchlist_id, auth.uid())
  );



-- 8. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  message text,
  type text,
  email_sent boolean default false not null,
  is_read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on notifications
alter table public.notifications enable row level security;

-- Notifications Policies
create policy "Allow users to read their own notifications" on public.notifications
  for select using (user_id = auth.uid());

create policy "Allow users to create notifications" on public.notifications
  for insert with check (true); -- allowed to be generated system-wide

create policy "Allow users to update/delete their own notifications" on public.notifications
  for update using (user_id = auth.uid());


-- 9. WATCH STATUS TABLE (track progress per user)
create table if not exists public.watch_status (
  id uuid default gen_random_uuid() primary key,
  watch_item_id uuid references public.watch_items(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'TO_WATCH' not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (watch_item_id, user_id)
);

alter table public.watch_status enable row level security;

create policy "Allow watchlist members to read watch status" on public.watch_status
  for select using (
    exists (
      select 1 from public.watch_items i
      where i.id = watch_status.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );

create policy "Allow users to upsert their own watch status" on public.watch_status
  for all using (
    auth.uid() = user_id and
    exists (
      select 1 from public.watch_items i
      where i.id = watch_status.watch_item_id and public.is_watchlist_member(i.watchlist_id, auth.uid())
    )
  );


-- 10. INVITATIONS TABLE (track shared watchlist invites)
create table if not exists public.invitations (
  id uuid default gen_random_uuid() primary key,
  watchlist_id uuid references public.watchlists(id) on delete cascade not null,
  email text not null,
  invited_by uuid references public.profiles(id) on delete cascade not null,
  status text default 'PENDING' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (watchlist_id, email)
);

alter table public.invitations enable row level security;

create policy "Allow users to view invitations they sent or received" on public.invitations
  for select using (
    invited_by = auth.uid() or
    email = (select email from public.profiles where id = auth.uid())
  );

create policy "Allow watchlist members to invite others" on public.invitations
  for insert with check (
    public.is_watchlist_member(watchlist_id, auth.uid()) or
    public.is_watchlist_owner(watchlist_id, auth.uid())
  );

create policy "Allow users to update invitations they received" on public.invitations
  for update using (
    email = (select email from public.profiles where id = auth.uid())
  );


-- 11. AUTOMATIC MEMBERSHIP FOR WATCHLIST OWNER ON CREATION
create or replace function public.handle_new_watchlist()
returns trigger as $$
begin
  insert into public.watchlist_members (watchlist_id, user_id, role)
  values (new.id, new.owner_id, 'OWNER')
  on conflict (watchlist_id, user_id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_watchlist_created
  after insert on public.watchlists
  for each row execute procedure public.handle_new_watchlist();


-- 12. AUTOMATIC UPDATED_AT TIMESTAMP UPDATES
create or replace function public.handle_update_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_profile_updated before update on public.profiles for each row execute procedure public.handle_update_timestamp();
create trigger on_watchlist_updated before update on public.watchlists for each row execute procedure public.handle_update_timestamp();
create trigger on_watch_item_updated before update on public.watch_items for each row execute procedure public.handle_update_timestamp();
create trigger on_comment_updated before update on public.comments for each row execute procedure public.handle_update_timestamp();


-- 13. ENABLE SUPABASE REALTIME REPLICATION
begin;
  alter publication supabase_realtime add table public.watchlists;
  alter publication supabase_realtime add table public.watchlist_members;
  alter publication supabase_realtime add table public.watch_items;
  alter publication supabase_realtime add table public.votes;
  alter publication supabase_realtime add table public.comments;
  alter publication supabase_realtime add table public.activities;
  alter publication supabase_realtime add table public.notifications;
  alter publication supabase_realtime add table public.watch_status;
  alter publication supabase_realtime add table public.invitations;
commit;

