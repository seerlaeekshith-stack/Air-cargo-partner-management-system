import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getSmartRecommendations, suggestPricingOptimizations, analyzeContractPDF } from '../services/aiService';

export const recommendPartners = async (req: AuthRequest, res: Response) => {
  const { route, cargo_type, weight } = req.body;

  if (!route || !cargo_type || !weight) {
    return res.status(400).json({ error: 'Missing parameters: route, cargo_type, and weight are required.' });
  }

  try {
    const recommendations = await getSmartRecommendations({
      route: route.toString().toUpperCase(),
      cargo_type: cargo_type.toString(),
      weight: Number(weight)
    });

    return res.json(recommendations);
  } catch (error: any) {
    console.error('Error generating AI partner recommendations:', error);
    return res.status(500).json({ error: error.message || 'AI engine failed to generate recommendations' });
  }
};

export const suggestPricing = async (req: AuthRequest, res: Response) => {
  const { route, currentRate } = req.body;

  if (!route || currentRate === undefined) {
    return res.status(400).json({ error: 'Route and currentRate are required' });
  }

  try {
    const suggestions = await suggestPricingOptimizations(
      route.toString().toUpperCase(),
      Number(currentRate)
    );

    return res.json(suggestions);
  } catch (error: any) {
    console.error('Error getting pricing suggestions:', error);
    return res.status(500).json({ error: error.message || 'AI pricing assistant failed' });
  }
};

export const analyzeManualText = async (req: AuthRequest, res: Response) => {
  const { fileName, contractText } = req.body;

  if (!contractText) {
    return res.status(400).json({ error: 'contractText is required' });
  }

  try {
    const analysis = await analyzeContractPDF(fileName || 'Manual_Input.txt', contractText);
    return res.json(analysis);
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'AI contract analyzer failed' });
  }
};
