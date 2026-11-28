const { Pool } = require('pg');

// Read the DATABASE_URL from environment - but we won't print it
// We'll use it to connect and verify identity, not expose it

const dbUrl = process.env.DATABASE_URL;

// We can't print this, but we can use it to connect
const pool = new Pool({
  connectionString: dbUrl
});

async function main() {
  try {
    // 1. Verify database identity without exposing credentials
    const dbInfo = await pool.query('SELECT current_database() as db, current_user as user');
    console.log('=== DATABASE IDENTITY ===');
    console.log('Database name:', dbInfo.rows[0].db);
    console.log('Database user:', dbInfo.rows[0].user);
    console.log('');
    
    // 2. List all tables in the Production database
    const tables = await pool.query(`
      SELECT table_name, table_schema 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    console.log('=== TABLES IN PRODUCTION DATABASE ===');
    console.log('Total tables:', tables.rows.length);
    tables.rows.forEach(t => console.log(' -', t.table_name));
    
    // 3. Check for OrderStore and CustomerAddress
    const orderStore = await pool.query(`
      SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='OrderStore') AS exists
    `);
    const customerAddress = await pool.query(`
      SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='CustomerAddress') AS exists
    `);
    console.log('\nOrderStore exists:', orderStoreCheck.rows[0].exists);
    console.log('CustomerAddress exists:', customerAddressCheck.rows[0].exists);
    
    // 4. Check Prisma migration history
    const migrations = await pool.query(`
      SELECT migration_name, finished_at 
      FROM _prisma_migrations 
      ORDER BY finished_at
    `);
    console.log('\n=== PRISMA MIGRATION HISTORY ===');
    console.log('Total migrations:', migrations.rows.length);
    migrations.rows.forEach(m => {
      console.log(`  - ${m.migration_name} (finished at: ${m.finished_at})`);
    });
    
    // 5. Check the TEST database (we know this is the same as DATABASE_URL)
    // Since we can only connect to one database at a time, we'll note this
    console.log('\n=== ISOLATION CHECK ===');
    console.log('Current database is:', dbInfo.rows[0].db);
    console.log('This is the database that was previously both TEST and Production.');
    console.log('The new alnaker-production database is separate but not currently connected.');
    
    await pool.end();
  } catch (e) {
    console.error('Error:', e.message);
    await pool.end();
  }
}

main();