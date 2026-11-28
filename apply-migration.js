const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({ connectionString: prodUrl });

async function main() {
  try {
    // Check if OrderStore exists
    const orderStoreCheck = await pool.query(`
      SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='OrderStore') AS exists
    `);
    const orderStoreExists = orderStoreCheck.rows[0].exists;
    
    const customerAddressCheck = await pool.query(`
      SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='CustomerAddress') AS exists
    `);
    const customerAddressExists = customerAddressCheck.rows[0].exists;
    
    console.log('OrderStore exists:', orderStoreExists);
    console.log('CustomerAddress exists:', customerAddressExists);
    
    if (!orderStoreExists) {
      await pool.query(`
        CREATE TABLE "OrderStore" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "slug" TEXT NOT NULL,
          "isActive" BOOLEAN NOT NULL DEFAULT true,
          "descriptionAr" TEXT,
          "descriptionEn" TEXT,
          "deliveryFee" DECIMAL(10,2) NOT NULL DEFAULT 30,
          "serviceChargePct" DECIMAL(5,2) NOT NULL DEFAULT 0,
          "minOrderAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
          "estimatedDeliveryTime" INTEGER NOT NULL DEFAULT 30,
          "branchId" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

          CONSTRAINT "OrderStore_pkey" PRIMARY KEY ("id")
      `);
      await pool.query(`CREATE INDEX "OrderStore_branchId_idx" ON "OrderStore"("branchId")`);
      console.log('✅ OrderStore table created');
    } else {
      console.log('✅ OrderStore table already exists');
    }
    
    if (!customerAddressExists) {
      await pool.query(`
        CREATE TABLE "CustomerAddress" (
          "id" TEXT NOT NULL,
          "customerPhone" TEXT NOT NULL,
          "street" TEXT,
          "city" TEXT,
          "area" TEXT,
          "landmark" TEXT,
          "isDefault" BOOLEAN NOT NULL DEFAULT false,
          "detailsAr" TEXT,
          "detailsEn" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

          CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
      `);
      await pool.query(`CREATE INDEX "CustomerAddress_customerPhone_idx" ON "CustomerAddress"("customerPhone")`);
      console.log('✅ CustomerAddress table created');
    } else {
      console.log('✅ CustomerAddress table already exists');
    }
    
    console.log('\n🎉 Migration completed successfully!');
    console.log('Both missing tables are now present in the production database.');
    
  } catch (e) {
    console.error('❌ Migration failed:', e.message);
  } finally {
    await pool.end();
  }
}

main();