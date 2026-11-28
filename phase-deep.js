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
  console.log('=== DEEP INVESTIGATION: MISSING PRODUCTS ===\n');
  
  // Get all legacy products
  const legacyProds = await queryDatabase(legacyUrl, 'SELECT * FROM "Product" ORDER BY "id"');
  const newProds = await queryDatabase(newUrl, 'SELECT * FROM "Product" ORDER BY "id"');
  
  // Build lookup maps
  const newProdsByName = {};
  for (const p of newProds) {
    if (!newProdsByName[p.nameAr]) newProdsByName[p.nameAr] = [];
    newProdsByName[p.nameAr].push(p);
  }
  const newProdsById = {};
  for (const p of newProds) newProdsById[p.id] = p;
  
  // Check which legacy products are missing in new
  console.log('Legacy products not found by nameAr in new DB:');
  const missingProducts = [];
  
  for (const legacyProd of legacyProds) {
    const found = newProdsByName[legacyProd.nameAr];
    if (!found || found.length === 0) {
      // Try by sectionId + nameAr
      const bySection = newProds.filter(p => p.sectionId === legacyProd.sectionId && p.nameAr === legacyProd.nameAr);
      if (bySection.length === 0) {
        console.log(`  MISSING: ${legacyProd.nameAr} (section=${legacyProd.sectionId}, id=${legacyProd.id})`);
        missingProducts.push({ ...legacyProd, reason: 'not found by name or section+name' });
      } else {
        console.log(`  FOUND by section+name: ${legacyProd.nameAr} (section=${legacyProd.sectionId}) - ${bySection.length} matches in new`);
      }
    } else {
      console.log(`  FOUND by name: ${legacyProd.nameAr} - ${found.length} matches in new`);
      // Check if they're really the same
      if (found.length === 1 && found[0].sectionId === legacyProd.sectionId) {
        // Same product, just check for differences
        console.log(`    New ID: ${found[0].id}, section: ${found[0].sectionId}`);
      }
    }
  }
  
  console.log(`\nTotal legacy products missing: ${missingProducts.length} out of ${legacyProds.length}`);
  
  // Check the specific 5 products that were shown as missing
  console.log('\n=== CHECKING THE 5 PRODUCTS FROM EARLIER OUTPUT ===');
  const specificNames = ['ضاني', 'كباب (ضاني أو بتلو)', 'وجبة الأطفال', 'نفر لحم مندي (ضاني)', 'كبدة ضاني'];
  
  for (const name of specificNames) {
    const legacyMatch = legacyProds.find(p => p.nameAr === name);
    if (legacyMatch) {
      console.log(`\n  "${name}" (legacy ID: ${legacyMatch.id}, section: ${legacyMatch.sectionId}):`);
      const newMatches = newProds.filter(p => p.nameAr === name);
      if (newMatches.length === 0) {
        console.log(`  -> NOT IN NEW DATABASE`);
      } else {
        console.log(`  -> IN NEW DATABASE (${newMatches.length} matches):`);
        newMatches.forEach((nm, i) => {
          console.log(`     ${i+1}. ID=${nm.id}, section=${nm.sectionId}, isAvailable=${nm.isAvailable}, isVisible=${nm.isVisible}`);
        });
      }
    }
  }
  
  // Customer investigation
  console.log('\n=== CUSTOMER INVESTIGATION ===\n');
  const legacyCustomers = await queryDatabase(legacyUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
  const newCustomers = await queryDatabase(newUrl, 'SELECT * FROM "Customer" ORDER BY "id"');
  
  console.log('Legacy customers with name differences:');
  legacyCustomers.forEach((c, i) => {
    const newC = newCustomers.find(nc => nc.phone === c.phone);
    if (newC) {
      if (c.name !== newC.name) {
        console.log(`  Phone ${c.phone}:`);
        console.log(`    Legacy: "${c.name}"`);
        console.log(`    New: "${newC.name}"`);
        console.log(`    Difference: "${c.name}" -> "${newC.name}"`);
      }
    } else {
      console.log(`  Phone ${c.phone}: MISSING in new DB - "${c.name}"`);
    }
  });
  
  // Check the specific customers with DIFF
  console.log('\n  Phone 201064434450:');
  const c1 = legacyCustomers.find(c => c.phone === '201064434450');
  const newC1 = newCustomers.find(nc => nc.phone === '201064434450');
  if (c1 && newC1) {
    console.log(`    Legacy: name="${c1.name}", isActive=${c1.isActive}`);
    console.log(`    New: name="${newC1.name}", isActive=${newC1.isActive}`);
  }
  
  console.log('\n  Phone 201024994092:');
  const c2 = legacyCustomers.find(c => c.phone === '201024994092');
  const newC2 = newCustomers.find(nc => nc.phone === '201024994092');
  if (c2 && newC2) {
    console.log(`    Legacy: name="${c2.name}"`);
    console.log(`    New: name="${newC2.name}" ( ابراهيم شعيب )`);
  }
  
  // Check product images for the missing products
  console.log('\n=== PRODUCT IMAGES FOR MISSING PRODUCTS ===\n');
  const legacyImgs = await queryDatabase(legacyUrl, 'SELECT * FROM "ProductImage" ORDER BY "id"');
  const newImgs = await queryDatabase(newUrl, 'SELECT * FROM "ProductImage" ORDER BY "id"');
  
  const legacyImgsByProduct = {};
  for (const img of legacyImgs) {
    if (!legacyImgsByProduct[img.productId]) legacyImgsByProduct[img.productId] = [];
    legacyImgsByProduct[img.productId].push(img);
  }
  
  for (const name of specificNames) {
    const legacyMatch = legacyProds.find(p => p.nameAr === name);
    if (legacyMatch && legacyImgsByProduct[legacyMatch.id]) {
      const imgs = legacyImgsByProduct[legacyMatch.id];
      console.log(`  "${name}" (ID=${legacyMatch.id}): ${imgs.length} images`);
      imgs.forEach((img, i) => {
        console.log(`    ${i+1}. url: ${img.url.substring(0, 50)}..., isPrimary=${img.isPrimary}, publicId: ${img.publicId || 'null'}`);
      });
    } else if (legacyMatch) {
      console.log(`  "${name}" (ID=${legacyMatch.id}): 0 images in legacy`);
    }
  }
  
  console.log('\n=== DEEP INVESTIGATION COMPLETE ===');
}

main().catch(console.error);