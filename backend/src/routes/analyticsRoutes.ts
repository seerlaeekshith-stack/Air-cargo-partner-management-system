import { Router } from 'express';
import { getDashboardStats, getAuditLogs } from '../controllers/analyticsController';
import { authenticateToken, authorizeRoles } from '../middleware/auth';

const router = Router();

router.get('/dashboard-stats', authenticateToken, getDashboardStats);
router.get('/audit-logs', authenticateToken, authorizeRoles(['Super Admin', 'Operations Manager']), getAuditLogs);

export default router;
