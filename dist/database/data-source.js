import { DataSource } from 'typeorm';
import { createDatabaseOptions } from './database-options.js';
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set to run database migrations.');
}
export default new DataSource(createDatabaseOptions(databaseUrl));
//# sourceMappingURL=data-source.js.map