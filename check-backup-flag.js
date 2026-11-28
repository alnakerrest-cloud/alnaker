const { Pool } = require('pg');

const dbUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: dbUrl });
  
  try {
    // Check USE_BACKUP_DATA effect by examining database state
    // The flag likely controls whether the app uses backup data vs live DB
    
    // Check current database tables and their data counts
    const tables = await pool.query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.tables t2 WHERE t2.table_name = t.table_name) as table_exists,
             (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = t.table_name AND table_catalog = current_database()) as count_in_current
      FROM information_schema.tables t
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    console.log('=== DATABASE STATE ANALYSIS ===');
    console.log('Total tables in public schema:', tableCount);
    
    // Check key tables that the USE_BACKUP_DATA flag might affect
    const keyTables = ['OrderStore', 'CustomerAddress', 'Product', 'Category', 'Branch', 'Customer'];
    for (const table of keyTables) {
      const tableExists = tableExistsInDb(tables, table);
      console.log(`\n${table}: ${tableExists ? 'EXISTS' : 'MISSING'}`);
    }
    
    // Check Prisma migration status
    const migrations = await pool.query(`
      SELECT migration_name, finished_at 
      FROM "_prisma_migrations" 
      ORDER BY finished_at
    `);
    console.log('\n=== PRISMA MIGRATION STATUS ===');
    console.log('Total migrations:', migrations.rows.length);
    migrations.rows.forEach(m => {
      const finished = finished_at ? 'FINISHED' : 'PENDING';
      console.log(`  ${m.migration_name}: ${finished}`);
    });
    
    // Check for any tables that might indicate backup vs live data
    console.log('\n=== KEY OBSERVATIONS ===');
    
    // Check if OrderStore and CustomerAddress have data
    try {
      const orderStoreCount = await pool.query(`SELECT COUNT(*) as count FROM "OrderStore"`);
      console.log(`\nOrderStore records: ${orderStoreCount.rows[0].count}`);
    } catch(e) {
      console.log('\nOrderStore: NOT ACCESSIBLE or DOES NOT EXIST');
    }
    
    const customerAddressCount = await pool.query(`SELECT COUNT(*) as count FROM "CustomerAddress"`);
    console.log(`CustomerAddress records: ${customerAddressCount.rows[0].count}`);
    
    console.log('\n=== CONCLUSION ===');
    console.log('Investigate how USE_BACKUP_DATA=true affects application behavior');
    console.log('Check scripts/ directory for backup-related scripts');
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

function tableExistsInDb(tables, tableName) {
  return tables.rows.some(t => t.table_name === tableName);
}

main();