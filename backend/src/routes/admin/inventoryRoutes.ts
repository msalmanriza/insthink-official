import { Router } from 'express';
import {
  adjustInventory,
  listInventory,
} from '../../controllers/adminInventoryController';

const router = Router();

router.get('/', listInventory);
router.post('/', adjustInventory);

export default router;
