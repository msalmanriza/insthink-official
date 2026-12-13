import { Router } from 'express';
import {
  deleteAdminOrder,
  listAdminOrders,
  updateAdminOrderStatus,
} from '../../controllers/adminOrderController';

const router = Router();

router.get('/', listAdminOrders);
router.patch('/:id/status', updateAdminOrderStatus);
router.delete('/:id', deleteAdminOrder);

export default router;
