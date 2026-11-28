const { Pool } = require('pg');

const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: newUrl });
  
  const tables = ['Product', 'ProductImage', 'ProductVariant', 'Order', 'OrderItem', 'Category', 'Branch', 'Customer', 'RestaurantSettings', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Section', 'OrderStore', 'CustomerAddress', 'CustomerFavorite', 'CustomerNotification'];
  
  console.log('\n=== FINAL DATABASE COUNTS ===');
  
  for (const table of tables) {
    const { rows, rowCount } = await pool.query(`SELECT COUNT(*) as cnt FROM "${table}"`);
    const cnt = rows.length > 0 ? rows[0].cnt : rowCount;
    console.log(`  ${table}: ${cnt}`);
  }
  
  console.log('\n=== KEY RELATIONSHIP COUNTS ===');
  
  // Check orders with items
  const { rows: orderRows } = await pool.query(`
    SELECT o."orderNumber", o."status", COUNT(oi."id") as itemCount
    FROM "Order" o LEFT JOIN "OrderItem" oi ON o."id" = oi."orderId"
    GROUP BY o."orderNumber", o."status"
  `);
  console.log('\nOrders with items:');
  orderRows.forEach(o => console.log(`  ${o.orderNumber}: status=${o.status}, items=${o.itemCount}`));
  
  // Check categories with sections
  const { rows: catRows } = await pool.query(`
    SELECT c."nameAr", COUNT(s."id") as sectionCount
    FROM "Category" c LEFT JOIN "Section" s ON c."id" = s."categoryId"
    GROUP BY c."nameAr"
  `);
  console.log('\nCategories with sections:');
  catRows.forEach(c => console.log(`  ${c.nameAr}: sections=${c.sectionCount}`));
  
  // Check products with variants
  const { rows: prodRows } = await pool.query(`
    SELECT p."nameAr", COUNT(v."id") as variantCount
    FROM "Product" p LEFT JOIN "ProductVariant" v ON p."id" = v."productId"
    GROUP BY p."nameAr"
  `);
  console.log('\nProducts with variants:');
  prodRows.forEach(p => console.log(`  ${p.nameAr}: variants=${p.variantCount}`));
  
  await pool.end();
  console.log('\nDone.');
}

main().catch(console.error);