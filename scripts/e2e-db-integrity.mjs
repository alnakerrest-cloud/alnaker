import pg from "pg";

const dbUrl = process.env.PRODUCTION_DATABASE_URL || process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("ERROR: No database URL supplied in env.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

const EXPECTED_TABLES = [
  "Product",
  "ProductImage",
  "ProductVariant",
  "Category",
  "Branch",
  "Section",
  "OptionGroup",
  "OptionItem",
  "ProductOptionGroup",
  "Customer",
  "CustomerAddress",
  "Order",
  "OrderItem",
  "OrderStore",
  "AdminUser",
  "_prisma_migrations",
];

async function verify() {
  const client = await pool.connect();
  try {
    const info = await client.query(`
      SELECT current_database() AS db,
             current_schema() AS schema,
             current_setting('search_path') AS search_path,
             version() AS pg_version
    `);
    console.log("=== DB IDENTITY ===");
    console.log(info.rows[0]);

    const tablesRes = await client.query(`
      SELECT table_schema, table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    const existingTables = new Set(tablesRes.rows.map(r => r.table_name));
    console.log("\n=== ALL PUBLIC TABLES ===");
    console.log(Array.from(existingTables));

    console.log("\n=== EXPECTED TABLES CHECK ===");
    const tableStatus = {};
    for (const t of EXPECTED_TABLES) {
      if (existingTables.has(t)) {
        const cnt = await client.query(`SELECT count(*) AS c FROM "${t}"`);
        tableStatus[t] = { exists: true, count: Number(cnt.rows[0].c) };
      } else {
        tableStatus[t] = { exists: false, count: null };
      }
    }
    console.table(tableStatus);

    if (existingTables.has("_prisma_migrations")) {
      const migs = await client.query(`
        SELECT migration_name, finished_at, rolled_back_at
        FROM "_prisma_migrations"
        ORDER BY started_at DESC
      `);
      console.log("\n=== PRISMA MIGRATIONS ===");
      console.table(migs.rows);
    }

    // Check OrderStore & CustomerAddress specifically
    for (const t of ["OrderStore", "CustomerAddress", "Customer"]) {
      if (existingTables.has(t)) {
        const cols = await client.query(`
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position
        `, [t]);
        console.log(`\n=== COLUMNS FOR ${t} ===`);
        console.table(cols.rows);
      }
    }

    // Check Category & ProductImage Cloudinary URLs
    const catMandi = await client.query(`SELECT slug, "nameAr", "imageUrl" FROM "Category" WHERE slug = 'mandi'`);
    const imgStats = await client.query(`
      SELECT
        count(*) AS total,
        count(*) FILTER (WHERE url LIKE '%tifawhcs%') AS tifawhcs,
        count(*) FILTER (WHERE url LIKE '%damc35hfo%') AS damc35hfo,
        count(*) FILTER (WHERE url LIKE '/images/%') AS local_images
      FROM "ProductImage"
    `);
    console.log("\n=== MANDI CATEGORY & IMAGE STATS ===");
    console.log("Mandi:", catMandi.rows[0]);
    console.log("ProductImage:", imgStats.rows[0]);

    // Check AdminUsers (without printing passwords)
    const admins = await client.query(`SELECT id, email, role, "isActive" FROM "AdminUser" ORDER BY "createdAt"`);
    console.log("\n=== ADMIN USERS ===");
    console.table(admins.rows);
  } finally {
    client.release();
    await pool.end();
  }
}

verify().catch(err => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
