import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { usersStore } from '../store/usersStore.js';
import { AppError } from '../utils/appError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function issueToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export const authService = {
  async register({ name, email, password }) {
    if (usersStore.findByEmail(email)) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
    }

    const passwordHash = await hashPassword(password);
    const user = usersStore.create({
      id: randomUUID(),
      name,
      email,
      role: 'user',
      passwordHash,
      createdAt: new Date().toISOString(),
    });

    return {
      user: toPublicUser(user),
      token: issueToken(user),
    };
  },

  async login({ email, password }) {
    const user = usersStore.findByEmail(email);
    if (!user) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return {
      user: toPublicUser(user),
      token: issueToken(user),
    };
  },

  getProfile(userId) {
    const user = usersStore.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }
    return toPublicUser(user);
  },
};
