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

  console.log("Checking indexes in database...");
  const res = await pgClient.query(`
    SELECT
      t.relname as table_name,
      i.relname as index_name,
      a.attname as column_name
    FROM
      pg_class t,
      pg_class i,
      pg_index ix,
      pg_attribute a
    WHERE
      t.oid = ix.indrelid
      and i.oid = ix.indexrelid
      and a.attrelid = t.oid
      and a.attnum = ANY(ix.indkey)
      and t.relkind = 'r'
      and t.relname in ('profiles', 'watchlists', 'watchlist_members', 'watch_items', 'votes', 'comments', 'activities', 'notifications')
    ORDER BY
      t.relname,
      i.relname;
  `);

  console.log("--- Existing Indexes ---");
  res.rows.forEach(r => {
    console.log(`Table: ${r.table_name} | Index: ${r.index_name} | Column: ${r.column_name}`);
  });

  await pgClient.end();
}

main().catch(console.error);
