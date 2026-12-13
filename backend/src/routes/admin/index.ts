import { Router } from 'express';
import { authorize, protect } from '../../middleware/auth';
import categoryRoutes from './categoryRoutes';
import customerRoutes from './customerRoutes';
import inventoryRoutes from './inventoryRoutes';
import newsletterRoutes from './newsletterRoutes';
import orderRoutes from './orderRoutes';
import productRoutes from './productRoutes';

const router = Router();

router.use(protect, authorize('admin'));

router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/orders', orderRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/customers', customerRoutes);
router.use('/newsletter', newsletterRoutes);

export default router;
