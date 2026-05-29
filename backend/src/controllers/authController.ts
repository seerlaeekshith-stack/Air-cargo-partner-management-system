import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';
import { env } from '../config/env';
import { AuthRequest } from '../middleware/auth';

export const login = async (req: AuthRequest, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await db.queryOne(
      'SELECT id, name, email, password_hash, role, assigned_region FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, assigned_region: user.assigned_region },
      env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      env.JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    // Save login log in background
    db.query(
      'INSERT INTO activity_logs (user_id, user_email, action, target_type) VALUES (?, ?, ?, ?)',
      [user.id, user.email, 'Logged in to CargoLink Pro', 'Auth']
    ).catch(e => console.error('Error logging activity:', e));

    return res.json({
      token,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        assigned_region: user.assigned_region
      }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Server error during login' });
  }
};

export const register = async (req: AuthRequest, res: Response) => {
  const { name, email, password, role, assigned_region } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Missing required registration details' });
  }

  const validRoles = ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid user role selected' });
  }

  try {
    const existingUser = await db.queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const region = assigned_region || 'Global';

    const insertRes = await db.query(
      'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
      [name, email.toLowerCase().trim(), hashedPassword, role, region]
    );

    // Fetch the new user
    const newUser = await db.queryOne(
      'SELECT id, name, email, role, assigned_region FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (newUser) {
      // Activity log
      db.query(
        'INSERT INTO activity_logs (user_id, user_email, action, target_type, target_id) VALUES (?, ?, ?, ?, ?)',
        [newUser.id, newUser.email, `Created user account with role '${role}'`, 'User', newUser.id]
      ).catch(e => console.error('Error logging activity:', e));
    }

    return res.status(201).json({
      message: 'Registration successful',
      user: newUser
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Server error during registration' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const user = await db.queryOne(
      'SELECT id, name, email, role, assigned_region, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ user });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return res.status(500).json({ error: 'Server error fetching profile' });
  }
};

export const forgotPassword = async (req: AuthRequest, res: Response) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const user = await db.queryOne('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user) {
      // Don't leak user existence in database, pretend email is sent
      return res.json({ message: 'If that email exists, reset instructions have been sent.' });
    }
    
    // In production we would email a token. Here, we return a success mock message.
    return res.json({ 
      message: 'Reset instructions have been sent to your email.',
      resetToken: 'mock_reset_token_2026' // For demonstration purposes
    });
  } catch (error) {
    return res.status(500).json({ error: 'Server error processing forgot password request' });
  }
};

export const resetPassword = async (req: AuthRequest, res: Response) => {
  const { token, newPassword, email } = req.body;
  if (!token || !newPassword || !email) {
    return res.status(400).json({ error: 'Missing token, email, or new password' });
  }

  try {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [hashedPassword, email.toLowerCase().trim()]
    );

    return res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Server error resetting password' });
  }
};
