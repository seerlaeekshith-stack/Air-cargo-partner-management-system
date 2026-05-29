import { Router } from 'express';
import { recommendPartners, suggestPricing, analyzeManualText } from '../controllers/aiController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/recommend', authenticateToken, recommendPartners);
router.post('/suggest-pricing', authenticateToken, suggestPricing);
router.post('/analyze-text', authenticateToken, analyzeManualText);

export default router;
