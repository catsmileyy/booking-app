import { spawnSync } from 'node:child_process';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../dist/database/database-options.js';

const databaseUrl = process.env.TEST_DATABASE_URL;
const demoPassword = process.env.TEST_DEMO_PASSWORD;

if (!databaseUrl) {
  throw new Error(
    'Set TEST_DATABASE_URL to a dedicated PostgreSQL database before preparing e2e tests.',
  );
}

const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
  throw new Error(
    `Refusing to prepare database "${databaseName}". Its name must include a separate "test" segment.`,
  );
}

if (
  !demoPassword ||
  !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(
    demoPassword,
  )
) {
  throw new Error(
    'Set TEST_DEMO_PASSWORD to at least 8 characters with uppercase, lowercase, a number, and a special character.',
  );
}

const dataSource = new DataSource(createDatabaseOptions(databaseUrl));
await dataSource.initialize();
try {
  await dataSource.runMigrations();
  console.info(`Migrations are up to date in "${databaseName}".`);
} finally {
  await dataSource.destroy();
}

const seed = spawnSync(process.execPath, ['dist/database/seed.js'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: databaseUrl,
    DEMO_PASSWORD: demoPassword,
  },
});

if (seed.error) {
  throw seed.error;
}
if (seed.status !== 0) {
  throw new Error(`Test database seeding failed with exit code ${seed.status}.`);
}
