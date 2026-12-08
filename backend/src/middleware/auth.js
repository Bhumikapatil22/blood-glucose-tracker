import jwt from 'jsonwebtoken';
import { jwtSecret } from '../config/env.js';
import AppError from '../utils/AppError.js';

/** Requires `Authorization: Bearer <token>` and sets req.userId. */
export default function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('Please log in to continue.', 401);

  try {
    req.userId = Number(jwt.verify(token, jwtSecret).sub);
    next();
  } catch {
    throw new AppError('Your session has expired. Please log in again.', 401);
  }
}
