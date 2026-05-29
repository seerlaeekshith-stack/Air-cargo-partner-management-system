import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getAgreements = async (req: AuthRequest, res: Response) => {
  const { partnerId, partnerType, route, status } = req.query;
  let sql = 'SELECT * FROM agreements WHERE 1=1';
  const params: any[] = [];

  if (partnerId) {
    sql += ' AND partner_id = ?';
    params.push(Number(partnerId));
  }

  if (partnerType) {
    sql += ' AND partner_type = ?';
    params.push(partnerType.toString().toLowerCase());
  }

  if (route) {
    sql += ' AND route = ?';
    params.push(route.toString().toUpperCase());
  }

  if (status) {
    sql += ' AND status = ?';
    params.push(status.toString());
  }

  sql += ' ORDER BY id DESC';

  try {
    const agreements = await db.query(sql, params);
    
    // Resolve partner details dynamically
    const enrichedAgreements = await Promise.all(
      agreements.map(async (agr: any) => {
        let partnerName = 'Unknown Partner';
        if (agr.partner_type === 'airline') {
          const airline = await db.queryOne('SELECT name FROM airlines WHERE id = ?', [agr.partner_id]);
          if (airline) partnerName = airline.name;
        } else if (agr.partner_type === 'agent') {
          const agent = await db.queryOne('SELECT agent_name FROM airport_agents WHERE id = ?', [agr.partner_id]);
          if (agent) partnerName = agent.agent_name;
        } else if (agr.partner_type === 'vendor') {
          const vendor = await db.queryOne('SELECT company_name FROM transport_partners WHERE id = ?', [agr.partner_id]);
          if (vendor) partnerName = vendor.company_name;
        }
        return { ...agr, partner_name: partnerName };
      })
    );

    return res.json(enrichedAgreements);
  } catch (error) {
    console.error('Error getting agreements:', error);
    return res.status(500).json({ error: 'Database error fetching rate agreements' });
  }
};

export const getAgreementById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const agreement = await db.queryOne('SELECT * FROM agreements WHERE id = ?', [id]);
    if (!agreement) return res.status(404).json({ error: 'Rate agreement not found' });
    
    // Enrich with partner details
    let partnerName = 'Unknown Partner';
    if (agreement.partner_type === 'airline') {
      const p = await db.queryOne('SELECT name FROM airlines WHERE id = ?', [agreement.partner_id]);
      if (p) partnerName = p.name;
    } else if (agreement.partner_type === 'agent') {
      const p = await db.queryOne('SELECT agent_name FROM airport_agents WHERE id = ?', [agreement.partner_id]);
      if (p) partnerName = p.agent_name;
    } else if (agreement.partner_type === 'vendor') {
      const p = await db.queryOne('SELECT company_name FROM transport_partners WHERE id = ?', [agreement.partner_id]);
      if (p) partnerName = p.company_name;
    }

    return res.json({ ...agreement, partner_name: partnerName });
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching agreement details' });
  }
};

export const createAgreement = async (req: AuthRequest, res: Response) => {
  const { agreement_number, partner_id, partner_type, route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status } = req.body;

  if (!agreement_number || !partner_id || !partner_type || !route || !weight_slabs || !base_rate || !effective_date || !expiry_date) {
    return res.status(400).json({ error: 'Missing required rate agreement fields' });
  }

  try {
    const existing = await db.queryOne('SELECT id FROM agreements WHERE agreement_number = ?', [agreement_number]);
    if (existing) {
      return res.status(400).json({ error: 'An agreement with this number already exists' });
    }

    const slabsStr = typeof weight_slabs === 'string' ? weight_slabs : JSON.stringify(weight_slabs);

    const result = await db.query(
      `INSERT INTO agreements (agreement_number, partner_id, partner_type, route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [agreement_number, partner_id, partner_type, route.toUpperCase(), slabsStr, cargo_type || 'General Cargo', base_rate, fuel_surcharge || 0, security_charges || 0, effective_date, expiry_date, status || 'Active']
    );

    const newId = result[0]?.id;

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Created rate agreement ${agreement_number}`, 'Agreement', newId]
    );

    return res.status(201).json({ id: newId, message: 'Rate agreement created successfully' });
  } catch (error) {
    console.error('Error creating agreement:', error);
    return res.status(500).json({ error: 'Database error creating agreement' });
  }
};

