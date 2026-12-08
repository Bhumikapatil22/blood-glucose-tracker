import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env.js';

/** Slows down password guessing on login / register: 20 attempts per 15 minutes per IP. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTest, // the integration tests register many users from one IP
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});
