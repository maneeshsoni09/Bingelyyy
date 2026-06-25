const { Client } = require('pg');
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

async function main() {
  const pgClient = new Client({ connectionString: env.DATABASE_URL });
  await pgClient.connect();

  console.log("--- Auth Users ---");
  const resUsers = await pgClient.query("SELECT id, email, confirmed_at, created_at FROM auth.users");
  resUsers.rows.forEach(u => {
    console.log(`User: ${u.id} | Email: ${u.email} | Confirmed At: ${u.confirmed_at}`);
  });

  console.log("\n--- Profiles ---");
  const resProfiles = await pgClient.query("SELECT id, name, email, onboarding_completed, created_at FROM public.profiles");
  resProfiles.rows.forEach(p => {
    console.log(`Profile: ${p.id} | Name: ${p.name} | Email: ${p.email} | Onboarding: ${p.onboarding_completed}`);
  });

  console.log("\n--- Watchlists ---");
  const resLists = await pgClient.query("SELECT id, title, owner_id FROM public.watchlists");
  resLists.rows.forEach(l => {
    console.log(`Watchlist: ${l.id} | Title: ${l.title} | Owner ID: ${l.owner_id}`);
  });

  console.log("\n--- Watchlist Members ---");
  const resMembers = await pgClient.query("SELECT id, watchlist_id, user_id, role FROM public.watchlist_members");
  resMembers.rows.forEach(m => {
    console.log(`Member: ${m.id} | List: ${m.watchlist_id} | User: ${m.user_id} | Role: ${m.role}`);
  });

  await pgClient.end();
}

main().catch(console.error);
