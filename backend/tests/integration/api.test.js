// Runs the real Express app against the test database (TEST_DATABASE_URL).
import request from 'supertest';
import app from '../../src/app.js';
import pool from '../../src/config/db.js';
import { runMigration } from '../../db/migrate.js';

const PASSWORD = 'Secret123';
let counter = 0;

/** Registers a fresh user and returns a supertest helper that sends their token. */
async function createUser() {
  counter += 1;
  const email = `user${counter}@test.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password: PASSWORD });
  const { token } = res.body;
  return {
    email,
    id: res.body.user.id,
    get: (url, headers = {}) => request(app).get(url).set('Authorization', `Bearer ${token}`).set(headers),
    post: (url, body, headers = {}) => request(app).post(url).set('Authorization', `Bearer ${token}`).set(headers).send(body),
    put: (url, body) => request(app).put(url).set('Authorization', `Bearer ${token}`).send(body),
    del: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
  };
}

const reading = (overrides = {}) => ({ date: '2026-10-15', slot: 'morning', value: 100, ...overrides });

beforeAll(async () => {
  await runMigration();
});

beforeEach(async () => {
  await pool.query('TRUNCATE users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  it('registers, stores a bcrypt hash (not the password) and logs in', async () => {
    const user = await createUser();

    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [user.id]);
    expect(rows[0].password_hash).not.toBe(PASSWORD);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);

    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeDefined();
    expect(login.body.user).not.toHaveProperty('password_hash');
  });

  it('rejects a duplicate email and a wrong password', async () => {
    const user = await createUser();

    const dup = await request(app).post('/api/auth/register').send({ name: 'X', email: user.email, password: PASSWORD });
    expect(dup.status).toBe(409);

    const bad = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-password' });
    expect(bad.status).toBe(401);
  });

  it('blocks requests without a token', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });
});

describe('readings', () => {
  it('creates, edits and deletes a reading', async () => {
    const user = await createUser();

    const created = await user.post('/api/readings', reading());
    expect(created.status).toBe(201);
    expect(created.body.reading).toMatchObject({ date: '2026-10-15', slot: 'morning', value: 100 });

    const { id } = created.body.reading;
    const edited = await user.put(`/api/readings/${id}`, { value: 130 });
    expect(edited.status).toBe(200);
    expect(edited.body.reading.value).toBe(130);

    expect((await user.del(`/api/readings/${id}`)).status).toBe(204);
    expect((await user.get('/api/readings')).body.readings).toHaveLength(0);
  });

  it.each([
    [{ value: '' }, 'Please enter a glucose value.'],
    [{ value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ date: '2999-01-01' }, 'Date cannot be in the future.'],
  ])('rejects invalid input %j', async (overrides, message) => {
    const user = await createUser();
    const res = await user.post('/api/readings', reading(overrides));
    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
  });

  it('allows only one reading per slot per day', async () => {
    const user = await createUser();
    await user.post('/api/readings', reading({ slot: 'after_lunch' }));

    const res = await user.post('/api/readings', reading({ slot: 'after_lunch', value: 150 }));
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You already have an After lunch reading for this date.');
  });

  it('allows at most 4 readings per day', async () => {
    const user = await createUser();
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      expect((await user.post('/api/readings', reading({ slot }))).status).toBe(201);
    }

    const res = await user.post('/api/readings', reading({ slot: 'morning' }));
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('You can add only 4 readings per day.');
  });

  it('does not let an edit collide with another slot on the same day', async () => {
    const user = await createUser();
    await user.post('/api/readings', reading({ slot: 'morning' }));
    const second = await user.post('/api/readings', reading({ slot: 'after_lunch' }));

    const res = await user.put(`/api/readings/${second.body.reading.id}`, { slot: 'morning' });
    expect(res.status).toBe(409);
  });

  it("keeps each user's readings private", async () => {
    const alice = await createUser();
    const bob = await createUser();
    const { body } = await alice.post('/api/readings', reading());

    expect((await bob.get('/api/readings')).body.readings).toHaveLength(0);
    expect((await bob.put(`/api/readings/${body.reading.id}`, { value: 200 })).status).toBe(404);
    expect((await bob.del(`/api/readings/${body.reading.id}`)).status).toBe(404);
    expect((await alice.get('/api/readings')).body.readings).toHaveLength(1);
  });

  it('paginates the list', async () => {
    const user = await createUser();
    for (const day of ['01', '02', '03']) await user.post('/api/readings', reading({ date: `2026-09-${day}` }));

    const res = await user.get('/api/readings?page=2&limit=2');
    expect(res.body.readings).toHaveLength(1);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });
});

describe('reports (selected date 15 Oct 2026)', () => {
  const SELECTED = '2026-10-15';

  async function seedReadings(user) {
    const data = [
      ['2026-09-10', 'morning', 100], // previous month
      ['2026-09-30', 'morning', 140], // previous month
      ['2026-10-01', 'morning', 90], // month to date
      ['2026-10-15', 'morning', 110], // selected day
      ['2026-10-15', 'after_lunch', 171], // selected day
      ['2026-10-16', 'morning', 300], // after selected date - must be excluded
    ];
    for (const [date, slot, value] of data) {
      await user.post('/api/readings', { date, slot, value });
    }
  }

  it('calculates daily, month-to-date and monthly stats', async () => {
    const user = await createUser();
    await seedReadings(user);

    const daily = (await user.get(`/api/reports/daily?date=${SELECTED}`)).body.report;
    expect(daily).toMatchObject({ count: 2, highest: 171, lowest: 110, average: 140.5 });
    expect(daily.readings.map((r) => r.slot)).toEqual(['morning', 'after_lunch']);

    const mtd = (await user.get(`/api/reports/month-to-date?date=${SELECTED}`)).body.report;
    expect(mtd).toMatchObject({ from: '2026-10-01', to: SELECTED, count: 3, highest: 171, lowest: 90, average: 123.7 });
    // Trend = one row per day with readings, one column per slot (null when that slot is empty).
    expect(mtd.trend).toEqual([
      { date: '2026-10-01', morning: 90, after_breakfast: null, after_lunch: null, after_dinner: null },
      { date: '2026-10-15', morning: 110, after_breakfast: null, after_lunch: 171, after_dinner: null },
    ]);

    const monthly = (await user.get(`/api/reports/monthly?date=${SELECTED}`)).body.report;
    expect(monthly).toMatchObject({ from: '2026-09-01', to: '2026-09-30', count: 2, highest: 140, lowest: 100, average: 120 });
  });

  it('returns count 0 and null stats when there are no readings', async () => {
    const user = await createUser();
    const { report } = (await user.get(`/api/reports/daily?date=${SELECTED}`)).body;
    expect(report).toMatchObject({ count: 0, highest: null, lowest: null, average: null, readings: [] });
  });

  it('rejects a bad date or unknown report type', async () => {
    const user = await createUser();
    expect((await user.get('/api/reports/daily?date=nope')).status).toBe(400);
    expect((await user.get(`/api/reports/weekly?date=${SELECTED}`)).status).toBe(404);
  });
});

describe('robustness', () => {
  it('answers 400 (not 500) when the request has no body', async () => {
    const user = await createUser();
    expect((await user.post('/api/readings')).status).toBe(400);
    expect((await request(app).post('/api/auth/login')).status).toBe(400);
    expect((await request(app).post('/api/auth/register')).status).toBe(400);
  });

  it('reports database health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('serves the API docs', async () => {
    expect((await request(app).get('/api/docs/')).status).toBe(200);
  });
});

describe("the user's own 'today' (X-Client-Date)", () => {
  const dayFromNow = (days) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };

  it("accepts tomorrow's UTC date for a user whose local date is already tomorrow", async () => {
    const user = await createUser();
    const tomorrow = dayFromNow(1);
    const res = await user.post('/api/readings', reading({ date: tomorrow }), { 'X-Client-Date': tomorrow });
    expect(res.status).toBe(201);
  });

  it('still rejects a future date, and ignores an implausible client date', async () => {
    const user = await createUser();
    const farFuture = dayFromNow(5);
    const res = await user.post('/api/readings', reading({ date: farFuture }), { 'X-Client-Date': farFuture });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });
});

describe('glucose status and extra report stats', () => {
  it('flags each reading as low, in range or high', async () => {
    const user = await createUser();
    const low = await user.post('/api/readings', reading({ slot: 'morning', value: 60 }));
    const fine = await user.post('/api/readings', reading({ slot: 'after_breakfast', value: 150 }));
    const high = await user.post('/api/readings', reading({ slot: 'after_lunch', value: 200 }));

    expect(low.body.reading.status).toBe('low');
    expect(fine.body.reading.status).toBe('in_range');
    expect(high.body.reading.status).toBe('high');

    const list = (await user.get('/api/readings')).body.readings;
    expect(list.map((r) => r.status).sort()).toEqual(['high', 'in_range', 'low']);
  });

  it('adds in-range %, estimated A1c and a per-day trend to the month reports', async () => {
    const user = await createUser();
    for (const [date, slot, value] of [
      ['2026-10-01', 'morning', 100], // in range
      ['2026-10-01', 'after_lunch', 200], // high
      ['2026-10-02', 'morning', 60], // low
      ['2026-10-02', 'after_dinner', 120], // in range
    ]) {
      await user.post('/api/readings', { date, slot, value });
    }

    const { report } = (await user.get('/api/reports/month-to-date?date=2026-10-15')).body;
    expect(report.inRangePercent).toBe(50);
    expect(report.estimatedA1c).toBe(5.8); // average 120 -> (120 + 46.7) / 28.7
    expect(report.trend).toEqual([
      { date: '2026-10-01', morning: 100, after_breakfast: null, after_lunch: 200, after_dinner: null },
      { date: '2026-10-02', morning: 60, after_breakfast: null, after_lunch: null, after_dinner: 120 },
    ]);

    const daily = (await user.get('/api/reports/daily?date=2026-10-01')).body.report;
    expect(daily.inRangePercent).toBe(50);
    expect(daily.readings.map((r) => r.status)).toEqual(['in_range', 'high']);
    expect(daily).not.toHaveProperty('trend');
  });

  it('has null extras when there is no data', async () => {
    const user = await createUser();
    const { report } = (await user.get('/api/reports/monthly?date=2026-10-15')).body;
    expect(report).toMatchObject({ count: 0, inRangePercent: null, estimatedA1c: null, trend: [] });
  });
});
