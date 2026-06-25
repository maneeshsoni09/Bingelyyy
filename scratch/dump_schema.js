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

  console.log("Auditing tables and columns...");
  const resColumns = await pgClient.query(`
    SELECT table_name, column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position
  `);
  
  const tables = {};
  resColumns.rows.forEach(r => {
    if (!tables[r.table_name]) tables[r.table_name] = [];
    tables[r.table_name].push(`${r.column_name} (${r.data_type}, nullable: ${r.is_nullable})`);
  });

  console.log("--- Public Schema Tables ---");
  for (const [t, cols] of Object.entries(tables)) {
    console.log(`Table: ${t}`);
    cols.forEach(c => console.log(`  - ${c}`));
  }

  console.log("\nAuditing active policies on public tables...");
  const resPolicies = await pgClient.query(`
    SELECT tablename, policyname, cmd, roles, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
    ORDER BY tablename, policyname
  `);
  resPolicies.rows.forEach(p => {
    console.log(`Policy on ${p.tablename}: ${p.policyname} (${p.cmd})`);
    console.log(`  - Qual: ${p.qual}`);
    if (p.with_check) console.log(`  - Check: ${p.with_check}`);
  });

  console.log("\nAuditing realtime publication...");
  const resPub = await pgClient.query(`
    SELECT pr.pubname, pt.schemaname, pt.tablename
    FROM pg_publication pr
    JOIN pg_publication_rel prrel ON prrel.prpubid = pr.oid
    JOIN pg_class c ON c.oid = prrel.prrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_publication_tables pt ON pt.pubname = pr.pubname AND pt.tablename = c.relname AND pt.schemaname = n.nspname
    WHERE pr.pubname = 'supabase_realtime'
  `);
  console.log("Realtime publication tables:");
  resPub.rows.forEach(r => {
    console.log(`  - ${r.schemaname}.${r.tablename}`);
  });

  await pgClient.end();
}

main().catch(console.error);
