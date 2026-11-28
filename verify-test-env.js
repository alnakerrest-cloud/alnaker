const { Pool } = require('pg');

const dbUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: dbUrl });
  
  try {
    // Get database name
    const dbInfo = await pool.query('SELECT current_database() as db');
    const dbName = dbInfo.rows[0].db;
    
    // List tables
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('=== DATABASE IDENTITY ===');
    console.log('Database name:', dbName);
    console.log('Total tables:', tables.rows.length);
    console.log('Tables:', tables.rows.map(t => t.table_name).join(', '));
    
    // Check for key TEST database tables
    const keyTables = ['Product', 'Customer', 'Order', 'OrderItem', 'Category', 'Branch'];
    console.log('\nKey tables present:');
    keyTables.forEach(table => {
      const exists = tables.rows.some(t => t.table_name === table);
      console.log(`  ${table}: ${exists ? 'PRESENT' : 'MISSING'}`);
    });
    
    // Check for Production-specific tables that shouldn't be in TEST
    const prodTables = ['ProductionLogs', 'ProductionMetrics'];
    console.log('\nProduction-only tables:');
    prodTables.forEach(table => {
      const exists = tables.rows.some(t => t.table_name === table);
      console.log(`  ${table}: ${exists ? 'PRESENT (UNEXPECTED)' : 'NOT PRESENT (expected)'}`);
    });
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();