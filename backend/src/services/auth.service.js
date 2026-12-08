import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { jwtSecret, jwtExpiresIn } from '../config/env.js';
import * as userRepository from '../repositories/user.repository.js';
import { validateRegister, validateLogin } from '../validators/auth.validator.js';
import AppError from '../utils/AppError.js';

const SALT_ROUNDS = 10;
const EMAIL_TAKEN = 'An account with this email already exists.';

const signToken = (user) => jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: jwtExpiresIn });

export async function register(input) {
  const { name, email, password } = validateRegister(input);

  if (await userRepository.findByEmail(email)) throw new AppError(EMAIL_TAKEN, 409);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await userRepository.create({ name, email, passwordHash });
    return { user, token: signToken(user) };
  } catch (err) {
    if (err.code === '23505') throw new AppError(EMAIL_TAKEN, 409); // two sign-ups raced
    throw err;
  }
}

export async function login(input) {
  const { email, password } = validateLogin(input);

  const found = await userRepository.findByEmail(email);
  const valid = found && (await bcrypt.compare(password, found.password_hash));
  // Same message for unknown email and wrong password, so accounts can't be probed.
  if (!valid) throw new AppError('Invalid email or password.', 401);

  const user = { id: found.id, name: found.name, email: found.email };
  return { user, token: signToken(user) };
}
