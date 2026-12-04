import dataSource from '../dist/database/data-source.js';

await dataSource.initialize();
try {
  const migrations = await dataSource.runMigrations();
  console.info(
    migrations.length > 0
      ? `Applied ${migrations.length} pending database migration(s).`
      : 'Database migrations are up to date.',
  );
} finally {
  await dataSource.destroy();
}
