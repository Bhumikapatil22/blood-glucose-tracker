// Creates the tables: npm run db:migrate
import pool from '../src/config/db.js';
import { runMigration } from '../db/migrate.js';

try {
  await runMigration();
  console.log('Database is ready.');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
