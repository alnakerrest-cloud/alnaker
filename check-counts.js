const { Pool } = require('pg');

const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: newUrl });
  
  try {
    const tables = ['Product', 'ProductImage', 'ProductVariant', 'Order', 'OrderItem', 'Category', 'Branch', 'Customer', 'RestaurantSettings', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Section'];
    
    for (const table of tables) {
      const { rows } = await pool.query(`SELECT COUNT(*) as cnt FROM "${table}"`);
      console.log(`${table}: ${rows[0].cnt}`);
    }
  } catch (e) {
    console.error(e);
  } finally {
    await pool.end();
  }
}

main();