import { Router, Response } from 'express';
import { db } from '../config/db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/search', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { q } = req.query;

  if (!q) {
    return res.json([]);
  }

  const searchTerm = `%${q}%`;
  
  try {
    // Run searches in parallel
    const [airlines, agents, vendors, agreements, contracts] = await Promise.all([
      db.query(
        "SELECT id, 'airline' as type, name as title, country as description, iata_code as label FROM airlines WHERE name LIKE ? OR iata_code LIKE ? OR contact_name LIKE ?",
        [searchTerm, searchTerm, searchTerm]
      ),
      db.query(
        "SELECT id, 'agent' as type, agent_name as title, airport_name as description, airport_code as label FROM airport_agents WHERE agent_name LIKE ? OR airport_name LIKE ? OR airport_code LIKE ?",
        [searchTerm, searchTerm, searchTerm]
      ),
      db.query(
        "SELECT id, 'vendor' as type, company_name as title, regions_covered as description, rating as label FROM transport_partners WHERE company_name LIKE ? OR regions_covered LIKE ?",
        [searchTerm, searchTerm]
      ),
      db.query(
        "SELECT id, 'agreement' as type, agreement_number as title, route as description, cargo_type as label FROM agreements WHERE agreement_number LIKE ? OR route LIKE ?",
        [searchTerm, searchTerm]
      ),
      db.query(
        "SELECT id, 'contract' as type, contract_number as title, partner_name as description, status as label FROM contracts WHERE contract_number LIKE ? OR partner_name LIKE ?",
        [searchTerm, searchTerm]
      )
    ]);

    // Format and combine
    const merged = [
      ...airlines.map(x => ({ ...x, url: `/partners?tab=airlines&id=${x.id}` })),
      ...agents.map(x => ({ ...x, url: `/partners?tab=agents&id=${x.id}` })),
      ...vendors.map(x => ({ ...x, url: `/partners?tab=vendors&id=${x.id}` })),
      ...agreements.map(x => ({ ...x, url: `/agreements?id=${x.id}` })),
      ...contracts.map(x => ({ ...x, url: `/contracts?id=${x.id}` }))
    ];

    return res.json(merged);
  } catch (error) {
    console.error('Global search error:', error);
    return res.status(500).json({ error: 'Database search query failed' });
  }
});

export default router;
