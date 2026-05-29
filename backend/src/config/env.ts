import dotenv from 'dotenv';
import path from 'path';

// Load .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const env = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'cargolink_super_secret_jwt_access_key_2026',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'cargolink_super_secret_jwt_refresh_key_2026',
  DATABASE_URL: process.env.DATABASE_URL || '', // Empty triggers SQLite fallback
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_KEY: process.env.SUPABASE_KEY || '',
  UPLOAD_DIR: path.join(__dirname, '../../uploads'),
};
