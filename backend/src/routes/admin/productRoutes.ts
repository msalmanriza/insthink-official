import { Router } from 'express';
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminProduct,
  listAdminProducts,
  updateAdminProduct,
} from '../../controllers/adminProductController';

const router = Router();

router.get('/', listAdminProducts);
router.post('/', createAdminProduct);
router.get('/:id', getAdminProduct);
router.put('/:id', updateAdminProduct);
router.patch('/:id', updateAdminProduct);
router.delete('/:id', deleteAdminProduct);

export default router;
