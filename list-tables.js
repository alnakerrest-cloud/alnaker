const { Pool } = require('pg');

const p = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
});

p.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`).then(r => {
  console.log('Tables:', r.rows.map(t => t.table_name).join(', '));
}).catch(e => console.error(e)).finally(() => p.end());