// Creates a demo user with sample readings: npm run db:seed
// Safe to re-run: the demo user is deleted (readings cascade) and created again.
import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';
import { SLOT_KEYS } from '../src/utils/constants.js';
import { today } from '../src/utils/dates.js';

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };

// Typical (min, max) mg/dl per slot - fasting is lower than after meals.
const RANGES = {
  morning: [85, 130],
  after_breakfast: [120, 190],
  after_lunch: [115, 180],
  after_dinner: [115, 185],
};

// Small deterministic random generator so every seed run produces the same data.
function createRandom(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Builds readings from the 1st of last month up to today, so all three reports have data. */
function buildReadings() {
  const random = createRandom();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const todayIso = today();
  const rows = [];

  for (const day = new Date(start); toIso(day) <= todayIso; day.setDate(day.getDate() + 1)) {
    const date = toIso(day);
    // Today is partly filled in, so "add a reading" can be tried right away.
    const slots = date === todayIso ? SLOT_KEYS.slice(0, 2) : SLOT_KEYS;

    for (const slot of slots) {
      if (date !== todayIso && random() < 0.12) continue; // skip ~12% of readings, like a real patient
      const [min, max] = RANGES[slot];
      rows.push({ date, slot, value: Math.round(min + random() * (max - min)) });
    }
  }
  return rows;
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM users WHERE email = $1', [DEMO.email]);

    const passwordHash = await bcrypt.hash(DEMO.password, 10);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO.name, DEMO.email, passwordHash]
    );
    const userId = rows[0].id;

    const readings = buildReadings();
    // One INSERT for all rows: unnest() zips the three arrays into rows.
    await client.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       SELECT $1, d, s, v FROM unnest($2::date[], $3::text[], $4::int[]) AS t(d, s, v)`,
      [userId, readings.map((r) => r.date), readings.map((r) => r.slot), readings.map((r) => r.value)]
    );

    await client.query('COMMIT');
    console.log(`Seeded ${readings.length} readings.`);
    console.log(`Log in with  ${DEMO.email}  /  ${DEMO.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

try {
  await seed();
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
