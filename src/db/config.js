function isRdsHost(host) {
  return typeof host === 'string' && host.includes('.rds.amazonaws.com');
}

function useSsl() {
  const flag = process.env.DB_SSL;
  if (flag === '0' || flag === 'false') return false;
  if (flag === '1' || flag === 'true') return true;
  return isRdsHost(process.env.DB_HOST);
}

/** Shared MySQL connection options (local + RDS). */
function getMysqlOptions(extra = {}) {
  const host = process.env.DB_HOST || '127.0.0.1';
  const options = {
    host,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ...extra,
  };

  if (extra.database === undefined && process.env.DB_NAME) {
    options.database = process.env.DB_NAME;
  }

  if (useSsl()) {
    options.ssl = { rejectUnauthorized: false };
  }

  return options;
}

module.exports = { getMysqlOptions, isRdsHost, useSsl };