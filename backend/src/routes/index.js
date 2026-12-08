import { Router } from 'express';
import requireAuth from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import * as auth from '../controllers/auth.controller.js';
import * as readings from '../controllers/reading.controller.js';
import * as reports from '../controllers/report.controller.js';

const router = Router();

router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.get('/auth/me', requireAuth, auth.me);

router.use('/readings', requireAuth);
router.get('/readings', readings.list);
router.post('/readings', readings.create);
router.put('/readings/:id', readings.update);
router.delete('/readings/:id', readings.remove);

router.get('/reports/:type', requireAuth, reports.getReport);

export default router;
