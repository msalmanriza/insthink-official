import { Router } from 'express';
import { subscribeNewsletter } from '../controllers/newsletterController';
import { newsletterLimiter } from '../middleware/rateLimit';
import { sanitizeRequest } from '../middleware/sanitizeInput';

const router = Router();

router.post('/', sanitizeRequest, newsletterLimiter, subscribeNewsletter);

export default router;
