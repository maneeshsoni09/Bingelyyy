const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Manually parse .env
const envPath = path.join(__dirname, '..', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.\-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let key = match[1];
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.substring(1, value.length - 1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.substring(1, value.length - 1);
    }
    env[key] = value;
  }
});

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function testOps() {
  const email = `testuser_${Math.floor(Math.random()*100000)}@gmail.com`;
  const password = "password123";

  console.log(`Signing up user ${email}...`);
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: "Test User",
        avatar_url: "https://api.dicebear.com/7.x/adventurer/svg?seed=test"
      }
    }
  });

  if (signUpError) {
    console.error("Sign up error:", signUpError);
    return;
  }

  const user = signUpData.user;
  console.log(`User signed up! ID: ${user.id}`);

  // Confirm email via PG
  console.log("Confirming email in database...");
  const pgClient = new Client({ connectionString: env.DATABASE_URL });
  await pgClient.connect();
  await pgClient.query(`
    UPDATE auth.users 
    SET email_confirmed_at = now(), confirmed_at = now()
    WHERE id = $1
  `, [user.id]);
  await pgClient.end();

  // Sign in to establish session
  console.log("Signing in...");
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (signInError) {
    console.error("Sign in error:", signInError);
    return;
  }

  console.log("Signed in successfully!");

  // Create watchlist
  console.log("Creating watchlist...");
  const { data: watchlist, error: listError } = await supabase
    .from("watchlists")
    .insert({
      title: "My test list",
      description: "Test description",
      is_private: false,
      owner_id: user.id
    })
    .select()
    .single();

  if (listError) {
    console.error("Watchlist creation error:", listError);
  } else {
    console.log("Watchlist created:", watchlist);

    // Add owner to members list
    console.log("Adding owner to members...");
    const { error: memberError } = await supabase
      .from("watchlist_members")
      .insert({
        watchlist_id: watchlist.id,
        user_id: user.id,
        role: "OWNER"
      });

    if (memberError) {
      console.error("Member insert error:", memberError);
    } else {
      console.log("Owner added to members!");
    }
  }

  // Fetch watchlists
  console.log("Fetching watchlists...");
  const { data: watchlists, error: fetchError } = await supabase
    .from("watchlists")
    .select(`
      id,
      title,
      owner_id,
      watchlist_members (
        id,
        user_id,
        role
      )
    `);

  if (fetchError) {
    console.error("Fetch error:", fetchError);
  } else {
    console.log("Fetched watchlists:", JSON.stringify(watchlists, null, 2));
  }

  // Clean up
  console.log("Cleaning up test user...");
  const pgClient2 = new Client({ connectionString: env.DATABASE_URL });
  await pgClient2.connect();
  if (watchlist) {
    await pgClient2.query(`DELETE FROM public.watchlists WHERE id = $1`, [watchlist.id]);
  }
  await pgClient2.query(`DELETE FROM public.profiles WHERE id = $1`, [user.id]);
  await pgClient2.query(`DELETE FROM auth.users WHERE id = $1`, [user.id]);
  await pgClient2.end();
  console.log("Cleaned up successfully!");
}

testOps().catch(console.error);
