import { Response } from 'express';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    // Counts
    const airlinesCount = await db.queryOne<{ count: number }>('SELECT count(*) as count FROM airlines');
    const agentsCount = await db.queryOne<{ count: number }>('SELECT count(*) as count FROM airport_agents');
    const vendorsCount = await db.queryOne<{ count: number }>('SELECT count(*) as count FROM transport_partners');
    
    // Contracts
    const activeContracts = await db.queryOne<{ count: number }>(
      "SELECT count(*) as count FROM contracts WHERE status = 'Active'"
    );
    
    const today = new Date().toISOString().split('T')[0];
    const warningPeriod = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const expiringContracts = await db.queryOne<{ count: number }>(
      "SELECT count(*) as count FROM contracts WHERE status = 'Active' AND end_date <= ?",
      [warningPeriod]
    );

    // Regions
    const regionsCount = await db.queryOne<{ count: number }>('SELECT count(*) as count FROM service_regions');

    // Health Score
    const avgHealth = await db.queryOne<{ avg: number }>('SELECT avg(health_score) as avg FROM airlines');

    // Activity Log
    const recentActivity = await db.query(
      'SELECT id, user_email, action, target_type, timestamp FROM activity_logs ORDER BY timestamp DESC LIMIT 8'
    );

    // Simulated Monthly Cargo Volume & Revenue Trends (Real logistics companies rely on this data over the past year)
    const monthlyCargoVolume = [
      { month: 'Jun 2025', volume: 112000, revenue: 380800 },
      { month: 'Jul 2025', volume: 118000, revenue: 401200 },
      { month: 'Aug 2025', volume: 125000, revenue: 425000 },
      { month: 'Sep 2025', volume: 138000, revenue: 469200 },
      { month: 'Oct 2025', volume: 142000, revenue: 482800 },
      { month: 'Nov 2025', volume: 159000, revenue: 540600 },
      { month: 'Dec 2025', volume: 172000, revenue: 584800 },
      { month: 'Jan 2026', volume: 128000, revenue: 435200 },
      { month: 'Feb 2026', volume: 134000, revenue: 455600 },
      { month: 'Mar 2026', volume: 145000, revenue: 493000 },
      { month: 'Apr 2026', volume: 152000, revenue: 516800 },
      { month: 'May 2026', volume: 168000, revenue: 571200 }
    ];

    // Carrier Performance Breakdown
    const carrierShare = [
      { name: 'Emirates SkyCargo', value: 35, color: '#0F2C59' },
      { name: 'Lufthansa Cargo', value: 25, color: '#1B6B93' },
      { name: 'Qatar Airways Cargo', value: 20, color: '#4F709C' },
      { name: 'Singapore Airlines', value: 12, color: '#A2C4C9' },
      { name: 'Delta Cargo', value: 8, color: '#D8D9DA' }
    ];

    // Regional Coverage metrics
    const regionMetrics = [
      { name: 'Western Europe', volume: 45000, performance: 94 },
      { name: 'Middle East', volume: 55000, performance: 97 },
      { name: 'Asia Pacific', volume: 38000, performance: 91 },
      { name: 'North America', volume: 30000, performance: 88 }
    ];

    return res.json({
      summary: {
        totalPartners: (Number(airlinesCount?.count) || 0) + (Number(agentsCount?.count) || 0) + (Number(vendorsCount?.count) || 0),
        activeAirlines: Number(airlinesCount?.count) || 0,
        airportAgents: Number(agentsCount?.count) || 0,
        transportVendors: Number(vendorsCount?.count) || 0,
        activeContracts: Number(activeContracts?.count) || 0,
        expiringContracts: Number(expiringContracts?.count) || 0,
        serviceRegions: Number(regionsCount?.count) || 0,
        partnerHealthScore: Math.round(Number(avgHealth?.avg) || 92),
        monthlyCargoVolume: 168000 // May 2026 current
      },
      charts: {
        monthlyCargoVolume,
        carrierShare,
        regionMetrics
      },
      recentActivity
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return res.status(500).json({ error: 'Database error aggregating dashboard stats' });
  }
};

export const getAuditLogs = async (req: AuthRequest, res: Response) => {
  try {
    const logs = await db.query(
      'SELECT id, user_email, action, target_type, target_id, timestamp FROM activity_logs ORDER BY timestamp DESC LIMIT 100'
    );
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching audit activity logs' });
  }
};
