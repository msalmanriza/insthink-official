import { Router } from 'express';
import { createOrder, listMyOrders } from '../controllers/orderController';
import { protect } from '../middleware/auth';

const router = Router();

router.use(protect);

router.post('/', createOrder);
router.get('/my', listMyOrders);

export default router;
