import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

// Helper to log activities
async function logActivity(userId: number | undefined, email: string | undefined, action: string, type: string, id: number) {
  try {
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [userId || null, email || null, action, type, id]
    );
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}

// ==========================================
// AIRLINE PARTNER ACTIONS
// ==========================================

export const getAirlines = async (req: AuthRequest, res: Response) => {
  const { search, country, minCapacity } = req.query;
  
  let sql = 'SELECT * FROM airlines WHERE 1=1';
  const params: any[] = [];

  if (search) {
    sql += ' AND (name LIKE ? OR iata_code LIKE ? OR icao_code LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  if (country) {
    sql += ' AND country = ?';
    params.push(country);
  }

  if (minCapacity) {
    sql += ' AND cargo_capacity >= ?';
    params.push(Number(minCapacity));
  }

  sql += ' ORDER BY id DESC';

  try {
    const airlines = await db.query(sql, params);
    return res.json(airlines);
  } catch (error) {
    console.error('Error fetching airlines:', error);
    return res.status(500).json({ error: 'Database error fetching airlines' });
  }
};

export const getAirlineById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const airline = await db.queryOne('SELECT * FROM airlines WHERE id = ?', [id]);
    if (!airline) return res.status(404).json({ error: 'Airline partner not found' });
    
    // Also grab related contracts and agreements
    const agreements = await db.query('SELECT * FROM agreements WHERE partner_id = ? AND partner_type = ?', [id, 'airline']);
    const contracts = await db.query('SELECT * FROM contracts WHERE partner_id = ? AND partner_type = ?', [id, 'airline']);
    const communications = await db.query('SELECT * FROM communications WHERE partner_id = ? AND partner_type = ? ORDER BY date DESC', [id, 'airline']);

    return res.json({ ...airline, agreements, contracts, communications });
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching airline details' });
  }
};

