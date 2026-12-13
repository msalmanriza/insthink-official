import { Router } from 'express';
import { listPublicCategories } from '../controllers/categoryController';

const router = Router();

router.get('/', listPublicCategories);

export default router;
