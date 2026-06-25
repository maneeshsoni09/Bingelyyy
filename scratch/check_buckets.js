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

  console.log("Checking storage buckets...");
  const resBuckets = await pgClient.query("SELECT * FROM storage.buckets");
  console.log("Buckets:", resBuckets.rows);

  console.log("Checking storage policies...");
  const resPolicies = await pgClient.query("SELECT * FROM pg_policies WHERE schemaname = 'storage' OR tablename = 'objects'");
  console.log("Policies:", resPolicies.rows);

  await pgClient.end();
}

main().catch(console.error);
