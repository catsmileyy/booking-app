const { randomBytes } = require('node:crypto');

const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'Set TEST_DATABASE_URL to a dedicated PostgreSQL database before running e2e tests.',
  );
}

const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
  throw new Error(
    `Refusing to run e2e tests against database "${databaseName}". Its name must include a separate "test" segment.`,
  );
}

process.env.DATABASE_URL = databaseUrl;
process.env.JWT_SECRET =
  process.env.TEST_JWT_SECRET?.trim() || randomBytes(32).toString('hex');
