import AppError from '../utils/AppError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

export function validateRegister({ name, email, password }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) throw new AppError('Please enter your name.');
  if (cleanName.length > 100) throw new AppError('Name must be 100 characters or fewer.');

  const cleanEmail = normalizeEmail(email);
  if (!EMAIL_PATTERN.test(cleanEmail)) throw new AppError('Please enter a valid email address.');

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  // bcrypt only uses the first 72 bytes of a password.
  if (Buffer.byteLength(password) > 72) throw new AppError('Password is too long (max 72 characters).');

  return { name: cleanName, email: cleanEmail, password };
}

export function validateLogin({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || typeof password !== 'string' || !password) {
    throw new AppError('Please enter your email and password.');
  }
  return { email: cleanEmail, password };
}
