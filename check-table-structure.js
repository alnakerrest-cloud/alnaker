const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const pool = new Pool({ connectionString: prodUrl });

async function main() {
  try {
    // Check OrderStore structure
    const orderStoreCols = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'OrderStore' 
      ORDER BY ordinal_position
    `);
    
    console.log('OrderStore columns:');
    orderStoreCols.rows.forEach(c => console.log(`  ${c.column_name} (${c.data_type}, nullable=${c.is_nullable}, default=${c.column_default})`));
    
    // Check CustomerAddress structure
    const customerAddressCols = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'CustomerAddress' 
      ORDER BY ordinal_position
    `);
    
    console.log('\nCustomerAddress columns:');
    customerAddressCols.rows.forEach(c => console.log(`  ${c.column_name} (${c.data_type}, nullable=${c.is_nullable}, default=${c.column_default})`));
    
    // Check indexes
    const orderStoreIdx = await pool.query(`
      SELECT index_name FROM information_schema.statistics 
      WHERE table_name = 'OrderStore'
    `);
    
    const customerAddressIdx = await pool.query(`
      SELECT index_name FROM information_schema.statistics 
      WHERE table_name = 'CustomerAddress'
    `);
    
    console.log('\nOrderStore indexes:', orderStoreIdx.rows.map(i => i.index_name));
    console.log('CustomerAddress indexes:', customerAddressIdx.rows.map(i => i.index_name));
    
    // Check foreign keys
    const fkOrderStore = await pool.query(`
      SELECT cu.column_name, ccu.table_name AS referenced_table, ccu.column_name AS referenced_column
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage cu ON tc.constraint_name = cu.constraint_name
      JOIN information_schema.column_column_usage ccu ON tc.constraint_name = ccu.constraint_name
      WHERE tc.table_name = 'OrderStore' AND tc.constraint_type = 'FOREIGN KEY'
    `);
    
    const fkCustomerAddress = await pool.query(`
      SELECT cu.column_name, ccu.table_name AS referenced_table, ccu.column_name AS referenced_column
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage cu ON tc.constraint_name = cu.constraint_name
      JOIN information_schema.column_column_usage ccu ON tc.constraint_name = ccu.constraint_name
      WHERE tc.table_name = 'CustomerAddress' AND tc.constraint_type = 'FOREIGN KEY'
    `);
    
    console.log('\nOrderStore FKs:', fkOrderStore.rows.length > 0 ? fkOrderStore.rows.map(f => `${f.column_name} -> ${f.referenced_table}.${f.referenced_column}`) : 'None');
    console.log('CustomerAddress FKs:', fkCustomerAddress.rows.length > 0 ? fkCustomerAddress.rows.map(f => `${f.column_name} -> ${f.referenced_table}.${f.referenced_column}`) : 'None');
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();