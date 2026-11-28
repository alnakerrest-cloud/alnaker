const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: prodUrl });
  
  try {
    const tables = ['Product', 'ProductImage', 'ProductVariant', 'Category', 'Branch', 'Customer', 'RestaurantSettings', 'Order', 'OrderItem', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Section'];
    
    console.log('=== PRODUCTION DATABASE COUNTS ===');
    for (const table of tables) {
      const { rows } = await pool.query(`SELECT COUNT(*) as cnt FROM "${table}"`);
      console.log(`  ${table}: ${rows[0].cnt}`);
    }
    
    // Also check the TEST database for comparison
    const testUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
    // Same URL, so same database
    
    console.log('\nBoth URLs point to the same database (ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb)');
    console.log('This is the NEW TEST database that already has the migrated data.');
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();