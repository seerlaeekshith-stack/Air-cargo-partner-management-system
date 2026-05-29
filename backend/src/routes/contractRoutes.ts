import { Router } from 'express';
import { 
  getContracts, getContractById, createContract, updateContract, deleteContract, uploadContractDocument, upload
} from '../controllers/contractController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

const managerRoles = ['Super Admin', 'Operations Manager', 'Regional Manager'];
const adminRoles = ['Super Admin', 'Operations Manager'];

router.get('/contracts', authenticateToken, getContracts);
router.get('/contracts/:id', authenticateToken, getContractById);
router.post('/contracts', authenticateToken, authorizeRoles(managerRoles), createContract);
router.put('/contracts/:id', authenticateToken, authorizeRoles(managerRoles), updateContract);
router.delete('/contracts/:id', authenticateToken, authorizeRoles(adminRoles), deleteContract);

// Document uploading
router.post(
  '/contracts/:id/upload', 
  authenticateToken, 
  authorizeRoles(managerRoles), 
  upload.single('document'), 
  uploadContractDocument
);

export default router;