export const createAirline = async (req: AuthRequest, res: Response) => {
  const { name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website } = req.body;

  if (!name || !iata_code || !icao_code || !country) {
    return res.status(400).json({ error: 'Airline name, IATA, ICAO, and country are required' });
  }

  try {
    const existing = await db.queryOne('SELECT id FROM airlines WHERE iata_code = ? OR icao_code = ?', [iata_code, icao_code]);
    if (existing) {
      return res.status(400).json({ error: 'An airline with this IATA or ICAO code already exists' });
    }

    const result = await db.query(
      `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, iata_code.toUpperCase(), icao_code.toUpperCase(), country, headquarters || '', fleet_details || '', cargo_capacity || 0, contact_name || '', email || '', phone || '', website || '']
    );

    const newId = result[0]?.id;
    await logActivity(req.user?.id, req.user?.email, `Created airline partner "${name}"`, 'Airline', newId);

    return res.status(201).json({ id: newId, message: 'Airline partner added successfully' });
  } catch (error) {
    console.error('Error creating airline:', error);
    return res.status(500).json({ error: 'Database error adding airline' });
  }
};

export const updateAirline = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score } = req.body;

  try {
    const existing = await db.queryOne('SELECT id FROM airlines WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Airline partner not found' });

    await db.query(
      `UPDATE airlines SET name=?, iata_code=?, icao_code=?, country=?, headquarters=?, fleet_details=?, cargo_capacity=?, contact_name=?, email=?, phone=?, website=?, health_score=? 
       WHERE id=?`,
      [name, iata_code.toUpperCase(), icao_code.toUpperCase(), country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score || 100, id]
    );

    await logActivity(req.user?.id, req.user?.email, `Updated airline partner details for "${name}"`, 'Airline', Number(id));

    return res.json({ message: 'Airline partner updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating airline' });
  }
};

export const deleteAirline = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const airline = await db.queryOne<{ name: string }>('SELECT name FROM airlines WHERE id = ?', [id]);
    if (!airline) return res.status(404).json({ error: 'Airline partner not found' });

    await db.query('DELETE FROM airlines WHERE id = ?', [id]);
    await logActivity(req.user?.id, req.user?.email, `Deleted airline partner "${airline.name}"`, 'Airline', Number(id));

    return res.json({ message: 'Airline partner deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting airline' });
  }
};

// ==========================================
// AIRPORT AGENTS ACTIONS
// ==========================================

export const getAgents = async (req: AuthRequest, res: Response) => {
  const { search, airportCode } = req.query;
  let sql = 'SELECT * FROM airport_agents WHERE 1=1';
  const params: any[] = [];

  if (search) {
    sql += ' AND (agent_name LIKE ? OR airport_name LIKE ? OR city LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  if (airportCode) {
    sql += ' AND airport_code = ?';
    params.push(airportCode.toString().toUpperCase());
  }

  sql += ' ORDER BY id DESC';

  try {
    const agents = await db.query(sql, params);
    return res.json(agents);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching agents' });
  }
};

export const getAgentById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const agent = await db.queryOne('SELECT * FROM airport_agents WHERE id = ?', [id]);
    if (!agent) return res.status(404).json({ error: 'Airport agent not found' });
    return res.json(agent);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching agent details' });
  }
};

export const createAgent = async (req: AuthRequest, res: Response) => {
  const { agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info } = req.body;

  if (!agent_name || !airport_name || !airport_code || !city || !country) {
    return res.status(400).json({ error: 'Agent name, airport details, city, and country are required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO airport_agents (agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [agent_name, airport_name, airport_code.toUpperCase(), city, country, services_offered || '', operating_hours || '24/7', contact_info || '']
    );

    const newId = result[0]?.id;
    await logActivity(req.user?.id, req.user?.email, `Created airport agent "${agent_name}" at ${airport_code}`, 'Agent', newId);

    return res.status(201).json({ id: newId, message: 'Airport agent added successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error adding agent' });
  }
};

export const updateAgent = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info } = req.body;

  try {
    const existing = await db.queryOne('SELECT id FROM airport_agents WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Agent not found' });

    await db.query(
      `UPDATE airport_agents SET agent_name=?, airport_name=?, airport_code=?, city=?, country=?, services_offered=?, operating_hours=?, contact_info=? 
       WHERE id=?`,
      [agent_name, airport_name, airport_code.toUpperCase(), city, country, services_offered, operating_hours, contact_info, id]
    );

    await logActivity(req.user?.id, req.user?.email, `Updated agent "${agent_name}"`, 'Agent', Number(id));

    return res.json({ message: 'Airport agent updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating agent' });
  }
};

export const deleteAgent = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const agent = await db.queryOne<{ agent_name: string }>('SELECT agent_name FROM airport_agents WHERE id = ?', [id]);
    if (!agent) return res.status(404).json({ error: 'Agent not found' });

    await db.query('DELETE FROM airport_agents WHERE id = ?', [id]);
    await logActivity(req.user?.id, req.user?.email, `Deleted agent "${agent.agent_name}"`, 'Agent', Number(id));

    return res.json({ message: 'Airport agent deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting agent' });
  }
};

// ==========================================
// TRANSPORT PARTNERS (VENDORS) ACTIONS
// ==========================================

export const getTransportPartners = async (req: AuthRequest, res: Response) => {
  const { search } = req.query;
  let sql = 'SELECT * FROM transport_partners WHERE 1=1';
  const params: any[] = [];

  if (search) {
    sql += ' AND (company_name LIKE ? OR vehicle_types LIKE ? OR regions_covered LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  sql += ' ORDER BY id DESC';

  try {
    const vendors = await db.query(sql, params);
    return res.json(vendors);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching transport partners' });
  }
};

export const getTransportPartnerById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const vendor = await db.queryOne('SELECT * FROM transport_partners WHERE id = ?', [id]);
    if (!vendor) return res.status(404).json({ error: 'Transport partner not found' });
    return res.json(vendor);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching transport partner details' });
  }
};

export const createTransportPartner = async (req: AuthRequest, res: Response) => {
  const { company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details } = req.body;

  if (!company_name) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO transport_partners (company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [company_name, fleet_size || 0, vehicle_types || '', regions_covered || '', certifications || '', insurance_details || '', rating || 5.0, contact_details || '']
    );

    const newId = result[0]?.id;
    await logActivity(req.user?.id, req.user?.email, `Created transport partner "${company_name}"`, 'TransportPartner', newId);

    return res.status(201).json({ id: newId, message: 'Transport partner added successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error adding transport partner' });
  }
};

export const updateTransportPartner = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details } = req.body;

  try {
    const existing = await db.queryOne('SELECT id FROM transport_partners WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Transport partner not found' });

    await db.query(
      `UPDATE transport_partners SET company_name=?, fleet_size=?, vehicle_types=?, regions_covered=?, certifications=?, insurance_details=?, rating=?, contact_details=? 
       WHERE id=?`,
      [company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details, id]
    );

    await logActivity(req.user?.id, req.user?.email, `Updated transport partner "${company_name}"`, 'TransportPartner', Number(id));

    return res.json({ message: 'Transport partner updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating transport partner' });
  }
};

export const deleteTransportPartner = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const vendor = await db.queryOne<{ company_name: string }>('SELECT company_name FROM transport_partners WHERE id = ?', [id]);
    if (!vendor) return res.status(404).json({ error: 'Transport partner not found' });

    await db.query('DELETE FROM transport_partners WHERE id = ?', [id]);
    await logActivity(req.user?.id, req.user?.email, `Deleted transport partner "${vendor.company_name}"`, 'TransportPartner', Number(id));

    return res.json({ message: 'Transport partner deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting transport partner' });
  }
};
