const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: prodUrl });
  
  try {
    // List all tables
    const allTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('=== ALL TABLES IN PRODUCTION DATABASE ===');
    console.log('Total tables:', allTables.rows.length);
    allTables.rows.forEach((t, i) => console.log(`${i + 1}. ${t.table_name}`));
    
    // Check for specific tables
    const targetTables = ['OrderStore', 'CustomerAddress', 'Product', 'ProductImage', 'ProductVariant', 'Category', 'Branch', 'Section', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Order', 'OrderItem', 'Customer', 'RestaurantSettings'];
    
    console.log('\n=== TARGET TABLES CHECK ===');
    for (const table of targetTables) {
      const exists = allTables.rows.some(t => t.table_name === table);
      console.log(`${table}: ${exists ? 'EXISTS' : 'MISSING'}`);
    }
    
    // Count records in key tables
    console.log('\n=== RECORD COUNTS ===');
    const keyTables = ['Product', 'ProductImage', 'ProductVariant', 'Category', 'Branch', 'Order', 'OrderItem', 'Customer', 'RestaurantSettings'];
    for (const table of keyTables) {
      const { rows } = await pool.query(`SELECT COUNT(*) as cnt FROM "${table}"`);
      console.log(`${table}: ${rows[0].cnt} rows`);
    }
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();