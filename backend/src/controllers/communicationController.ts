import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getCommunications = async (req: AuthRequest, res: Response) => {
  const { partnerId, partnerType } = req.query;
  let sql = 'SELECT * FROM communications WHERE 1=1';
  const params: any[] = [];

  if (partnerId) {
    sql += ' AND partner_id = ?';
    params.push(Number(partnerId));
  }

  if (partnerType) {
    sql += ' AND partner_type = ?';
    params.push(partnerType.toString().toLowerCase());
  }

  sql += ' ORDER BY date DESC';

  try {
    const logs = await db.query(sql, params);
    
    // Enrich with partner details
    const enrichedLogs = await Promise.all(
      logs.map(async (log: any) => {
        let partnerName = 'Unknown Partner';
        if (log.partner_type === 'airline') {
          const airline = await db.queryOne('SELECT name FROM airlines WHERE id = ?', [log.partner_id]);
          if (airline) partnerName = airline.name;
        } else if (log.partner_type === 'agent') {
          const agent = await db.queryOne('SELECT agent_name FROM airport_agents WHERE id = ?', [log.partner_id]);
          if (agent) partnerName = agent.agent_name;
        } else if (log.partner_type === 'vendor') {
          const vendor = await db.queryOne('SELECT company_name FROM transport_partners WHERE id = ?', [log.partner_id]);
          if (vendor) partnerName = vendor.company_name;
        }
        return { ...log, partner_name: partnerName };
      })
    );

    return res.json(enrichedLogs);
  } catch (error) {
    console.error('Error fetching communications:', error);
    return res.status(500).json({ error: 'Database error fetching communication logs' });
  }
};

export const createCommunication = async (req: AuthRequest, res: Response) => {
  const { partner_id, partner_type, type, summary, contact_person, follow_up_date } = req.body;

  if (!partner_id || !partner_type || !type || !summary) {
    return res.status(400).json({ error: 'Partner ID, Partner Type, Communication Type, and Summary are required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO communications (partner_id, partner_type, type, summary, contact_person, follow_up_date) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [partner_id, partner_type.toLowerCase(), type, summary, contact_person || '', follow_up_date || null]
    );

    const newId = result[0]?.id;

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Logged a ${type} communication entry`, 'Communication', newId]
    );

    // If there is a follow-up date, automatically generate an in-app notification reminder for the user
    if (follow_up_date) {
      await db.query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [
          req.user?.id || null, 
          'Follow-up Reminder', 
          `Reminder to follow up on ${type} with partner (ID: ${partner_id}) by ${follow_up_date}.`, 
          'info'
        ]
      );
    }

    return res.status(201).json({ id: newId, message: 'Communication logged successfully' });
  } catch (error) {
    console.error('Error logging communication:', error);
    return res.status(500).json({ error: 'Database error logging communication' });
  }
};

export const deleteCommunication = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM communications WHERE id = ?', [id]);
    return res.json({ message: 'Communication log deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting communication log' });
  }
};
