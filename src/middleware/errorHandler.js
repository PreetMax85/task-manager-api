import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON',
        requestId: req.id,
      },
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds size limit',
        requestId: req.id,
      },
    });
  }

  if (err instanceof AppError) {
    const payload = {
      code: err.code,
      message: err.message,
      requestId: req.id,
    };
    if (err.details) payload.details = err.details;
    return res.status(err.statusCode).json({ error: payload });
  }

  if (env.nodeEnv !== 'test') {
    console.error(`[error] ${req.id}`, err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.nodeEnv === 'production' ? 'An unexpected error occurred' : err.message || 'Internal server error',
      requestId: req.id,
    },
  });
}
