const { runMigration } = require('./runMigrations');

const ACTIONS = {
  migrate: { migrate: true, seed: false },
  seed: { migrate: false, seed: true },
  setup: { migrate: true, seed: true },
};

exports.handler = async (event) => {
  const expectedSecret = process.env.DB_MIGRATION_SECRET;
  if (expectedSecret) {
    const given = event?.secret || event?.headers?.['x-migration-secret'];
    if (given !== expectedSecret) {
      return { statusCode: 403, body: JSON.stringify({ ok: false, error: 'Invalid migration secret' }) };
    }
  }

  const action = event?.action || 'migrate';
  const opts = ACTIONS[action];
  if (!opts) {
    return {
      statusCode: 400,
      body: JSON.stringify({ ok: false, error: 'action must be migrate | seed | setup' }),
    };
  }

  try {
    const result = await runMigration(opts);
    return { statusCode: 200, body: JSON.stringify(result) };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      body: JSON.stringify({ ok: false, error: err.message, code: err.code }),
    };
  }
};