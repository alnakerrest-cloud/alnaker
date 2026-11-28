const { Pool } = require('pg');

const legacyUrl = 'postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function queryDatabase(url, label) {
  console.log(`\n=== ${label} ===`);
  console.log(`Connecting to: ${url.split('@')[1].split('?')[0]}`);
  const pool = new Pool({ connectionString: url });
  try {
    // Get all table row counts
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    
    console.log('\n=== TABLE ROW COUNTS ===');
    for (const table of tables.rows) {
      const count = await pool.query(`SELECT COUNT(*) as count FROM "${table.table_name}"`);
      console.log(`  ${table.table_name}: ${count.rows[0].count}`);
    }
    
    // Category data
    console.log('\n=== CATEGORY DATA ===');
    const cats = await pool.query('SELECT * FROM "Category" ORDER BY "id"');
    console.log(`Total: ${cats.rows.length} rows`);
    cats.rows.forEach((c, i) => console.log(`  ${i+1}. ID=${c.id}, nameAr=${c.nameAr}, slug=${c.slug}, isVisible=${c.isVisible}, sortOrder=${c.sortOrder}`));
    
    // Product data
    console.log('\n=== PRODUCT DATA ===');
    const prods = await pool.query('SELECT * FROM "Product" ORDER BY "id" LIMIT 10');
    console.log(`Total: 151 rows (showing first 10)`);
    prods.rows.forEach((p, i) => {
      console.log(`  ${i+1}. ID=${p.id}, nameAr=${p.nameAr}, sectionId=${p.sectionId}, isAvailable=${p.isAvailable}, isVisible=${p.isVisible}, isFeatured=${p.isFeatured}, sortOrder=${p.sortOrder}`);
    });
    
    // Product variant data
    console.log('\n=== PRODUCT VARIANT DATA ===');
    const variants = await pool.query('SELECT * FROM "ProductVariant" ORDER BY "id" LIMIT 10');
    console.log(`Total: 166 rows (showing first 10)`);
    variants.rows.forEach((v, i) => {
      console.log(`  ${i+1}. ID=${v.id}, productId=${v.productId}, labelAr=${v.labelAr}, price=${v.price}, isAvailable=${v.isAvailable}`);
    });
    
    // ProductImage data
    console.log('\n=== PRODUCT IMAGE DATA ===');
    const imgs = await pool.query('SELECT * FROM "ProductImage" ORDER BY "id" LIMIT 10');
    console.log(`Total: 151 rows (showing first 10)`);
    imgs.rows.forEach((img, i) => {
      console.log(`  ${i+1}. ID=${img.id}, productId=${img.productId}, url=${img.url.substring(0, 50)}..., isPrimary=${img.isPrimary}`);
    });
    
    // Branch data
    console.log('\n=== BRANCH DATA ===');
    const branches = await pool.query('SELECT * FROM "Branch" ORDER BY "id"');
    console.log(`Total: ${branches.rows.length} rows`);
    branches.rows.forEach((b, i) => {
      console.log(`  ${i+1}. ID=${b.id}, nameAr=${b.nameAr}, nameEn=${b.nameEn}, isOrderable=${b.isOrderable}, isActive=${b.isActive}`);
    });
    
    // RestaurantSettings data
    console.log('\n=== RESTAURANT SETTINGS ===');
    const settings = await pool.query('SELECT * FROM "RestaurantSettings"');
    console.log(`Total: ${settings.rows.length} row`);
    settings.rows.forEach((s, i) => {
      console.log(`  ${i+1}. id=${s.id}, brandNameAr=${s.brandNameAr}, currencyAr=${s.currencyAr}, deliveryFee=${s.deliveryFee}, serviceChargePct=${s.serviceChargePct}`);
    });
    
    // OptionGroup data
    console.log('\n=== OPTION GROUP DATA ===');
    const optGroups = await pool.query('SELECT * FROM "OptionGroup" ORDER BY "id"');
    console.log(`Total: ${optGroups.rows.length} rows`);
    optGroups.rows.forEach((g, i) => {
      console.log(`  ${i+1}. ID=${g.id}, nameAr=${g.nameAr}, nameEn=${g.nameEn}, isRequired=${g.isRequired}, isMulti=${g.isMulti}`);
    });
    
    // OptionItem data
    console.log('\n=== OPTION ITEM DATA ===');
    const optItems = await pool.query('SELECT * FROM "OptionItem" ORDER BY "id"');
    console.log(`Total: ${optItems.rows.length} rows`);
    optItems.rows.forEach((o, i) => {
      console.log(`  ${i+1}. ID=${o.id}, groupId=${o.groupId}, nameAr=${o.nameAr}, price=${o.price}, isActive=${o.isActive}`);
    });
    
    // Order data
    console.log('\n=== ORDER DATA ===');
    const orders = await pool.query('SELECT * FROM "Order" ORDER BY "id"');
    console.log(`Total: ${orders.rows.length} rows`);
    orders.rows.forEach((o, i) => {
      console.log(`  ${i+1}. ID=${o.id}, orderNumber=${o.orderNumber}, status=${o.status}, customerName=${o.customerName}, customerPhone=${o.customerPhone}`);
    });
    
    // OrderItem data
    console.log('\n=== ORDER ITEM DATA ===');
    const orderItems = await pool.query('SELECT * FROM "OrderItem" ORDER BY "id"');
    console.log(`Total: ${orderItems.rows.length} rows`);
    orderItems.rows.forEach((oi, i) => {
      console.log(`  ${i+1}. ID=${oi.id}, orderId=${oi.orderId}, productId=${oi.productId}, productName=${oi.productName}, quantity=${oi.quantity}, baseUnitPrice=${oi.baseUnitPrice}`);
    });
    
    // Customer data
    console.log('\n=== CUSTOMER DATA ===');
    const customers = await pool.query('SELECT * FROM "Customer" ORDER BY "id"');
    console.log(`Total: ${customers.rows.length} rows`);
    customers.rows.forEach((c, i) => {
      console.log(`  ${i+1}. ID=${c.id}, phone=${c.phone}, name=${c.name}`);
    });
    
    // AuditLog data (sample)
    console.log('\n=== AUDIT LOG SAMPLE ===');
    const audits = await pool.query('SELECT * FROM "AuditLog" ORDER BY "id" LIMIT 5');
    console.log(`Total: ${audits.rows.length} rows (showing 5)`);
    audits.rows.forEach((a, i) => {
      console.log(`  ${i+1}. action=${a.action}, entityType=${a.entityType}, entityId=${a.entityId}, summary=${a.summary}`);
    });
    
    // Offer data
    console.log('\n=== OFFER DATA ===');
    const offers = await pool.query('SELECT * FROM "Offer" ORDER BY "id"');
    console.log(`Total: ${offers.rows.length} rows`);
    offers.rows.forEach((o, i) => {
      console.log(`  ${i+1}. ID=${o.id}, titleAr=${o.titleAr}, offerType=${o.offerType}, isActive=${o.isActive}`);
    });
    
    // Section data
    console.log('\n=== SECTION DATA ===');
    const sections = await pool.query('SELECT * FROM "Section" ORDER BY "id"');
    console.log(`Total: ${sections.rows.length} rows`);
    sections.rows.forEach((s, i) => {
      console.log(`  ${i+1}. ID=${s.id}, categoryId=${s.categoryId}, titleAr=${s.titleAr}, sortOrder=${s.sortOrder}`);
    });
    
    // ProductOptionGroup data
    console.log('\n=== PRODUCT OPTION GROUP DATA ===');
    const prodOptGroups = await pool.query('SELECT * FROM "ProductOptionGroup" ORDER BY "id"');
    console.log(`Total: ${prodOptGroups.rows.length} rows`);
    prodOptGroups.rows.forEach((g, i) => {
      console.log(`  ${i+1}. ID=${g.id}, productId=${g.productId}, groupId=${g.groupId}, sortOrder=${g.sortOrder}`);
    });
    
    // ProductVariant full data
    console.log('\n=== PRODUCT VARIANT FULL DATA ===');
    const allVariants = await pool.query('SELECT * FROM "ProductVariant" ORDER BY "id"');
    console.log(`Total: ${allVariants.rows.length} rows`);
    allVariants.rows.forEach((v, i) => {
      console.log(`  ${i+1}. ID=${v.id}, productId=${v.productId}, labelAr=${v.labelAr || 'NULL'}, price=${v.price || 'NULL'}, maxPrice=${v.maxPrice || 'NULL'}, isAvailable=${v.isAvailable}`);
    });
    
    await pool.end();
  } catch (e) {
    console.error(`Error querying ${label}:`, e.message);
  }
}

queryDatabase(legacyUrl, 'LEGACY DATABASE');