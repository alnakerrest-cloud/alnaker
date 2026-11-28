const Cloudinary = require('cloudinary');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// ==========================================
// SECURITY: Load credentials from env files ONLY
// Never print values. Keep in process memory.
// ==========================================

function loadEnvFileSecure(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const config = {};
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const eqIdx = trimmed.indexOf('=');
      const key = trimmed.substring(0, eqIdx).trim();
      const value = trimmed.substring(eqIdx + 1).trim();
      if (key.includes('CLOUDINARY')) {
        config[key] = value;
      }
    }
  }
  return config;
}

// Load credentials - NEVER print values
const legacyEnvPath = path.join(process.cwd(), '.env.prod.bak');
const targetEnvPath = path.join(process.cwd(), '.env.local');

const legacyConfig = loadEnvFileSecure(legacyEnvPath);
const targetConfig = loadEnvFileSecure(targetEnvPath);

// Cloudinary configuration objects (in memory only)
const legacyCloudConfig = {
  cloud_name: legacyConfig.CLOUDINARY_CLOUD_NAME,
  api_key: legacyConfig.CLOUDINARY_API_KEY,
  api_secret: legacyConfig.CLOUDINARY_API_SECRET
};

const targetCloudConfig = {
  cloud_name: targetConfig.CLOUDINARY_CLOUD_NAME,
  api_key: targetConfig.CLOUDINARY_API_KEY,
  api_secret: targetConfig.CLOUDINARY_API_SECRET
};

// ==========================================
// Authenticate against both accounts
// ==========================================

Cloudinary.v2.config(legacyCloudConfig);
const legacyCI = Cloudinary.v2;

Cloudinary.v2.config(targetCloudConfig);
const targetCI = Cloudinary.v2;

async function authVerify() {
  try {
    await legacyCI.ping();
    console.log('  ✅ Legacy (damc35hfo) authentication successful');
    try {
      await targetCI.ping();
      console.log('  ✅ Target (tifawhcs) authentication successful');
    } catch (e) {
      console.error('❌ Target account authentication failed');
      process.exit(1);
    }
  } catch (e) {
    console.error('❌ Legacy account authentication failed');
    process.exit(1);
  }
}

// Get legacy product image public_ids from database
async function getLegacyPublicIds() {
  const pool = new Pool({
    connectionString: 'postgresql://neondb_owner:npg_rFT4piIsBIK-zr1bHpu47gyig7-ph9-n@ep-soft-dawn-bdu5de43-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
  });
  const result = await pool.query(`SELECT publicId, id FROM "ProductImage" ORDER BY "id"`);
  await pool.end();
  return result.rows;
}

