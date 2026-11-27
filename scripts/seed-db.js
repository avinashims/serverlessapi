require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getMysqlOptions } = require('../src/db/config');

async function main() {
  const dbName = process.env.DB_NAME || 'hotel_management';
  const force = process.argv.includes('--force');

  if (!process.env.DB_HOST && !fs.existsSync(path.join(__dirname, '..', '.env'))) {
    console.error('Create .env with RDS DB_HOST, DB_USER, DB_PASSWORD, DB_NAME then rerun.');
    process.exit(1);
  }

  const connection = await mysql.createConnection(
    getMysqlOptions({ database: dbName, multipleStatements: true })
  );

  try {
    const [tables] = await connection.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('guests','rooms','bookings')`,
      [dbName]
    );
    if (tables.length < 3) {
      console.error('Tables missing. Run first: npm run db:init:rds');
      process.exit(1);
    }

    const [[{ guests }]] = await connection.query('SELECT COUNT(*) AS guests FROM guests');
    if (Number(guests) > 0 && !force) {
      console.log(`Database already has data (${guests} guests). Use --force to run seed anyway (INSERT IGNORE).`);
    }

    const seedPath = path.join(__dirname, '..', 'sql', 'seed.sql');
    const sql = fs.readFileSync(seedPath, 'utf8');
    await connection.query(sql);

    const [[g]] = await connection.query('SELECT COUNT(*) AS c FROM guests');
    const [[r]] = await connection.query('SELECT COUNT(*) AS c FROM rooms');
    const [[b]] = await connection.query('SELECT COUNT(*) AS c FROM bookings');

    console.log('Seed completed.');
    console.log(`  guests: ${g.c}, rooms: ${r.c}, bookings: ${b.c}`);
    console.log('Sample guest id for Postman:', '11111111-1111-1111-1111-111111111101');
    console.log('Sample room id:', '22222222-2222-2222-2222-222222222201');
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});