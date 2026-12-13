import { Router } from 'express';
import adminRoutes from './admin';
import authRoutes from './authRoutes';
import categoryRoutes from './categoryRoutes';
import newsletterRoutes from './newsletterRoutes';
import orderRoutes from './orderRoutes';
import productRoutes from './productRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/newsletter', newsletterRoutes);
router.use('/admin', adminRoutes);

export default router;
