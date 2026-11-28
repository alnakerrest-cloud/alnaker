// Quick check for missing tables
const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({ connectionString: prodUrl });

pool.query(`
  SELECT table_name, table_type 
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  ORDER BY table_name
`).then(r => {
  console.log('TABLES (' + r.rows.length + '):');
  r.rows.forEach(t => console.log('  -', t.table_name));
}).catch(e => console.error('DB Error:', e.message)).finally(() => pool.end());