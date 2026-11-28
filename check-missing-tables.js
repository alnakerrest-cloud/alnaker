const { Pool } = require('pg');

const prodUrl = 'postgresql://neondb_owner:npg_2Fs8yrWmNzPU@ep-aged-feather-bej8rk3r-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function main() {
  const pool = new Pool({ connectionString: prodUrl });
  
  try {
    // Check for OrderStore and CustomerAddress tables
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('OrderStore', 'CustomerAddress')
    `);
    
    console.log('OrderStore/CustomerAddress tables:', tables.rows.length > 0 ? tables.rows.map(t => t.table_name) : 'NOT FOUND');
    
    // List ALL tables
    const allTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\nAll tables in production database:', allTables.rows.length);
    allTables.rows.forEach(t => console.log(' -', t.table_name));
    
    // Check for any tables matching OrderStore or CustomerAddress patterns
    const orderStoreLike = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%OrderStore%'
    `);
    
    const customerAddressLike = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%CustomerAddress%'
    `);
    
    console.log('\nOrderStore-like tables:', orderStoreLike.rows.length > 0 ? orderStoreLike.rows.map(t => t.table_name) : 'None');
    console.log('CustomerAddress-like tables:', customerAddressLike.rows.length > 0 ? customerAddressLike.rows.map(t => t.table_name) : 'None');
    
    // If they exist somewhere, check their columns
    if (orderStoreLike.rows.length > 0) {
      const cols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${orderStoreLike.rows[0].table_name}' ORDER BY ordinal_position`);
      console.log(`\n${orderStoreLike.rows[0].table_name} columns:`, cols.rows.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }
    
    if (customerAddressLike.rows.length > 0) {
      const cols = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${customerAddressLike.rows[0].table_name}' ORDER BY ordinal_position`);
      console.log(`\n${customerAddressLike.rows[0].table_name} columns:`, cols.rows.map(c => `${c.column_name} (${c.data_type})`).join(', '));
    }
    
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    await pool.end();
  }
}

main();