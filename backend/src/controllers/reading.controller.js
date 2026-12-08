import * as readingService from '../services/reading.service.js';
import AppError from '../utils/AppError.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Parses a positive integer from a query/param string, or returns the fallback. */
function positiveInt(value, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError('Reading not found.', 404);
  return id;
}

export async function list(req, res) {
  const page = positiveInt(req.query.page, 1);
  const limit = Math.min(positiveInt(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  res.json(await readingService.list(req.userId, { page, limit }));
}

export async function create(req, res) {
  const reading = await readingService.create(req.userId, req.body, req.today);
  res.status(201).json({ reading });
}

export async function update(req, res) {
  const reading = await readingService.update(req.userId, parseId(req), req.body, req.today);
  res.json({ reading });
}

export async function remove(req, res) {
  await readingService.remove(req.userId, parseId(req));
  res.status(204).end();
}
