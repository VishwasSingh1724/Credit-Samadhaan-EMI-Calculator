import { Router } from 'express';

export const healthRouter = Router().get('/', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ status: 'ok', uptime: process.uptime() });
});
