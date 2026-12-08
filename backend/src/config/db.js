import pg from 'pg';
import { databaseUrl } from './env.js';

const { Pool, types } = pg;

// Return DATE columns (OID 1082) as plain 'YYYY-MM-DD' strings instead of JS Dates,
// which avoids timezone shifts.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({ connectionString: databaseUrl });

export default pool;
