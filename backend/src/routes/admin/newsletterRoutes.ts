import { Router } from 'express';
import { listNewsletterSubscribers } from '../../controllers/newsletterController';

const router = Router();

router.get('/', listNewsletterSubscribers);

export default router;
