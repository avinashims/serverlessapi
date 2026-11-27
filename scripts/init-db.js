require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getMysqlOptions } = require('../src/db/config');

const REQUIRED_TABLES = ['guests', 'rooms', 'bookings'];

async function main() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'hotel_management';
  const rdsMode =
    process.argv.includes('--rds') ||
    process.env.DB_INIT_RDS === '1' ||
    process.env.DB_INIT_RDS === 'true';

  if (!process.env.DB_HOST && !fs.existsSync(path.join(__dirname, '..', '.env'))) {
    console.error(`
No .env file found.

1. Copy .env.example to .env
2. Set DB_HOST, DB_USER, DB_PASSWORD, DB_NAME (and DB_PORT if not 3306)
3. Run: npm run db:init

For Amazon RDS (database already created in console), also set:
   DB_INIT_RDS=1
`);
    process.exit(1);
  }

  const schemaFile = rdsMode ? 'tables-only.sql' : 'schema.sql';
  const schemaPath = path.join(__dirname, '..', 'sql', schemaFile);
  let sql = fs.readFileSync(schemaPath, 'utf8');

  if (rdsMode) {
    sql = `USE \`${dbName.replace(/`/g, '')}\`;\n${sql}`;
  }

  console.log(`Connecting to ${user}@${host}:${port} ...`);
  console.log(`Applying ${schemaFile} (database: ${dbName}) ...`);

  const connection = await mysql.createConnection({
    ...getMysqlOptions(),
    multipleStatements: true,
  });

  try {
    await connection.query(sql);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      console.error(`
Cannot connect to MySQL at ${host}:${port}.

- Start MySQL locally (XAMPP/WAMP/Docker), or
- Point .env to your RDS endpoint (DB_HOST=xxx.rds.amazonaws.com)
`);
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Login failed. Check DB_USER and DB_PASSWORD in .env');
    } else if (err.code === 'ER_BAD_DB_ERROR' && rdsMode) {
      console.error(`Database "${dbName}" does not exist. Create it in RDS/MySQL first, then run again.`);
    }
    throw err;
  }

  const verifyConn = await mysql.createConnection(
    getMysqlOptions({ database: dbName })
  );

  try {
    const inList = REQUIRED_TABLES.map(() => '?').join(', ');
    const [rows] = await verifyConn.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${inList})`,
      [dbName, ...REQUIRED_TABLES]
    );
    const found = rows.map((r) => r.TABLE_NAME);
    const missing = REQUIRED_TABLES.filter((t) => !found.includes(t));

    if (missing.length) {
      console.error('Schema ran but these tables are still missing:', missing.join(', '));
      process.exit(1);
    }

    console.log('Database schema applied successfully.');
    console.log('Tables in', dbName + ':', found.join(', '));
  } finally {
    await verifyConn.end();
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Failed to initialize database:', err.message);
  process.exit(1);
});