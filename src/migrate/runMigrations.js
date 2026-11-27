const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getMysqlOptions } = require('../db/config');

const ROOT = path.join(__dirname, '..', '..');

async function runSqlFile(connection, filename) {
  const filePath = path.join(ROOT, 'sql', filename);
  const sql = fs.readFileSync(filePath, 'utf8');
  await connection.query(sql);
}

async function runMigration({ migrate = true, seed = false } = {}) {
  const dbName = process.env.DB_NAME || 'hotel_management';
  const connection = await mysql.createConnection({
    ...getMysqlOptions({ database: dbName }),
    multipleStatements: true,
  });

  try {
    if (migrate) {
      await runSqlFile(connection, 'tables-only.sql');
    }
    if (seed) {
      await runSqlFile(connection, 'seed.sql');
    }

    const [[g]] = await connection.query('SELECT COUNT(*) AS c FROM guests');
    const [[r]] = await connection.query('SELECT COUNT(*) AS c FROM rooms');
    const [[b]] = await connection.query('SELECT COUNT(*) AS c FROM bookings');

    return {
      ok: true,
      database: dbName,
      counts: { guests: Number(g.c), rooms: Number(r.c), bookings: Number(b.c) },
    };
  } finally {
    await connection.end();
  }
}

module.exports = { runMigration };