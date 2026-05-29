import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  try {
    // Dynamically run expiration checks first to generate up-to-date alerts
    await runComplianceChecks(userId);

    // Get notifications for this user or global notifications (user_id IS NULL)
    const list = await db.query(
      'SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 50',
      [userId]
    );

    // Format SQLite integer boolean to standard JS boolean
    const formatted = list.map((n: any) => ({
      ...n,
      read: n.read === 1 || n.read === true || n.read === 'true'
    }));

    return res.json(formatted);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ error: 'Database error fetching notifications' });
  }
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE notifications SET read = 1 WHERE id = ?', [id]);
    return res.json({ message: 'Notification marked as read' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating notification status' });
  }
};

export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  try {
    await db.query('UPDATE notifications SET read = 1 WHERE user_id = ? OR user_id IS NULL', [userId]);
    return res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating notifications' });
  }
};

// Internal utility to verify contract/rate expirations and insert alert rows
async function runComplianceChecks(userId: number | undefined) {
  if (!userId) return;

  try {
    // 1. Check contracts expiring in under 90 days
    const todayStr = new Date().toISOString().split('T')[0];
    const warningPeriod = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const expiringContracts = await db.query(
      'SELECT id, contract_number, partner_name, end_date FROM contracts WHERE end_date <= ? AND status = ?',
      [warningPeriod, 'Active']
    );

    for (const contract of expiringContracts) {
      // Check if alert already exists to prevent duplicate entries
      const title = `Contract Expiring Soon: ${contract.contract_number}`;
      const msg = `Contract ${contract.contract_number} with ${contract.partner_name} expires on ${contract.end_date}. Action required: Initiate renewal.`;
      
      const exists = await db.queryOne(
        'SELECT id FROM notifications WHERE user_id = ? AND title = ?',
        [userId, title]
      );

      if (!exists) {
        await db.query(
          'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
          [userId, title, msg, 'warning']
        );
      }
    }

    // 2. Check rate agreements expiring in under 60 days
    const warningRatesPeriod = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const expiringRates = await db.query(
      'SELECT id, agreement_number, route, expiry_date FROM agreements WHERE expiry_date <= ? AND status = ?',
      [warningRatesPeriod, 'Active']
    );

    for (const agreement of expiringRates) {
      const title = `Rate Expiry Warning: ${agreement.agreement_number}`;
      const msg = `Rate agreement ${agreement.agreement_number} covering route ${agreement.route} is expiring on ${agreement.expiry_date}. Verify pricing terms.`;

      const exists = await db.queryOne(
        'SELECT id FROM notifications WHERE user_id = ? AND title = ?',
        [userId, title]
      );

      if (!exists) {
        await db.query(
          'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
          [userId, title, msg, 'warning']
        );
      }
    }
  } catch (err) {
    console.error('Failed to execute notification compliance checks:', err);
  }
}
