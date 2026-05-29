import { Router } from 'express';
import { 
  getAirlines, getAirlineById, createAirline, updateAirline, deleteAirline,
  getAgents, getAgentById, createAgent, updateAgent, deleteAgent,
  getTransportPartners, getTransportPartnerById, createTransportPartner, updateTransportPartner, deleteTransportPartner
} from '../controllers/partnerController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

const managerRoles = ['Super Admin', 'Operations Manager', 'Regional Manager'];
const adminRoles = ['Super Admin', 'Operations Manager'];

// Airline routes
router.get('/airlines', authenticateToken, getAirlines);
router.get('/airlines/:id', authenticateToken, getAirlineById);
router.post('/airlines', authenticateToken, authorizeRoles(managerRoles), createAirline);
router.put('/airlines/:id', authenticateToken, authorizeRoles(managerRoles), updateAirline);
router.delete('/airlines/:id', authenticateToken, authorizeRoles(adminRoles), deleteAirline);

// Airport Agent routes
router.get('/agents', authenticateToken, getAgents);
router.get('/agents/:id', authenticateToken, getAgentById);
router.post('/agents', authenticateToken, authorizeRoles(managerRoles), createAgent);
router.put('/agents/:id', authenticateToken, authorizeRoles(managerRoles), updateAgent);
router.delete('/agents/:id', authenticateToken, authorizeRoles(adminRoles), deleteAgent);

// Transport Partner routes
router.get('/vendors', authenticateToken, getTransportPartners);
router.get('/vendors/:id', authenticateToken, getTransportPartnerById);
router.post('/vendors', authenticateToken, authorizeRoles(managerRoles), createTransportPartner);
router.put('/vendors/:id', authenticateToken, authorizeRoles(managerRoles), updateTransportPartner);
router.delete('/vendors/:id', authenticateToken, authorizeRoles(adminRoles), deleteTransportPartner);

export default router;
