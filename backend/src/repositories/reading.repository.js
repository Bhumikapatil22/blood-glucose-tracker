import pool from '../config/db.js';
import { TARGETS } from '../utils/constants.js';
import { SLOT_KEYS } from '../utils/constants.js';

// Every query is scoped by user_id so a user can never touch someone else's readings.
const COLUMNS = 'id, reading_date AS date, slot, value';

export async function findAll(userId, { limit, offset }) {
  const [list, total] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNS} FROM readings WHERE user_id = $1
       ORDER BY reading_date DESC, id DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    ),
    pool.query('SELECT COUNT(*)::int AS count FROM readings WHERE user_id = $1', [userId]),
  ]);
  return { readings: list.rows, total: total.rows[0].count };
}

export async function findById(userId, id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`, [id, userId]);
  return rows[0];
}

/** Readings of one day, ordered by time of day (slot order matches the day's flow). */
export async function findByDate(userId, date) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings WHERE user_id = $1 AND reading_date = $2
     ORDER BY CASE slot
       WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2
       WHEN 'after_lunch' THEN 3 ELSE 4 END`,
    [userId, date]
  );
  return rows;
}

/** Number of readings on a day, optionally ignoring one reading (used when editing). */
export async function countByDate(userId, date, excludeId = null) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND id <> COALESCE($3, -1)`,
    [userId, date, excludeId]
  );
  return rows[0].count;
}

export async function slotExists(userId, date, slot, excludeId = null) {
  const { rows } = await pool.query(
    `SELECT 1 FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> COALESCE($4, -1)`,
    [userId, date, slot, excludeId]
  );
  return rows.length > 0;
}

export async function create(userId, { date, slot, value }) {
  const { rows } = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [userId, date, slot, value]
  );
  return rows[0];
}

export async function update(userId, id, { date, slot, value }) {
  const { rows } = await pool.query(
    `UPDATE readings SET reading_date = $3, slot = $4, value = $5, updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING ${COLUMNS}`,
    [id, userId, date, slot, value]
  );
  return rows[0];
}

export async function remove(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, userId]);
  return rowCount > 0;
}

/**
 * Highest, lowest, average (1 decimal), count and number of in-range readings for a date range,
 * all computed by the database. "In range" uses the same targets as utils/glucose.js.
 */
export async function getStats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value), 1) AS average,
            COUNT(*)::int AS count,
            COUNT(*) FILTER (
              WHERE value >= $4 AND value <= CASE WHEN slot = 'morning' THEN $5::int ELSE $6::int END
            )::int AS in_range
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to, TARGETS.low, TARGETS.highFasting, TARGETS.highAfterMeal]
  );
  return rows[0];
}

/** Every reading in a date range, oldest first (used for the month trend chart). */
export async function findInRange(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT reading_date AS date, slot, value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date, id`,
    [userId, from, to]
  );
  return rows;
}
