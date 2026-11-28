const { Pool } = require('pg');

const legacyUrl = 'postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const newUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function queryDatabase(url, query) {
  const pool = new Pool({ connectionString: url });
  const result = await pool.query(query);
  await pool.end();
  return result.rows;
}

async function main() {
  console.log('=== PHASE 1: COMPARE OLD vs NEW DATABASES ===\n');
  
  // Get row counts for key entities
  const keyTables = ['Category', 'Product', 'ProductImage', 'ProductVariant', 'Branch', 'Section', 'OptionGroup', 'OptionItem', 'ProductOptionGroup', 'RestaurantSettings', 'Order', 'OrderItem', 'Customer'];
  
  console.log('=== ROW COUNT COMPARISON ===');
  for (const table of keyTables) {
    try {
      const legacyCount = await queryDatabase(legacyUrl, `SELECT COUNT(*) as cnt FROM "${table}"`);
      const newCount = await queryDatabase(newUrl, `SELECT COUNT(*) as cnt FROM "${table}"`);
      const legacyCnt = legacyCount.length > 0 ? legacyCount[0].cnt : 'N/A';
      const newCnt = newCount.length > 0 ? newCount[0].cnt : 'N/A';
      const status = legacyCnt === newCnt ? 'OK' : 'DIFF';
      console.log(`  ${table}: legacy=${legacyCnt}, new=${newCnt} [${status}]`);
    } catch (e) {
      console.log(`  ${table}: ERROR - ${e.message}`);
    }
  }
  
  // Category details
  console.log('\n=== CATEGORY DETAILS ===');
  try {
    const legacyCats = await queryDatabase(legacyUrl, 'SELECT * FROM "Category" ORDER BY "sortOrder"');
    const newCats = await queryDatabase(newUrl, 'SELECT * FROM "Category" ORDER BY "id"');
    
    console.log(`Legacy: ${legacyCats.length} rows, New: ${newCats.length} rows`);
    legacyCats.forEach((c, i) => {
      const newCat = newCats.find(nc => nc.slug === c.slug);
      if (newCat) {
        const diffs = [];
        if (c.nameAr !== newCat.nameAr) diffs.push(`nameAr`);
        if (c.isVisible !== newCat.isVisible) diffs.push(`isVisible`);
        if (c.sortOrder !== newCat.sortOrder) diffs.push(`sortOrder`);
        if (c.group !== newCat.group) diffs.push(`group`);
        if (c.layout !== newCat.layout) diffs.push(`layout`);
        console.log(`  ${c.slug}: ${diffs.length > 0 ? 'DIFF (' + diffs.join(', ') + ')' : 'OK'}`);
      } else {
        console.log(`  ${c.slug}: MISSING in new DB`);
      }
    });
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // Product details (first 5)
  console.log('\n=== PRODUCT DETAILS (first 5) ===');
  try {
    const legacyProds = await queryDatabase(legacyUrl, 'SELECT * FROM "Product" ORDER BY "sortOrder" LIMIT 5');
    const newProds = await queryDatabase(newUrl, 'SELECT * FROM "Product" ORDER BY "id" LIMIT 5');
    
    console.log(`Legacy: ${legacyProds.length} rows, New: ${newProds.length} rows`);
    legacyProds.forEach((p, i) => {
      const newP = newProds.find(np => np.nameAr === p.nameAr);
      if (newP) {
        const diffs = [];
        if (p.sectionId !== newP.sectionId) diffs.push(`sectionId`);
        if (p.isAvailable !== newP.isAvailable) diffs.push(`isAvailable`);
        if (p.isVisible !== newP.isVisible) diffs.push(`isVisible`);
        console.log(`  ${p.nameAr}: ${diffs.length > 0 ? 'DIFF (' + diffs.join(', ') + ')' : 'OK'} (section=${newP.sectionId})`);
      } else {
        console.log(`  ${p.nameAr}: MISSING in new DB`);
      }
    });
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // ProductImage details
  console.log('\n=== PRODUCT IMAGE DETAILS ===');
  try {
    const legacyImgs = await queryDatabase(legacyUrl, 'SELECT * FROM "ProductImage" ORDER BY "id"');
    const newImgs = await queryDatabase(newUrl, 'SELECT * FROM "ProductImage" ORDER BY "id"');
    
    console.log(`Legacy: ${legacyImgs.length} rows, New: ${newImgs.length} rows`);
    
    // Group by productId
    const legacyImgsByProduct = {};
    for (const img of legacyImgs) {
      if (!legacyImgsByProduct[img.productId]) legacyImgsByProduct[img.productId] = [];
      legacyImgsByProduct[img.productId].push(img);
    }
    
    const newImgsByProduct = {};
    for (const img of newImgs) {
      if (!newImgsByProduct[img.productId]) newImgsByProduct[img.productId] = [];
      newImgsByProduct[img.productId].push(img);
    }
    
    // Check all product IDs from legacy
    const allProductIds = [...new Set(legacyImgs.map(i => i.productId))];
    console.log(`Unique product IDs in legacy images: ${allProductIds.length}`);
    
    let missingInNew = 0;
    let extraInNew = 0;
    
    for (const productId of allProductIds) {
      const legacyProds = legacyImgsByProduct[productId] || [];
      const newProds = newImgsByProduct[productId] || [];
      
      if (legacyProds.length === 0 && newProds.length > 0) {
        extraInNew++;
      } else if (legacyProds.length > 0 && newProds.length === 0) {
        missingInNew++;
      } else if (legacyProds.length > 0 && newProds.length > 0) {
        // Compare primary status
        if (legacyProds[0].isPrimary !== newProds[0].isPrimary) {
          console.log(`  Product ${productId}: isPrimary DIFF`);
        }
      }
    }
    
    console.log(`Missing from new: ${missingInNew} products`);
    console.log(`Extra in new: ${extraInNew} products`);
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // Branch details
  console.log('\n=== BRANCH DETAILS ===');
  try {
    const legacyBranches = await queryDatabase(legacyUrl, 'SELECT * FROM "Branch" ORDER BY "id"');
    const newBranches = await queryDatabase(newUrl, 'SELECT * FROM "Branch" ORDER BY "id"');
    
    console.log(`Legacy: ${legacyBranches.length} rows, New: ${newBranches.length} rows`);
    legacyBranches.forEach((b, i) => {
      const newB = newBranches.find(nb => nb.nameEn === b.nameEn);
      if (newB) {
        const diffs = [];
        if (b.nameAr !== newB.nameAr) diffs.push(`nameAr`);
        if (b.isOrderable !== newB.isOrderable) diffs.push(`isOrderable`);
        if (b.isActive !== newB.isActive) diffs.push(`isActive`);
        console.log(`  ${b.nameEn}: ${diffs.length > 0 ? 'DIFF (' + diffs.join(', ') + ')' : 'OK'}`);
      }
    });
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // Customer details
  console.log('\n=== CUSTOMER DETAILS ===');
  try {
    const legacyCustomers = await queryDatabase(legacyUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
    const newCustomers = await queryDatabase(newUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
    
    console.log(`Legacy: ${legacyCustomers.length} rows, New: ${newCustomers.length} rows`);
    legacyCustomers.forEach((c, i) => {
      const newC = newCustomers.find(nc => nc.phone === c.phone);
      if (newC) {
        const diffs = [];
        if (c.name !== newC.name) diffs.push(`name`);
        console.log(`  ${c.phone}: ${diffs.length > 0 ? 'DIFF (' + diffs.join(', ') + ')' : 'OK'}`);
      } else {
        console.log(`  ${c.phone}: MISSING in new DB - name=${c.name}`);
      }
    });
    
    // Check for new-only customers
    const newPhoneSet = new Set(newCustomers.map(c => c.phone));
    const legacyPhoneSet = new Set(legacyCustomers.map(c => c.phone));
    const onlyInNew = [...newPhoneSet].filter(p => !legacyPhoneSet.has(p));
    const onlyInLegacy = [...legacyPhoneSet].filter(p => !newPhoneSet.has(p));
    
    if (onlyInNew.length > 0) {
      console.log(`\nOnly in NEW: ${onlyInNew.length} phones`);
      onlyInNew.forEach(p => console.log(`  ${p}`));
    }
    if (onlyInLegacy.length > 0) {
      console.log(`\nOnly in LEGACY: ${onlyInLegacy.length} phones`);
      onlyInLegacy.forEach(p => console.log(`  ${p}`));
    }
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // Offer details
  console.log('\n=== OFFER DETAILS ===');
  try {
    const legacyOffers = await queryDatabase(legacyUrl, 'SELECT * FROM "Offer" ORDER BY "id"');
    const newOffers = await queryDatabase(newUrl, 'SELECT * FROM "Offer" ORDER BY "id"');
    console.log(`Legacy: ${legacyOffers.length} rows, New: ${newOffers.length} rows`);
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // Section details
  console.log('\n=== SECTION DETAILS ===');
  try {
    const legacySections = await queryDatabase(legacyUrl, 'SELECT * FROM "Section" ORDER BY "categoryId", "sortOrder"');
    const newSections = await queryDatabase(newUrl, 'SELECT * FROM "Section" ORDER BY "id"');
    console.log(`Legacy: ${legacySections.length} rows, New: ${newSections.length} rows`);
    
    // Check for sections only in new
    const newSecCategoryIds = new Set(newSections.map(s => s.categoryId));
    const legacySecCategoryIds = new Set(legacySections.map(s => s.categoryId));
    const onlyInNewSecs = [...newSecCategoryIds].filter(c => !legacySecCategoryIds.has(c));
    console.log(`Sections only in new by categoryId: ${onlyInNewSecs.length}`);
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // ProductVariant details
  console.log('\n=== PRODUCT VARIANT DETAILS ===');
  try {
    const legacyVariants = await queryDatabase(legacyUrl, 'SELECT * FROM "ProductVariant" ORDER BY "id"');
    const newVariants = await queryDatabase(newUrl, 'SELECT * FROM "ProductVariant" ORDER BY "id"');
    console.log(`Legacy: ${legacyVariants.length} rows, New: ${newVariants.length} rows`);
    
    const legacyVarProductIds = new Set(legacyVariants.map(v => v.productId));
    const newVarProductIds = new Set(newVariants.map(v => v.productId));
    const onlyInNewVariants = [...newVarProductIds].filter(p => !legacyVarProductIds.has(p));
    
    if (onlyInNewVariants.length > 0) {
      console.log(`\nVariants only in NEW: ${onlyInNewVariants.length} product IDs`);
      onlyInNewVariants.slice(0, 5).forEach(pid => {
        const cnt = newVariants.filter(v => v.productId === pid).length;
        console.log(`  ${pid}: ${cnt} variants`);
      });
    }
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  // ProductOptionGroup details
  console.log('\n=== PRODUCT OPTION GROUP DETAILS ===');
  try {
    const legacyProdOpts = await queryDatabase(legacyUrl, 'SELECT * FROM "ProductOptionGroup" ORDER BY "id"');
    const newProdOpts = await queryDatabase(newUrl, 'SELECT * FROM "ProductOptionGroup" ORDER BY "id"');
    console.log(`Legacy: ${legacyProdOpts.length} rows, New: ${newProdOpts.length} rows`);
    
    const legacyPogProductIds = new Set(legacyProdOpts.map(p => p.productId));
    const newPogProductIds = new Set(newProdOpts.map(p => p.productId));
    const onlyInNewPOG = [...newPogProductIds].filter(p => !legacyPogProductIds.has(p));
    
    if (onlyInNewPOG.length > 0) {
      console.log(`\nProductOptionGroups only in NEW: ${onlyInNewPOG.length} product IDs`);
      onlyInNewPOG.slice(0, 5).forEach(pid => {
        const cnt = newProdOpts.filter(p => p.productId === pid).length;
        console.log(`  ${pid}: ${cnt} option groups`);
      });
    }
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
  
  console.log('\n=== PHASE 1 COMPLETE ===');
}

main().catch(console.error);