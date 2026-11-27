require('dotenv').config();
const mysql = require('mysql2/promise');
const { getMysqlOptions } = require('../src/db/config');

async function main() {
  const connection = await mysql.createConnection(
    getMysqlOptions({ database: process.env.DB_NAME || 'hotel_management' })
  );

  try {
    const [tables] = await connection.query('SHOW TABLES');
    console.log('Tables:', tables.length ? tables : '(none — run npm run db:init)');
    for (const row of tables) {
      const name = Object.values(row)[0];
      const [[{ c }]] = await connection.query(`SELECT COUNT(*) AS c FROM \`${name}\``);
      console.log(`  ${name}: ${c} rows`);
    }
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});