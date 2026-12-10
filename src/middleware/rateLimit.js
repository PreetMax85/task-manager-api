import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export function rateLimit({ windowMs = 60_000, max = 30 } = {}) {
  const hits = new Map();

  return (req, _res, next) => {
    if (env.nodeEnv === 'test') return next();

    const key = req.ip || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return next(new AppError(429, 'Too many requests, please try again later', 'RATE_LIMITED'));
    }

    next();
  };
}
