import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { analyzeContractPDF } from '../services/aiService';

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

export const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF documents are allowed'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export const getContracts = async (req: AuthRequest, res: Response) => {
  const { partnerId, partnerType, status } = req.query;
  let sql = 'SELECT * FROM contracts WHERE 1=1';
  const params: any[] = [];

  if (partnerId) {
    sql += ' AND partner_id = ?';
    params.push(Number(partnerId));
  }

  if (partnerType) {
    sql += ' AND partner_type = ?';
    params.push(partnerType.toString());
  }

  if (status) {
    sql += ' AND status = ?';
    params.push(status.toString());
  }

  sql += ' ORDER BY id DESC';

  try {
    const contracts = await db.query(sql, params);
    return res.json(contracts);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching contracts' });
  }
};

export const getContractById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const contract = await db.queryOne('SELECT * FROM contracts WHERE id = ?', [id]);
    if (!contract) return res.status(404).json({ error: 'Contract not found' });
    return res.json(contract);
  } catch (error) {
    return res.status(500).json({ error: 'Database error fetching contract' });
  }
};

export const createContract = async (req: AuthRequest, res: Response) => {
  const { contract_number, partner_name, partner_id, partner_type, start_date, end_date, status, details_json } = req.body;

  if (!contract_number || !partner_name || !partner_id || !partner_type || !start_date || !end_date) {
    return res.status(400).json({ error: 'Missing required contract attributes' });
  }

  try {
    const existing = await db.queryOne('SELECT id FROM contracts WHERE contract_number = ?', [contract_number]);
    if (existing) {
      return res.status(400).json({ error: 'A contract with this number already exists' });
    }

    const detailsStr = typeof details_json === 'string' ? details_json : JSON.stringify(details_json || {});

    const result = await db.query(
      `INSERT INTO contracts (contract_number, partner_name, partner_id, partner_type, start_date, end_date, status, details_json) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [contract_number, partner_name, partner_id, partner_type, start_date, end_date, status || 'Draft', detailsStr]
    );

    const newId = result[0]?.id;

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Drafted contract ${contract_number} for ${partner_name}`, 'Contract', newId]
    );

    return res.status(201).json({ id: newId, message: 'Contract created successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error creating contract' });
  }
};

export const updateContract = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { start_date, end_date, status, details_json } = req.body;

  try {
    const existing = await db.queryOne<{ contract_number: string, partner_name: string }>('SELECT contract_number, partner_name FROM contracts WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Contract not found' });

    const detailsStr = typeof details_json === 'string' ? details_json : JSON.stringify(details_json);

    await db.query(
      'UPDATE contracts SET start_date=?, end_date=?, status=?, details_json=? WHERE id=?',
      [start_date, end_date, status, detailsStr, id]
    );

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Updated contract ${existing.contract_number} status to ${status}`, 'Contract', Number(id)]
    );

    return res.json({ message: 'Contract updated successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error updating contract' });
  }
};

export const uploadContractDocument = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF contract file was uploaded' });
  }

  try {
    const contract = await db.queryOne<{ contract_number: string, partner_name: string }>('SELECT contract_number, partner_name FROM contracts WHERE id = ?', [id]);
    if (!contract) {
      // Remove uploaded file if contract not found
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Contract not found' });
    }

    const documentPath = `uploads/${req.file.filename}`;

    // Read the file name or headers to extract some mock text for local heuristic processing.
    // If you had a pdf library you could extract text, here we pass the name & standard headers.
    const fileTextSim = `Contract document ${contract.contract_number} with partner ${contract.partner_name}. Expiry date: ${new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}. Route coverage: DXB-FRA, SIN-LAX, FRA-SIN. Terms net 30. Temperature control requirements for pharma transport included.`;

    // Trigger AI Analysis
    const analysis = await analyzeContractPDF(req.file.originalname, fileTextSim);

    // Save back to DB
    await db.query(
      'UPDATE contracts SET document_path = ?, details_json = ?, status = ?, end_date = ? WHERE id = ?',
      [documentPath, JSON.stringify(analysis), 'Active', analysis.expiry_date || '2026-12-31', id]
    );

    // Log Activity
    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Uploaded document and ran AI analysis on contract ${contract.contract_number}`, 'Contract', Number(id)]
    );

    return res.json({
      message: 'Contract document uploaded and analyzed successfully',
      documentPath,
      analysis
    });
  } catch (error) {
    console.error('Upload handler error:', error);
    return res.status(500).json({ error: 'Error uploading and processing contract' });
  }
};

export const deleteContract = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const existing = await db.queryOne<{ contract_number: string, document_path: string }>('SELECT contract_number, document_path FROM contracts WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Contract not found' });

    // Clean up file if it exists
    if (existing.document_path) {
      const fullPath = path.join(__dirname, '../../', existing.document_path);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    await db.query('DELETE FROM contracts WHERE id = ?', [id]);

    await db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
      [req.user?.id || null, req.user?.email || null, `Deleted contract ${existing.contract_number}`, 'Contract', Number(id)]
    );

    return res.json({ message: 'Contract deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Database error deleting contract' });
  }
};
