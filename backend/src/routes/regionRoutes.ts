import { Router } from 'express';
import { getRegions, getRegionById, createRegion, updateRegion, deleteRegion } from '../controllers/regionController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

const managerRoles = ['Super Admin', 'Operations Manager', 'Regional Manager'];

router.get('/regions', authenticateToken, getRegions);
router.get('/regions/:id', authenticateToken, getRegionById);
router.post('/regions', authenticateToken, authorizeRoles(managerRoles), createRegion);
router.put('/regions/:id', authenticateToken, authorizeRoles(managerRoles), updateRegion);
router.delete('/regions/:id', authenticateToken, authorizeRoles(managerRoles), deleteRegion);

export default router;