export const updateAgreement = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status } = req.body;

  try {
    const existing = await db.queryOne<{ agreement_number: string }>('SELECT agreement_number FROM agreements WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Rate agreement not found' });

    const slabsStr = typeof weight_slabs === 'string' ? weight_slabs : JSON.stringify(weight_slabs);

    await db.query(
      `UPDATE agreements SET route=?, weight_slabs=?, cargo_type=?, base_rate=?, fuel_surcharge=?, security_charges=?, effective_date=?, expiry_date=?, status=? 
       WHERE id=?`,
      [route.toUpperCase(), slabsStr, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status, id]
    );

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Updated rate agreement ${existing.agreement_number}`, 'Agreement', Number(id)]
    );

    return res.json({ message: 'Rate agreement updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating agreement' });
  }
};

export const deleteAgreement = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const existing = await db.queryOne<{ agreement_number: string }>('SELECT agreement_number FROM agreements WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Rate agreement not found' });

    await db.query('DELETE FROM agreements WHERE id = ?', [id]);

    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Deleted rate agreement ${existing.agreement_number}`, 'Agreement', Number(id)]
    );

    return res.json({ message: 'Rate agreement deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting agreement' });
  }
};

// Pricing comparison service for route matching
export const compareRates = async (req: AuthRequest, res: Response) => {
  const { route, cargo_type } = req.query;

  if (!route) {
    return res.status(400).json({ error: 'Route query parameter (e.g. DXB-FRA) is required' });
  }

  let sql = 'SELECT * FROM agreements WHERE route = ? AND status = ?';
  const params = [route.toString().toUpperCase(), 'Active'];

  if (cargo_type) {
    sql += ' AND cargo_type = ?';
    params.push(cargo_type.toString());
  }

  try {
    const agreements = await db.query(sql, params);
    
    // Resolve partner details and format for comparison
    const comparisonResults = await Promise.all(
      agreements.map(async (agr: any) => {
        let partnerName = 'Unknown Partner';
        let rating = 5.0;
        let details = {};

        if (agr.partner_type === 'airline') {
          const airline = await db.queryOne('SELECT name, health_score FROM airlines WHERE id = ?', [agr.partner_id]);
          if (airline) {
            partnerName = airline.name;
            rating = (airline.health_score || 100) / 20; // 0-5 scale
          }
        } else if (agr.partner_type === 'vendor') {
          const vendor = await db.queryOne('SELECT company_name, rating FROM transport_partners WHERE id = ?', [agr.partner_id]);
          if (vendor) {
            partnerName = vendor.company_name;
            rating = Number(vendor.rating) || 5.0;
          }
        }

        let weightSlabsMap = {};
        try {
          weightSlabsMap = JSON.parse(agr.weight_slabs);
        } catch (_) {
          weightSlabsMap = {};
        }

        const base = Number(agr.base_rate);
        const fuel = Number(agr.fuel_surcharge || 0);
        const security = Number(agr.security_charges || 0);
        const totalKgRate = base + fuel + security;

        return {
          id: agr.id,
          agreement_number: agr.agreement_number,
          partner_name: partnerName,
          partner_type: agr.partner_type,
          cargo_type: agr.cargo_type,
          rating,
          base_rate: base,
          fuel_surcharge: fuel,
          security_charges: security,
          total_rate_per_kg: totalKgRate,
          weight_slabs: weightSlabsMap,
          effective_date: agr.effective_date,
          expiry_date: agr.expiry_date
        };
      })
    );

    // Sort by cheapest total rate
    comparisonResults.sort((a, b) => a.total_rate_per_kg - b.total_rate_per_kg);

    return res.json(comparisonResults);
  } catch (error) {
    console.error('Error comparing rates:', error);
    return res.status(500).json({ error: 'Database error comparing rates' });
  }
};
