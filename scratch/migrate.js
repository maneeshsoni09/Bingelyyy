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
    console.log("Running migration queries...");
    
    // Add settings columns to profiles table if they don't exist
    await client.query(`
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_notifications boolean DEFAULT true;
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS activity_notifications boolean DEFAULT true;
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS invite_preference text DEFAULT 'anyone';
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS share_watchlists_publicly boolean DEFAULT true;
    `);

    console.log("Migration completed successfully!");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await client.end();
  }
}

migrate();
