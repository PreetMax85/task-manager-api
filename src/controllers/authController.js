import { authService } from '../services/authService.js';

export const authController = {
  async register(req, res) {
    const result = await authService.register(req.validated.body);
    res.status(201).json({ data: result });
  },

  async login(req, res) {
    const result = await authService.login(req.validated.body);
    res.status(200).json({ data: result });
  },

  me(req, res) {
    const user = authService.getProfile(req.user.id);
    res.status(200).json({ data: user });
  },
};
