const { Pool } = require('pg');

const dbUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({ connectionString: dbUrl });

async function main() {
  try {
    // Get database info
    const dbInfo = await pool.query('SELECT current_database() as db, current_user as user');
    console.log('Database:', dbInfo.rows[0].db);
    console.log('User:', dbInfo.rows[0].user);
    
    // List all tables
    const tables = await pool.query(`
      SELECT table_name, table_schema 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    console.log('\nTables (' + tables.rows.length + '):');
    tables.rows.forEach(t => console.log('  -', t.table_name));
    
    // Check for branches/branches table
    const branches = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%branch%'
    `);
    console.log('\nBranch-like tables:', branches.rows.length > 0 ? branches.rows.map(t => t.table_name) : 'None');
    
    // Check schemas
    const schemas = await pool.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      ORDER BY schema_name
    `);
    console.log('\nSchemas:', schemas.rows.length > 0 ? schemas.rows.map(s => s.schema_name) : 'None');
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();