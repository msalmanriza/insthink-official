import { Router } from 'express';
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from '../../controllers/adminCategoryController';

const router = Router();

router.get('/', listAdminCategories);
router.post('/', createAdminCategory);
router.get('/:id', getAdminCategory);
router.put('/:id', updateAdminCategory);
router.patch('/:id', updateAdminCategory);
router.delete('/:id', deleteAdminCategory);

export default router;
