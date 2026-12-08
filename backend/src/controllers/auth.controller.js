import * as authService from '../services/auth.service.js';
import * as userRepository from '../repositories/user.repository.js';
import AppError from '../utils/AppError.js';

export async function register(req, res) {
  res.status(201).json(await authService.register(req.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.body));
}

export async function me(req, res) {
  const user = await userRepository.findById(req.userId);
  if (!user) throw new AppError('Account not found.', 401);
  res.json({ user });
}
