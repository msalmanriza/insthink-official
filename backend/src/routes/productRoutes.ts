import { Router } from 'express';
import {
  getPublicProduct,
  listPublicProducts,
} from '../controllers/productController';

const router = Router();

router.get('/', listPublicProducts);
router.get('/:id', getPublicProduct);

export default router;