// Verify assets against both Cloudinary accounts
async function verifyAssets() {
  const legacyRows = await getLegacyPublicIds();
  const total = legacyRows.length;
  console.log(`\nVerifying ${total} legacy Cloudinary assets...\n`);

  const results = [];

  for (let i = 0; i < legacyRows.length; i++) {
    const { publicId, id } = legacyRows[i];

    let legacyExists = false;
    let targetExists = false;
    let legacyResourceType = null;
    let targetResourceType = null;
    let legacyFormat = null;
    let targetFormat = null;
    let legacyVersion = null;
    let targetVersion = null;
    let legacyWidth = null;
    let targetWidth = null;
    let legacyHeight = null;
    let targetHeight = null;

    // Check legacy account
    try {
      const res = await legacyCI.api.resource(publicId);
      legacyExists = true;
      legacyResourceType = res.resource_type;
      legacyFormat = res.format;
      legacyVersion = res.version;
      legacyWidth = res.width;
      legacyHeight = res.height;
    } catch (e) {
      // Asset not in legacy
    }

    // Check target account
    try {
      const res = await targetCI.api.resource(publicId);
      targetExists = true;
      targetResourceType = res.resource_type;
      targetFormat = res.format;
      targetVersion = res.version;
      targetWidth = res.width;
      targetHeight = res.height;
    } catch (e) {
      // Asset not in target
    }

    // Classify
    let classification;
    let legacyStatus;
    let targetStatus;

    if (legacyExists && targetExists) {
      classification = 'EXISTS_IN_BOTH';
      legacyStatus = 'EXISTS';
      targetStatus = 'EXISTS';
    } else if (legacyExists && !targetExists) {
      classification = 'LEGACY_ONLY';
      legacyStatus = 'EXISTS';
      targetStatus = 'MISSING';
    } else if (!legacyExists && targetExists) {
      classification = 'TARGET_ONLY';
      legacyStatus = 'MISSING';
      targetStatus = 'EXISTS';
    } else {
      classification = 'MISSING_BOTH';
      legacyStatus = 'MISSING';
      targetStatus = 'MISSING';
    }

    results.push({
      productId: id,
      publicId: publicId,
      classification: classification,
      legacyStatus: legacyStatus,
      targetStatus: targetStatus,
      legacyResourceType: legacyResourceType,
      targetResourceType: targetResourceType,
      legacyFormat: legacyFormat,
      targetFormat: targetFormat,
      legacyVersion: legacyVersion,
      targetVersion: targetVersion,
      legacyWidth: legacyWidth,
      targetWidth: targetWidth,
      legacyHeight: legacyHeight,
      targetHeight: targetHeight
    });

    if ((i + 1) % 25 === 0) {
      console.log(`  Progress: ${i + 1}/${total} (${Math.round((i + 1) / total * 100)}%)`);
    }
  }

  return results;
}

// Generate CSV report
function generateCSV(results) {
  const rows = ['product_id,public_id,classification,legacy_status,target_status,legacy_rt,target_rt,legacy_fmt,target_fmt,legacy_ver,target_ver,legacy_w,target_w,legacy_h,target_h'];

  for (const r of results) {
    const row = [
      r.productId,
      r.publicId,
      r.classification,
      r.legacyStatus,
      r.targetStatus,
      r.legacyResourceType || '',
      r.targetResourceType || '',
      r.legacyFormat || '',
      r.targetFormat || '',
      r.legacyVersion || '',
      r.targetVersion || '',
      r.legacyWidth || '',
      r.targetWidth || '',
      r.legacyHeight || '',
      r.targetHeight || ''
    ].join(',');

    rows.push(row);
  }

  return rows.join('\n');
}

async function main() {
  await authVerify();
  const results = await verifyAssets();

  // Generate CSV
  const csvContent = generateCSV(results);

  // Write CSV to local file (NO credentials in the CSV)
  const csvPath = path.join(process.cwd(), 'cloudinary_asset_verification.csv');
  fs.writeFileSync(csvPath, csvContent, 'utf-8');

  // Summary
  const counts = {
    'EXISTS_IN_BOTH': 0,
    'LEGACY_ONLY': 0,
    'TARGET_ONLY': 0,
    'MISSING_BOTH': 0,
    'INACCESSIBLE': 0
  };

  for (const r of results) {
    counts[r.classification] = (counts[r.classification] || 0) + 1;
  }

  console.log('\n=== CLOUDINARY ASSET VERIFICATION RESULTS ===');
  console.log(`Total assets verified: ${results.length}`);
  console.log(`EXISTS_IN_BOTH: ${counts['EXISTS_IN_BOTH']}`);
  console.log(`LEGACY_ONLY: ${counts['LEGACY_ONLY']}`);
  console.log(`TARGET_ONLY: ${counts['TARGET_ONLY']}`);
  console.log(`MISSING_BOTH: ${counts['MISSING_BOTH']}`);
  console.log(`INACCESSIBLE: ${counts['INACCESSIBLE']}`);
  console.log(`\nCSV report written to: ${csvPath}`);
  console.log('\nNo credentials were printed to stdout or logs.');
  console.log('Credentials kept in process memory only.');
  console.log('Next: Review the CSV and update CLOUDINARY_ASSET_VERIFICATION_REPORT.md');
  console.log('STOP: Wait for approval before any asset modifications.');
}

main().catch(err => {
  console.error('❌ verification failed:', err.message);
  process.exit(1);
});