const { Pool } = require('pg');

const legacyUrl = 'postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function getTableData(url, tableName) {
  const pool = new Pool({ connectionString: url });
  const result = await pool.query(`SELECT * FROM "${tableName}" ORDER BY "id"`);
  await pool.end();
  return result.rows;
}

async function main() {
  // Get all product IDs from both databases
  const legacyProducts = await getTableData(legacyUrl, 'Product');
  const newProducts = await getTableData(newUrl, 'Product');
  
  console.log('=== PRODUCT COMPARISON ===');
  console.log(`Legacy products: ${legacyProducts.length}`);
  console.log(`New products: ${newProducts.length}`);
  
  // Get legacy product sectionIds
  const legacyProductSections = new Set(legacyProducts.map(p => p.sectionId));
  const newProductSections = new Set(newProducts.map(p => p.sectionId));
  
  console.log('\nLegacy product sectionIds:', [...legacyProductSections]);
  console.log('New product sectionIds:', [...newProductSections]);
  
  // Check which legacy products have sectionIds not in new DB
  const orphanSections = [...legacyProductSections].filter(s => !newProductSections.has(s));
  console.log('Legacy sectionIds not in new DB:', orphanSections);
  
  // Category comparison
  const legacyCategories = await getTableData(legacyUrl, 'Category');
  const newCategories = await getTableData(newUrl, 'Category');
  
  console.log('\n=== CATEGORY COMPARISON ===');
  console.log(`Legacy categories: ${legacyCategories.length}`);
  console.log(`New categories: ${newCategories.length}`);
  
  const legacyCatSlugs = new Set(legacyCategories.map(c => c.slug));
  const newCatSlugs = new Set(newCategories.map(c => c.slug));
  
  console.log('Legacy cat slugs not in new:', [...legacyCatSlugs].filter(s => !newCatSlugs.has(s)));
  console.log('New cat slugs not in legacy:', [...newCatSlugs].filter(s => !legacyCatSlugs.has(s)));
  
  // Branch comparison
  const legacyBranches = await getTableData(legacyUrl, 'Branch');
  const newBranches = await getTableData(newUrl, 'Branch');
  
  console.log('\n=== BRANCH COMPARISON ===');
  console.log(`Legacy branches: ${legacyBranches.length}`);
  console.log(`New branches: ${newBranches.length}`);
  
  const legacyBranchNames = new Set(legacyBranches.map(b => b.nameAr));
  const newBranchNames = new Set(newBranches.map(b => b.nameAr));
  
  console.log('Legacy branch names not in new:', [...legacyBranchNames].filter(s => !newBranchNames.has(s)));
  console.log('New branch names not in legacy:', [...newBranchNames].filter(s => !legacyBranchNames.has(s)));
  
  // Customer comparison
  const legacyCustomers = await getTableData(legacyUrl, 'Customer');
  const newCustomers = await getTableData(newUrl, 'Customer');
  
  console.log('\n=== CUSTOMER COMPARISON ===');
  console.log(`Legacy customers: ${legacyCustomers.length}`);
  console.log(`New customers: ${newCustomers.length}`);
  
  const legacyCustomerPhones = new Set(legacyCustomers.map(c => c.phone));
  const newCustomerPhones = new Set(newCustomers.map(c => c.phone));
  
  console.log('Legacy customer phones not in new:', [...legacyCustomerPhones].filter(s => !newCustomerPhones.has(s)));
  console.log('New customer phones not in legacy:', [...newCustomerPhones].filter(s => !legacyCustomerPhones.has(s)));
  
  // Offer comparison
  const legacyOffers = await getTableData(legacyUrl, 'Offer');
  const newOffers = await getTableData(newUrl, 'Offer');
  
  console.log('\n=== OFFER COMPARISON ===');
  console.log(`Legacy offers: ${legacyOffers.length}`);
  console.log(`New offers: ${newOffers.length}`);
  
  // Order comparison
  const legacyOrders = await getTableData(legacyUrl, 'Order');
  const newOrders = await getTableData(newUrl, 'Order');
  
  console.log('\n=== ORDER COMPARISON ===');
  console.log(`Legacy orders: ${legacyOrders.length}`);
  console.log(`New orders: ${newOrders.length}`);
  
  // OrderItem comparison
  const legacyOrderItems = await getTableData(legacyUrl, 'OrderItem');
  const newOrderItems = await getTableData(newUrl, 'OrderItem');
  
  console.log('\n=== ORDER ITEM COMPARISON ===');
  console.log(`Legacy order items: ${legacyOrderItems.length}`);
  console.log(`New order items: ${newOrderItems.length}`);
  
  // ProductVariant comparison
  const legacyVariants = await getTableData(legacyUrl, 'ProductVariant');
  const newVariants = await getTableData(newUrl, 'ProductVariant');
  
  console.log('\n=== PRODUCT VARIANT COMPARISON ===');
  console.log(`Legacy variants: ${legacyVariants.length}`);
  console.log(`New variants: ${newVariants.length}`);
  
  const legacyVariantProductIds = new Set(legacyVariants.map(v => v.productId));
  const newVariantProductIds = new Set(newVariants.map(v => v.productId));
  
  console.log('Legacy variant productIds not in new:', [...legacyVariantProductIds].filter(s => !newVariantProductIds.has(s)));
  console.log('New variant productIds not in legacy:', [...newVariantProductIds].filter(s => !legacyVariantProductIds.has(s)));
  
  // ProductImage comparison
  const legacyImages = await getTableData(legacyUrl, 'ProductImage');
  const newImages = await getTableData(newUrl, 'ProductImage');
  
  console.log('\n=== PRODUCT IMAGE COMPARISON ===');
  console.log(`Legacy images: ${legacyImages.length}`);
  console.log(`New images: ${newImages.length}`);
  
  const legacyImageProductIds = new Set(legacyImages.map(i => i.productId));
  const newImageProductIds = new Set(newImages.map(i => i.productId));
  
  console.log('Legacy image productIds not in new:', [...legacyImageProductIds].filter(s => !newImageProductIds.has(s)));
  console.log('New image productIds not in legacy:', [...newImageProductIds].filter(s => !legacyImageProductIds.has(s)));
  
  // OptionGroup comparison
  const legacyOptGroups = await getTableData(legacyUrl, 'OptionGroup');
  const newOptGroups = await getTableData(newUrl, 'OptionGroup');
  
  console.log('\n=== OPTION GROUP COMPARISON ===');
  console.log(`Legacy option groups: ${legacyOptGroups.length}`);
  console.log(`New option groups: ${newOptGroups.length}`);
  
  const legacyOptGroupIds = new Set(legacyOptGroups.map(g => g.id));
  const newOptGroupIds = new Set(newOptGroups.map(g => g.id));
  
  console.log('Legacy option group IDs not in new:', [...legacyOptGroupIds].filter(s => !newOptGroupIds.has(s)));
  console.log('New option group IDs not in legacy:', [...newOptGroupIds].filter(s => !legacyOptGroupIds.has(s)));
  
  // OptionItem comparison
  const legacyOptItems = await getTableData(legacyUrl, 'OptionItem');
  const newOptItems = await getTableData(newUrl, 'OptionItem');
  
  console.log('\n=== OPTION ITEM COMPARISON ===');
  console.log(`Legacy option items: ${legacyOptItems.length}`);
  console.log(`New option items: ${newOptItems.length}`);
  
  const legacyOptItemIds = new Set(legacyOptItems.map(o => o.id));
  const newOptItemIds = new Set(newOptItems.map(o => o.id));
  
  console.log('Legacy option item IDs not in new:', [...legacyOptItemIds].filter(s => !newOptItemIds.has(s)));
  console.log('New option item IDs not in legacy:', [...newOptItemIds].filter(s => !legacyOptItemIds.has(s)));
  
  // ProductOptionGroup comparison
  const legacyProdOptGroups = await getTableData(legacyUrl, 'ProductOptionGroup');
  const newProdOptGroups = await getTableData(newUrl, 'ProductOptionGroup');
  
  console.log('\n=== PRODUCT OPTION GROUP COMPARISON ===');
  console.log(`Legacy product option groups: ${legacyProdOptGroups.length}`);
  console.log(`New product option groups: ${newProdOptGroups.length}`);
  
  const legacyProdOptGroupIds = new Set(legacyProdOptGroups.map(g => g.id));
  const newProdOptGroupIds = new Set(newProdOptGroups.map(g => g.id));
  
  console.log('Legacy product option group IDs not in new:', [...legacyProdOptGroupIds].filter(s => !newProdOptGroupIds.has(s)));
  console.log('New product option group IDs not in legacy:', [...newProdOptGroupIds].filter(s => !legacyProdOptGroupIds.has(s)));
  
  // Section comparison
  const legacySections = await getTableData(legacyUrl, 'Section');
  const newSections = await getTableData(newUrl, 'Section');
  
  console.log('\n=== SECTION COMPARISON ===');
  console.log(`Legacy sections: ${legacySections.length}`);
  console.log(`New sections: ${newSections.length}`);
  
  const legacySectionCategoryIds = new Set(legacySections.map(s => s.categoryId));
  const newSectionCategoryIds = new Set(newSections.map(s => s.categoryId));
  
  console.log('Legacy section categoryIds not in new:', [...legacySectionCategoryIds].filter(s => !newSectionCategoryIds.has(s)));
  console.log('New section categoryIds not in legacy:', [...newSectionCategoryIds].filter(s => !legacySectionCategoryIds.has(s)));
  
  await pool.end();
}

main().catch(console.error);