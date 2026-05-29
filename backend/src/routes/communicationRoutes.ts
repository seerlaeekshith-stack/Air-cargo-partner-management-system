import { Router } from 'express';
import { getCommunications, createCommunication, deleteCommunication } from '../controllers/communicationController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

const managerRoles = ['Super Admin', 'Operations Manager', 'Regional Manager'];

router.get('/communications', authenticateToken, getCommunications);
router.post('/communications', authenticateToken, authorizeRoles(managerRoles), createCommunication);
router.delete('/communications/:id', authenticateToken, authorizeRoles(managerRoles), deleteCommunication);

export default router;
