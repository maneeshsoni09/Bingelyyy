const { Client } = require('pg');

async function migrate() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("Error: DATABASE_URL is not set in environment.");
    process.exit(1);
  }

  console.log("Connecting to Database...");
  const client = new Client({
    connectionString,
  });

  await client.connect();
  try {
    console.log("Beginning transaction...");
    await client.query("BEGIN;");

    console.log("1. Renaming avatar -> avatar_url in profiles...");
    await client.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'avatar') THEN
          ALTER TABLE public.profiles RENAME COLUMN avatar TO avatar_url;
        END IF;
      END $$;
    `);

    console.log("2. Adding onboarding_completed to profiles...");
    await client.query(`
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;
    `);

    console.log("3. Adding unique username constraint to profiles...");
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_username') THEN
          ALTER TABLE public.profiles ADD CONSTRAINT unique_username UNIQUE (username);
        END IF;
      END $$;
    `);

    console.log("4. Adding updated_at columns to profiles, watchlists, watch_items, comments...");
    await client.query(`
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;
      ALTER TABLE public.watchlists ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;
      ALTER TABLE public.watch_items ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;
      ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;
    `);

    console.log("5. Adding tmdb_id to watch_items...");
    await client.query(`
      ALTER TABLE public.watch_items ADD COLUMN IF NOT EXISTS tmdb_id text;
    `);

    console.log("6. Adding notification fields...");
    await client.query(`
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS message text;
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS type text;
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS email_sent boolean DEFAULT false;
    `);

    console.log("7. Creating watch_status table and setting up RLS...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.watch_status (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        watch_item_id uuid REFERENCES public.watch_items(id) ON DELETE CASCADE NOT NULL,
        user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
        status text DEFAULT 'TO_WATCH' NOT NULL,
        updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
        UNIQUE (watch_item_id, user_id)
      );

      ALTER TABLE public.watch_status ENABLE ROW LEVEL SECURITY;

      DROP POLICY IF EXISTS "Allow watchlist members to read watch status" ON public.watch_status;
      CREATE POLICY "Allow watchlist members to read watch status" ON public.watch_status
        FOR SELECT USING (
          EXISTS (
            SELECT 1 FROM public.watch_items i
            WHERE i.id = watch_status.watch_item_id AND public.is_watchlist_member(i.watchlist_id, auth.uid())
          )
        );

      DROP POLICY IF EXISTS "Allow users to upsert their own watch status" ON public.watch_status;
      CREATE POLICY "Allow users to upsert their own watch status" ON public.watch_status
        FOR ALL USING (
          auth.uid() = user_id AND
          EXISTS (
            SELECT 1 FROM public.watch_items i
            WHERE i.id = watch_status.watch_item_id AND public.is_watchlist_member(i.watchlist_id, auth.uid())
          )
        );
    `);

    console.log("8. Creating invitations table and setting up RLS...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.invitations (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        watchlist_id uuid REFERENCES public.watchlists(id) ON DELETE CASCADE NOT NULL,
        email text NOT NULL,
        invited_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
        status text DEFAULT 'PENDING' NOT NULL,
        created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
        UNIQUE (watchlist_id, email)
      );

      ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

      DROP POLICY IF EXISTS "Allow users to view invitations they sent or received" ON public.invitations;
      CREATE POLICY "Allow users to view invitations they sent or received" ON public.invitations
        FOR SELECT USING (
          invited_by = auth.uid() OR
          email = (SELECT email FROM public.profiles WHERE id = auth.uid())
        );

      DROP POLICY IF EXISTS "Allow watchlist members to invite others" ON public.invitations;
      CREATE POLICY "Allow watchlist members to invite others" ON public.invitations
        FOR INSERT WITH CHECK (
          public.is_watchlist_member(watchlist_id, auth.uid()) OR
          public.is_watchlist_owner(watchlist_id, auth.uid())
        );

      DROP POLICY IF EXISTS "Allow users to update invitations they received" ON public.invitations;
      CREATE POLICY "Allow users to update invitations they received" ON public.invitations
        FOR UPDATE USING (
          email = (SELECT email FROM public.profiles WHERE id = auth.uid())
        );
    `);

    console.log("9. Creating handle_new_watchlist() trigger...");
    await client.query(`
      CREATE OR REPLACE FUNCTION public.handle_new_watchlist()
      RETURNS trigger AS $$
      BEGIN
        INSERT INTO public.watchlist_members (watchlist_id, user_id, role)
        VALUES (new.id, new.owner_id, 'OWNER')
        ON CONFLICT (watchlist_id, user_id) DO NOTHING;
        RETURN new;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;

      DROP TRIGGER IF EXISTS on_watchlist_created ON public.watchlists;
      CREATE TRIGGER on_watchlist_created
        AFTER INSERT ON public.watchlists
        FOR EACH ROW EXECUTE PROCEDURE public.handle_new_watchlist();
    `);

    console.log("10. Creating handle_update_timestamp() trigger...");
    await client.query(`
      CREATE OR REPLACE FUNCTION public.handle_update_timestamp()
      RETURNS trigger AS $$
      BEGIN
        new.updated_at = now();
        RETURN new;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS on_profile_updated ON public.profiles;
      CREATE TRIGGER on_profile_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE PROCEDURE public.handle_update_timestamp();

      DROP TRIGGER IF EXISTS on_watchlist_updated ON public.watchlists;
      CREATE TRIGGER on_watchlist_updated BEFORE UPDATE ON public.watchlists FOR EACH ROW EXECUTE PROCEDURE public.handle_update_timestamp();

      DROP TRIGGER IF EXISTS on_watch_item_updated ON public.watch_items;
      CREATE TRIGGER on_watch_item_updated BEFORE UPDATE ON public.watch_items FOR EACH ROW EXECUTE PROCEDURE public.handle_update_timestamp();

      DROP TRIGGER IF EXISTS on_comment_updated ON public.comments;
      CREATE TRIGGER on_comment_updated BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE PROCEDURE public.handle_update_timestamp();
    `);

    console.log("11. Re-declaring handle_new_user() trigger function...");
    await client.query(`
      CREATE OR REPLACE FUNCTION public.handle_new_user()
      RETURNS trigger AS $$
      DECLARE
        invite_record RECORD;
      BEGIN
        -- Insert profile
        INSERT INTO public.profiles (id, name, username, email, avatar_url, favorite_genres, favorite_platforms, onboarding_completed)
        VALUES (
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
        FOR invite_record IN SELECT * FROM public.invitations WHERE email = new.email AND status = 'PENDING' LOOP
          INSERT INTO public.watchlist_members (watchlist_id, user_id, role)
          VALUES (invite_record.watchlist_id, new.id, 'MEMBER')
          ON CONFLICT (watchlist_id, user_id) DO NOTHING;
          
          UPDATE public.invitations SET status = 'ACCEPTED' WHERE id = invite_record.id;
        END LOOP;

        RETURN new;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `);

    console.log("12. Adding Realtime sync replication config...");
    await client.query(`
      BEGIN;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.watch_status;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.invitations;
      COMMIT;
    `);

    console.log("Committing transaction...");
    await client.query("COMMIT;");
    console.log("Migration v2 completed successfully!");
  } catch (err) {
    console.error("Migration failed, rolling back:", err);
    await client.query("ROLLBACK;");
  } finally {
    await client.end();
  }
}

migrate();
