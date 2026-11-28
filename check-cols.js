const { Pool } = require('pg');

const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: newUrl });
  
  // Get all column names for each table
  const tables = ['Branch', 'Category', 'Product', 'ProductVariant', 'ProductImage', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Order', 'OrderItem', 'Customer', 'RestaurantSettings', 'Offer', 'Section'];
  
  for (const table of tables) {
    const cols = await pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = '${table}' ORDER BY ordinal_position`);
    console.log(`${table}: ${cols.rows.map(c => c.column_name).join(', ')}`);
  }
  
  await pool.end();
}

main().catch(console.error);