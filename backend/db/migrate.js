import { readFileSync } from 'node:fs';
import pool from '../src/config/db.js';

/** Creates the tables from schema.sql. Safe to run more than once. */
export async function runMigration() {
  const sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
}
