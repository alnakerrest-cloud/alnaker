const { Pool } = require('pg');

const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function queryDatabase(url, label) {
  console.log(`\n=== ${label} ===`);
  console.log(`Connecting to: ${url.split('@')[1].split('?')[0]}`);
  const pool = new Pool({ connectionString: url });
  try {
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
    cats.rows.forEach((c, i) => console.log(`  ${i+1}. ID=${c.id}, slug=${c.slug}, nameAr=${c.nameAr}, isVisible=${c.isVisible}, sortOrder=${c.sortOrder}, group=${c.group}, layout=${c.layout}, imageUrl=${c.imageUrl ? 'set' : 'null'}, imagePublicId=${c.imagePublicId ? 'set' : 'null'}`));
    
    // Product data
    console.log('\n=== PRODUCT DATA ===');
    const prods = await pool.query('SELECT * FROM "Product" ORDER BY "id" LIMIT 10');
    console.log(`Total: 150 rows (showing first 10)`);
    prods.rows.forEach((p, i) => {
      const variants = p; // just printing what we have
      console.log(`  ${i+1}. ID=${p.id}, sectionId=${p.sectionId}, nameAr=${p.nameAr}, isAvailable=${p.isAvailable}, isVisible=${p.isVisible}, isFeatured=${p.isFeatured}, sortOrder=${p.sortOrder}`);
    });
    
    // Product variant data
    console.log('\n=== PRODUCT VARIANT DATA ===');
    const variants = await pool.query('SELECT * FROM "ProductVariant" ORDER BY "id" LIMIT 10');
    console.log(`Total: 167 rows (showing first 10)`);
    variants.rows.forEach((v, i) => {
      console.log(`  ${i+1}. ID=${v.id}, productId=${v.productId}, labelAr=${v.labelAr || 'NULL'}, price=${v.price || 'NULL'}, isAvailable=${v.isAvailable}`);
    });
    
    // ProductImage data
    console.log('\n=== PRODUCT IMAGE DATA ===');
    const imgs = await pool.query('SELECT * FROM "ProductImage" ORDER BY "id" LIMIT 10');
    console.log(`Total: 150 rows (showing first 10)`);
    imgs.rows.forEach((img, i) => {
      console.log(`  ${i+1}. ID=${img.id}, productId=${img.productId}, url=${img.url.substring(0, 50)}..., isPrimary=${img.isPrimary}, publicId=${img.publicId || 'NULL'}`);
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
      console.log(`  ${i+1}. id=${s.id}, brandNameAr=${s.brandNameAr}, taglineAr=${s.taglineAr}, phoneIntl=${s.phoneIntl}, currencyAr=${s.currencyAr}, deliveryFee=${s.deliveryFee}, serviceChargePct=${s.serviceChargePct}, logoUrl=${s.logoUrl ? 'set' : 'null'}, logoPublicId=${s.logoPublicId || 'NULL'}`);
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
      console.log(`  ${i+1}. ID=${o.id}, groupId=${o.groupId}, nameAr=${o.nameAr}, nameEn=${o.nameEn || 'NULL'}, price=${o.price || '0'}, isActive=${o.isActive}`);
    });
    
    // Order data
    console.log('\n=== ORDER DATA ===');
    const orders = await pool.query('SELECT * FROM "Order" ORDER BY "id"');
    console.log(`Total: ${orders.rows.length} rows`);
    orders.rows.forEach((o, i) => {
      console.log(`  ${i+1}. ID=${o.id}, orderNumber=${o.orderNumber}, type=${o.type}, status=${o.status}, paymentMethod=${o.paymentMethod}, customerName=${o.customerName}, customerPhone=${o.customerPhone}, branchId=${o.branchId}, subtotal=${o.subtotal}, totalDiscount=${o.totalDiscount}, total=${o.total}`);
    });
    
    // OrderItem data
    console.log('\n=== ORDER ITEM DATA ===');
    const orderItems = await pool.query('SELECT * FROM "OrderItem" ORDER BY "id"');
    console.log(`Total: ${orderItems.rows.length} rows`);
    orderItems.rows.forEach((oi, i) => {
      console.log(`  ${i+1}. ID=${oi.id}, orderId=${oi.orderId}, productId=${oi.productId}, productName=${oi.productName}, variantLabel=${oi.variantLabel || 'NULL'}, baseUnitPrice=${oi.baseUnitPrice}, unitPrice=${oi.unitPrice}, quantity=${oi.quantity}, notes=${oi.notes || 'NULL'}`);
    });
    
    // Customer data
    console.log('\n=== CUSTOMER DATA ===');
    const customers = await pool.query('SELECT * FROM "Customer" ORDER BY "id"');
    console.log(`Total: ${customers.rows.length} rows`);
    customers.rows.forEach((c, i) => {
      console.log(`  ${i+1}. ID=${c.id}, phone=${c.phone}, name=${c.name}`);
    });
    
    // CustomerAddress data
    console.log('\n=== CUSTOMER ADDRESS DATA ===');
    const cAddrs = await pool.query('SELECT * FROM "CustomerAddress" ORDER BY "id"');
    console.log(`Total: ${cAddrs.rows.length} rows`);
    cAddrs.rows.forEach((a, i) => {
      console.log(`  ${i+1}. ID=${a.id}, customerId=${a.customerId}, label=${a.label}, street=${a.street}, city=${a.city || 'NULL'}, area=${a.area || 'NULL'}, isDefault=${a.isDefault}`);
    });
    
    // CustomerFavorite data
    console.log('\n=== CUSTOMER FAVORITE DATA ===');
    const favorites = await pool.query('SELECT * FROM "CustomerFavorite" ORDER BY "id"');
    console.log(`Total: ${favorites.rows.length} rows`);
    favorites.rows.forEach((f, i) => {
      console.log(`  ${i+1}. ID=${f.id}, customerId=${f.customerId}, productId=${f.productId}`);
    });
    
    // CustomerNotification data
    console.log('\n=== CUSTOMER NOTIFICATION DATA ===');
    const notifs = await pool.query('SELECT * FROM "CustomerNotification" ORDER BY "id"');
    console.log(`Total: ${notifs.rows.length} rows`);
    notifs.rows.forEach((n, i) => {
      console.log(`  ${i+1}. ID=${n.id}, customerId=${n.customerId}, orderNumber=${n.orderNumber}, title=${n.title.substring(0, 30)}${n.title.length > 30 ? '...' : ''}, type=${n.type}, isRead=${n.isRead}`);
    });
    
    // Offer data
    console.log('\n=== OFFER DATA ===');
    const offers = await pool.query('SELECT * FROM "Offer" ORDER BY "id"');
    console.log(`Total: ${offers.rows.length} rows`);
    offers.rows.forEach((o, i) => {
      console.log(`  ${i+1}. ID=${o.id}, titleAr=${o.titleAr}, titleEn=${o.titleEn || 'NULL'}, descAr=${o.descAr || 'NULL'}, descEn=${o.descEn || 'NULL'}, offerType=${o.offerType}, discountValue=${o.discountValue || 'NULL'}, promoPrice=${o.promoPrice || 'NULL'}, isActive=${o.isActive}, sortOrder=${o.sortOrder}`);
    });
    
    // OrderStore data
    console.log('\n=== ORDER STORE DATA ===');
    const orderStore = await pool.query('SELECT * FROM "OrderStore" ORDER BY "id"');
    console.log(`Total: ${orderStore.rows.length} rows`);
    orderStore.rows.forEach((s, i) => {
      console.log(`  ${i+1}. ID=${s.id}, name=${s.name}, slug=${s.slug}, isActive=${s.isActive}`);
    });
    
    // Section data
    console.log('\n=== SECTION DATA ===');
    const sections = await pool.query('SELECT * FROM "Section" ORDER BY "id"');
    console.log(`Total: ${sections.rows.length} rows`);
    sections.rows.forEach((s, i) => {
      console.log(`  ${i+1}. ID=${s.id}, categoryId=${s.categoryId}, titleAr=${s.titleAr || 'NULL'}, sortOrder=${s.sortOrder}`);
    });
    
    // ProductOptionGroup data
    console.log('\n=== PRODUCT OPTION GROUP DATA ===');
    const prodOptGroups = await pool.query('SELECT * FROM "ProductOptionGroup" ORDER BY "id"');
    console.log(`Total: ${prodOptGroups.rows.length} rows`);
    prodOptGroups.rows.forEach((g, i) => {
      console.log(`  ${i+1}. ID=${g.id}, productId=${g.productId}, groupId=${g.groupId}, sortOrder=${g.sortOrder}`);
    });
    
    // AuditLog data
    console.log('\n=== AUDIT LOG SAMPLE ===');
    const audits = await pool.query('SELECT * FROM "AuditLog" ORDER BY "id" LIMIT 5');
    console.log(`Total: ${audits.rows.length} rows (showing 5)`);
    audits.rows.forEach((a, i) => {
      console.log(`  ${i+1}. action=${a.action}, entityType=${a.entityType}, entityId=${a.entityId}, summary=${a.summary}`);
    });
    
    await pool.end();
  } catch (e) {
    console.error(`Error querying ${label}:`, e.message);
  }
}

queryDatabase(newUrl, 'NEW DATABASE');