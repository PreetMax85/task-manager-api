import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginBodySchema, registerBodySchema } from '../schemas/authSchemas.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 60_000, max: 30 });

router.post('/register', authLimiter, validate({ body: registerBodySchema }), authController.register);
router.post('/login', authLimiter, validate({ body: loginBodySchema }), authController.login);
router.get('/me', authenticate, authController.me);

export default router;
