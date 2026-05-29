import { Router } from 'express';
import { 
  getAgreements, getAgreementById, createAgreement, updateAgreement, deleteAgreement, compareRates 
} from '../controllers/agreementController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

const managerRoles = ['Super Admin', 'Operations Manager', 'Regional Manager'];
const adminRoles = ['Super Admin', 'Operations Manager'];

router.get('/agreements', authenticateToken, getAgreements);
router.get('/agreements/compare', authenticateToken, compareRates);
router.get('/agreements/:id', authenticateToken, getAgreementById);
router.post('/agreements', authenticateToken, authorizeRoles(managerRoles), createAgreement);
router.put('/agreements/:id', authenticateToken, authorizeRoles(managerRoles), updateAgreement);
router.delete('/agreements/:id', authenticateToken, authorizeRoles(adminRoles), deleteAgreement);

export default router;
