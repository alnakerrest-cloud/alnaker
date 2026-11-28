const { Pool } = require('pg');

const legacyUrl = 'postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function queryDatabase(url, query, params = []) {
  const pool = new Pool({ connectionString: url });
  const result = await pool.query(query, params);
  await pool.end();
  return result.rows;
}

async function executeDatabase(url, query, params = []) {
  const pool = new Pool({ connectionString: url });
  await pool.query(query, params);
  await pool.end();
}

function log(message) {
  console.log(message);
}

async function main() {
  log('=== CONTINUING MIGRATION: Customers, Orders, Order Items ===');
  
  // ==========================================
  // STEP 11: MIGRATE CUSTOMERS (8 to migrate, 1 already exists)
  // ==========================================
  log('\n--- STEP 11: MIGRATE CUSTOMERS ---');
  const legacyCustomers = await queryDatabase(legacyUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
  const newCustomers = await queryDatabase(newUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
  
  const newCustomerPhones = new Set(newCustomers.map(c => c.phone));
  const customersToMigrate = legacyCustomers.filter(c => !newCustomerPhones.has(c.phone));
  
  log(`  Customers to migrate: ${customersToMigrate.length} out of ${legacyCustomers.length}`);
  
  let customerMigrated = 0;
  
  for (const legacyCustomer of customersToMigrate) {
    const alreadyExists = newCustomers.some(c => c.phone === legacyCustomer.phone);
    
    if (!alreadyExists) {
      await executeDatabase(newUrl, `
        INSERT INTO "Customer" ("id", "phone", "name", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5)
      `, [
        legacyCustomer.id,
        legacyCustomer.phone,
        legacyCustomer.name || '',
        legacyCustomer.createdAt || new Date(),
        legacyCustomer.updatedAt || new Date()
      ]);
      customerMigrated++;
      log(`  ✓ Customer migrated: phone=${legacyCustomer.phone}, name=${legacyCustomer.name}`);
    } else {
      log(`  ✓ Customer already exists: phone=${legacyCustomer.phone}, skipping`);
    }
  }
  
  log(`  Customers: ${customerMigrated} migrated`);

  // ==========================================
  // STEP 12: MIGRATE ORDERS (2 historical orders)
  // ==========================================
  log('\n--- STEP 12: MIGRATE ORDERS ---');
  const legacyOrders = await queryDatabase(legacyUrl, 'SELECT * FROM "Order" ORDER BY "id"');
  const newOrders = await queryDatabase(newUrl, 'SELECT * FROM "Order" ORDER BY "id"');
  
  const orderIdMap = {};
  let orderMigrated = 0;
  
  for (const legacyOrder of legacyOrders) {
    const alreadyExists = newOrders.some(o => o.orderNumber === legacyOrder.orderNumber);
    
    if (!alreadyExists) {
      const newBranchId = legacyOrder.branchId || null;
      
      // Need branchIdMap from earlier migration - use the branch ID directly
      // Legacy branches: 6d6528bd-dbd4-4672-aa5f-953063d3a36e (Damietta), 7fa2be20-67bd-4060-a83a-81ded2550018 (Gamasa)
      
      await executeDatabase(newUrl, `
        INSERT INTO "Order" ("id", "orderNumber", "type", "status", "paymentMethod", "customerName", "customerPhone", "customerNotes", "deliveryAddress", "deliveryFee", "branchId", "subtotal", "totalDiscount", "total", "whatsappSent", "whatsappError", "idempotencyKey", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      `, [
        legacyOrder.id,
        legacyOrder.orderNumber,
        legacyOrder.type || 'DELIVERY',
        legacyOrder.status || 'PENDING',
        legacyOrder.paymentMethod || 'CASH',
        legacyOrder.customerName || '',
        legacyOrder.customerPhone,
        legacyOrder.customerNotes,
        legacyOrder.deliveryAddress,
        legacyOrder.deliveryFee || 0,
        legacyOrder.branchId, // already mapped from step 2
        legacyOrder.subtotal || 0,
        legacyOrder.totalDiscount || 0,
        legacyOrder.total || 0,
        legacyOrder.whatsappSent || false,
        legacyOrder.whatsappError,
        legacyOrder.idempotencyKey,
        legacyOrder.createdAt,
        legacyOrder.updatedAt
      ]);
      
      orderIdMap[legacyOrder.id] = legacyOrder.id;
      orderMigrated++;
      log(`  ✓ Order migrated: ${legacyOrder.orderNumber}, status=${legacyOrder.status}, branch=${legacyOrder.branchId}`);
    } else {
      const existing = newOrders.find(o => o.orderNumber === legacyOrder.orderNumber);
      orderIdMap[legacyOrder.id] = existing.id;
      log(`  ✓ Order already exists: ${legacyOrder.orderNumber}, skipping`);
    }
  }
  
  log(`  Orders: ${orderMigrated} migrated`);

  // ==========================================
  // STEP 13: MIGRATE ORDER ITEMS (2 historical order items)
  // ==========================================
  log('\n--- STEP 13: MIGRATE ORDER ITEMS ---');
  const legacyOrderItems = await queryDatabase(legacyUrl, 'SELECT * FROM "OrderItem" ORDER BY "id"');
  const newOrderItems = await queryDatabase(newUrl, 'SELECT * FROM "OrderItem" ORDER BY "id"');
  
  let orderItemMigrated = 0;
  
  for (const legacyOrderItem of legacyOrderItems) {
    const newOrderId = orderIdMap[legacyOrderItem.orderId] || legacyOrderItem.orderId;
    
    const alreadyExists = newOrderItems.some(
      oi => oi.orderId === newOrderId && oi.productId === legacyOrderItem.productId
    );
    
    if (!alreadyExists) {
      await executeDatabase(newUrl, `
        INSERT INTO "OrderItem" ("id", "orderId", "productId", "productName", "variantLabel", "baseUnitPrice", "selectedOptions", "appliedOffer", "unitPrice", "quantity", "notes")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        legacyOrderItem.id,
        newOrderId,
        legacyOrderItem.productId,
        legacyOrderItem.productName || '',
        legacyOrderItem.variantLabel,
        legacyOrderItem.baseUnitPrice || 0,
        legacyOrderItem.selectedOptions,
        legacyOrderItem.appliedOffer,
        legacyOrderItem.unitPrice || 0,
        legacyOrderItem.quantity || 1,
        legacyOrderItem.notes
      ]);
      orderItemMigrated++;
      log(`  ✓ OrderItem migrated: order=${newOrderId}, product=${legacyOrderItem.productName}, qty=${legacyOrderItem.quantity}`);
    } else {
      log(`  ✓ OrderItem already exists: order=${newOrderId}, product=${legacyOrderItem.productName}, skipping`);
      orderItemMigrated++;
    }
  }
  
  log(`  OrderItems: ${orderItemMigrated} handled`);

  // ==========================================
  // FINAL VALIDATION
  // ==========================================
  log('\n\n=== FINAL VALIDATION ===');
  
  const countTables = ['Product', 'ProductImage', 'ProductVariant', 'Order', 'OrderItem', 'Category', 'Branch', 'Customer', 'RestaurantSettings', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'Section'];
  log('\nFinal entity counts:');
  
  for (const table of countTables) {
    const { rows } = await queryDatabase(newUrl, `SELECT COUNT(*) as cnt FROM "${table}"`);
    console.log(`  ${table}: ${rows[0].cnt}`);
  }
  
  log('\nMigration complete!');
}

main().catch(console.error);