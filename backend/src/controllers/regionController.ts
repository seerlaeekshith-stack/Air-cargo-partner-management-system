import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getRegions = async (req: AuthRequest, res: Response) => {
  try {
    const regions = await db.query('SELECT * FROM service_regions ORDER BY id DESC');
    return res.json(regions);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching service regions' });
  }
};

export const getRegionById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const region = await db.queryOne('SELECT * FROM service_regions WHERE id = ?', [id]);
    if (!region) return res.status(404).json({ error: 'Service region not found' });
    return res.json(region);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching region details' });
  }
};

export const createRegion = async (req: AuthRequest, res: Response) => {
  const { region_name, country, state, city, airport_codes, coverage_zones } = req.body;

  if (!region_name || !country) {
    return res.status(400).json({ error: 'Region name and country are required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO service_regions (region_name, country, state, city, airport_codes, coverage_zones) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [region_name, country, state || '', city || '', airport_codes || '', coverage_zones || '']
    );

    const newId = result[0]?.id;

    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Created service region "${region_name}"`, 'Region', newId]
    );

    return res.status(201).json({ id: newId, message: 'Service region added successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error adding region' });
  }
};

export const updateRegion = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { region_name, country, state, city, airport_codes, coverage_zones } = req.body;

  try {
    const existing = await db.queryOne('SELECT id FROM service_regions WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Service region not found' });

    await db.query(
      `UPDATE service_regions SET region_name=?, country=?, state=?, city=?, airport_codes=?, coverage_zones=? 
       WHERE id=?`,
      [region_name, country, state, city, airport_codes, coverage_zones, id]
    );

    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Updated service region "${region_name}"`, 'Region', Number(id)]
    );

    return res.json({ message: 'Service region updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating region' });
  }
};

export const deleteRegion = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const region = await db.queryOne<{ region_name: string }>('SELECT region_name FROM service_regions WHERE id = ?', [id]);
    if (!region) return res.status(404).json({ error: 'Service region not found' });

    await db.query('DELETE FROM service_regions WHERE id = ?', [id]);

    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Deleted service region "${region.region_name}"`, 'Region', Number(id)]
    );

    return res.json({ message: 'Service region deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting region' });
  }
};
