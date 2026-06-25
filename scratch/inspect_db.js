const { Client } = require('pg');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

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

async function testFetch() {
  const email = "bhatiakanishka930@gmail.com";
  const hash = "$2a$10$hkBS3fhlU5M08QrguKTVd.7fSj3KdYu47RyzlZRoedhuT9VzFvkry";

  console.log("Updating password in postgres...");
  const pgClient = new Client({ connectionString: env.DATABASE_URL });
  await pgClient.connect();
  const res = await pgClient.query(`
    UPDATE auth.users 
    SET encrypted_password = $1, email_confirmed_at = now()
    WHERE email = $2
    RETURNING id
  `, [hash, email]);
  await pgClient.end();

  if (res.rows.length === 0) {
    console.error("User not found in auth.users!");
    return;
  }

  const userId = res.rows[0].id;
  console.log(`Password updated for user ID: ${userId}`);

  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  
  console.log("Signing in with Supabase client...");
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password: "password123"
  });

  if (authError) {
    console.error("Sign in error:", authError);
    return;
  }

  console.log("Sign in successful!");

  console.log("Fetching watchlists...");
  const { data: watchlists, error: fetchError } = await supabase
    .from("watchlists")
    .select(`
      id,
      title,
      description,
      is_private,
      created_at,
      owner_id,
      watchlist_members (
        id,
        user_id,
        role,
        profiles (
          id,
          name,
          avatar
        )
      ),
      watch_items (
        id
      )
    `)
    .order("created_at", { ascending: false });

  if (fetchError) {
    console.error("Fetch error:", fetchError);
  } else {
    console.log("Fetched watchlists data:", JSON.stringify(watchlists, null, 2));
  }
}

testFetch().catch(console.error);
