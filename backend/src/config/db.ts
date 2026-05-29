import { Pool } from 'pg';
import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';
import { env } from './env';

const isPostgres = !!env.DATABASE_URL;

let pgPool: Pool | null = null;
let sqliteDb: sqlite3.Database | null = null;

// Initialize Database connection
if (isPostgres) {
  pgPool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });
  console.log('Database: PostgreSQL connected');
} else {
  const dbPath = 'cargolink.db';
  sqliteDb = new sqlite3.Database(dbPath);
  console.log(`Database: SQLite connected (file: ${dbPath})`);
}

// Convert "?" placeholder queries to "$1", "$2" for Postgres compatibility
function formatQuery(sql: string): string {
  if (!isPostgres) return sql;
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

export const db = {
  isPostgres,
  
  query: <T = any>(sql: string, params: any[] = []): Promise<T[]> => {
    const formattedSql = formatQuery(sql);
    
    if (isPostgres && pgPool) {
      return pgPool.query(formattedSql, params).then((res) => res.rows);
    } else if (sqliteDb) {
      return new Promise((resolve, reject) => {
        // Run SELECT or write queries
        const cleanSql = formattedSql.trim();
        if (cleanSql.toUpperCase().startsWith('SELECT') || cleanSql.toUpperCase().startsWith('WITH')) {
          sqliteDb!.all(cleanSql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows as T[]);
          });
        } else {
          sqliteDb!.run(cleanSql, params, function (err) {
            if (err) reject(err);
            else {
              // Return insertId or changes if needed (cast to T[])
              resolve([{ id: this.lastID, changes: this.changes } as unknown as T]);
            }
          });
        }
      });
    } else {
      return Promise.reject(new Error('No database connection available'));
    }
  },

  // Single record convenience function
  queryOne: async <T = any>(sql: string, params: any[] = []): Promise<T | null> => {
    const rows = await db.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }
};

// PostgreSQL Schema Initialization Script
const postgresSchema = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    assigned_region VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS airlines (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    iata_code VARCHAR(3) UNIQUE NOT NULL,
    icao_code VARCHAR(4) UNIQUE NOT NULL,
    country VARCHAR(100) NOT NULL,
    headquarters VARCHAR(255),
    fleet_details TEXT,
    cargo_capacity NUMERIC,
    contact_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    website VARCHAR(255),
    health_score INT DEFAULT 100,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS airport_agents (
    id SERIAL PRIMARY KEY,
    agent_name VARCHAR(255) NOT NULL,
    airport_name VARCHAR(255) NOT NULL,
    airport_code VARCHAR(3) NOT NULL,
    city VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    services_offered TEXT,
    operating_hours VARCHAR(100),
    contact_info TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transport_partners (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(255) NOT NULL,
    fleet_size INT DEFAULT 0,
    vehicle_types VARCHAR(255),
    regions_covered TEXT,
    certifications TEXT,
    insurance_details TEXT,
    rating NUMERIC(3,2) DEFAULT 5.0,
    contact_details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS agreements (
    id SERIAL PRIMARY KEY,
    agreement_number VARCHAR(100) UNIQUE NOT NULL,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL,
    route VARCHAR(100) NOT NULL,
    weight_slabs TEXT NOT NULL,
    cargo_type VARCHAR(100) NOT NULL,
    base_rate NUMERIC(10,2) NOT NULL,
    fuel_surcharge NUMERIC(10,2) DEFAULT 0.0,
    security_charges NUMERIC(10,2) DEFAULT 0.0,
    effective_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contracts (
    id SERIAL PRIMARY KEY,
    contract_number VARCHAR(100) UNIQUE NOT NULL,
    partner_name VARCHAR(255) NOT NULL,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Draft',
    document_path VARCHAR(255),
    details_json TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS service_regions (
    id SERIAL PRIMARY KEY,
    region_name VARCHAR(255) NOT NULL,
    country VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    city VARCHAR(100),
    airport_codes TEXT,
    coverage_zones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS communications (
    id SERIAL PRIMARY KEY,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL,
    type VARCHAR(50) NOT NULL,
    summary TEXT NOT NULL,
    contact_person VARCHAR(255),
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    follow_up_date DATE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INT,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info',
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INT,
    user_email VARCHAR(255),
    action VARCHAR(255) NOT NULL,
    target_type VARCHAR(50),
    target_id INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

// SQLite Schema Initialization Script (has slight dialect variations like AUTOINCREMENT and no native decimal precision)
const sqliteSchema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL,
    assigned_region TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS airlines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    iata_code TEXT UNIQUE NOT NULL,
    icao_code TEXT UNIQUE NOT NULL,
    country TEXT NOT NULL,
    headquarters TEXT,
    fleet_details TEXT,
    cargo_capacity REAL,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    website TEXT,
    health_score INTEGER DEFAULT 100,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS airport_agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_name TEXT NOT NULL,
    airport_name TEXT NOT NULL,
    airport_code TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    services_offered TEXT,
    operating_hours TEXT,
    contact_info TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transport_partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    fleet_size INTEGER DEFAULT 0,
    vehicle_types TEXT,
    regions_covered TEXT,
    certifications TEXT,
    insurance_details TEXT,
    rating REAL DEFAULT 5.0,
    contact_details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS agreements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agreement_number TEXT UNIQUE NOT NULL,
    partner_id INTEGER NOT NULL,
    partner_type TEXT NOT NULL,
    route TEXT NOT NULL,
    weight_slabs TEXT NOT NULL,
    cargo_type TEXT NOT NULL,
    base_rate REAL NOT NULL,
    fuel_surcharge REAL DEFAULT 0.0,
    security_charges REAL DEFAULT 0.0,
    effective_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    status TEXT DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contracts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contract_number TEXT UNIQUE NOT NULL,
    partner_name TEXT NOT NULL,
    partner_id INTEGER NOT NULL,
    partner_type TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT DEFAULT 'Draft',
    document_path TEXT,
    details_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS service_regions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    region_name TEXT NOT NULL,
    country TEXT NOT NULL,
    state TEXT,
    city TEXT,
    airport_codes TEXT,
    coverage_zones TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS communications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    partner_type TEXT NOT NULL,
    type TEXT NOT NULL,
    summary TEXT NOT NULL,
    contact_person TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    follow_up_date TEXT
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    user_email TEXT,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

// Helper to seed tables
export async function initDb() {
  try {
    const schema = isPostgres ? postgresSchema : sqliteSchema;
    
    // Split on semicolon, run statements sequentially
    const statements = schema
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await db.query(stmt);
    }
    
    console.log('Database: Schema tables created successfully');

    // Check if seeding is required
    const userCount = await db.queryOne<{ count: number }>('SELECT count(*) as count FROM users');
    if (userCount && Number(userCount.count) === 0) {
      console.log('Database: Starting DB seeding...');
      await seedDatabase();
    } else {
      console.log('Database: Users already exist, skipping seeding');
    }
  } catch (error) {
    console.error('Database: Schema initialization failed:', error);
  }
}

async function seedDatabase() {
  // Hash Passwords
  const p1 = await bcrypt.hash('admin123', 10);
  const p2 = await bcrypt.hash('ops123', 10);
  const p3 = await bcrypt.hash('regional123', 10);
  const p4 = await bcrypt.hash('partner123', 10);
  const p5 = await bcrypt.hash('viewer123', 10);

  // Seed Users
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
    ['System Administrator', 'admin@cargolink.com', p1, 'Super Admin', 'Global']
  );
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
    ['Jane Doe', 'ops@cargolink.com', p2, 'Operations Manager', 'Global']
  );
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
    ['Cheng Wei', 'regional@cargolink.com', p3, 'Regional Manager', 'APAC']
  );
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
    ['Partner Manager', 'partner@cargolink.com', p4, 'Partner User', 'Europe']
  );
  await db.query(
    'INSERT INTO users (name, email, password_hash, role, assigned_region) VALUES (?, ?, ?, ?, ?)',
    ['Executive Viewer', 'viewer@cargolink.com', p5, 'Viewer', 'Global']
  );

  console.log('Database: Users seeded.');

  // Seed Airlines
  await db.query(
    `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Emirates SkyCargo', 'EK', 'UAE', 'United Arab Emirates', 'Dubai', 
      '11 Boeing 777Fs, cargo belly hold on 250+ passenger widebodies', 
      140000, 'Tariq Al-Mansoori', 'ekskycargo@emirates.com', '+971-4-7081111', 'https://www.skycargo.com', 98
    ]
  );
  await db.query(
    `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Lufthansa Cargo', 'LH', 'GEC', 'Germany', 'Frankfurt', 
      '16 Boeing 777Fs, 2 Airbus A321Fs', 
      110000, 'Dieter Schmidt', 'cargo.partners@lufthansa.com', '+49-69-6960', 'https://lufthansa-cargo.com', 95
    ]
  );
  await db.query(
    `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Singapore Airlines Cargo', 'SQ', 'SIA', 'Singapore', 'Singapore Changi', 
      '7 Boeing 747-400Fs, 5 Boeing 777Fs', 
      95000, 'Sarah Lim', 'cargo_sales@singaporeair.com.sg', '+65-65425555', 'https://www.siacargo.com', 92
    ]
  );
  await db.query(
    `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Qatar Airways Cargo', 'QR', 'QTR', 'Qatar', 'Doha', 
      '28 Boeing 777Fs', 
      160000, 'Hassan Al-Jaber', 'qrcargo@qatarairways.com.qa', '+974-4010-0000', 'https://www.qrcargo.com', 89
    ]
  );
  await db.query(
    `INSERT INTO airlines (name, iata_code, icao_code, country, headquarters, fleet_details, cargo_capacity, contact_name, email, phone, website, health_score) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Delta Cargo', 'DL', 'DAL', 'United States', 'Atlanta', 
      'Belly hold capacity across 900+ passenger aircraft', 
      80000, 'Robert Miller', 'deltacargo@delta.com', '+1-800-352-2746', 'https://www.deltacargo.com', 85
    ]
  );

  console.log('Database: Airlines seeded.');

  // Seed Airport Agents
  await db.query(
    `INSERT INTO airport_agents (agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Frankfurt Cargo Services (FCS)', 'Frankfurt Airport', 'FRA', 'Frankfurt', 'Germany', 
      'Ground handling, cold chain storage, dangerous goods, customs clearance', '24/7', 'info@fcs-handling.de | +49 69 690 29500'
    ]
  );
  await db.query(
    `INSERT INTO airport_agents (agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'dnata Cargo Dubai', 'Dubai International Airport', 'DXB', 'Dubai', 'UAE', 
      'Warehousing, mail handling, ramp transfer, express logistics, pharma hub', '24/7', 'cargo@dnata.com | +971 4 211 1111'
    ]
  );
  await db.query(
    `INSERT INTO airport_agents (agent_name, airport_name, airport_code, city, country, services_offered, operating_hours, contact_info) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'SATS Cargo Singapore', 'Singapore Changi Airport', 'SIN', 'Singapore', 'Singapore', 
      'Automated cargo handling, perishable storage center, security auditing', '24/7', 'cargo_ops@sats.com.sg | +65 6541 1800'
    ]
  );

  console.log('Database: Airport Agents seeded.');

  // Seed Transport Partners
  await db.query(
    `INSERT INTO transport_partners (company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'RoadFeeder Logistics Europe', 120, '40t Semi-Trailers, Reefer Trucks, Sprinter Vans', 
      'Western Europe, Central Europe', 'TAPA TSR 1, GDP (Good Distribution Practice)', 
      'Carrier Liability EUR 10M, Cargo Liability EUR 5M', 4.8, 'dispatch@roadfeeder.eu | +49 89 123456'
    ]
  );
  await db.query(
    `INSERT INTO transport_partners (company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Trans-USA Freight Services', 250, 'Dry Vans, Flatbeds, Thermo-controlled trailers', 
      'United States, Canada', 'C-TPAT Certified, DOT Compliant', 
      'Commercial Auto $15M, Cargo Liability $8M', 4.5, 'logistics@transusa.com | +1-800-555-0199'
    ]
  );
  await db.query(
    `INSERT INTO transport_partners (company_name, fleet_size, vehicle_types, regions_covered, certifications, insurance_details, rating, contact_details) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'Asia Overland Connect', 85, 'Container trucks, Box trucks, Custom customs trailers', 
      'Southeast Asia (Singapore, Malaysia, Thailand)', 'ISO 9001, Secure Trade Partnership', 
      'Regional Liability SGD 5M', 4.2, 'ops@asiaoverland.com | +65 6789 0123'
    ]
  );

  console.log('Database: Transport Partners seeded.');

  // Seed Rate Agreements
  await db.query(
    `INSERT INTO agreements (agreement_number, partner_id, partner_type, route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'AGR-2026-EK-001', 1, 'airline', 'DXB-FRA', 
      JSON.stringify({ 'min': 4.50, '100kg': 4.20, '300kg': 3.90, '500kg': 3.60, '1000kg': 3.30 }),
      'General Cargo', 3.30, 0.45, 0.15, '2026-01-01', '2026-12-31', 'Active'
    ]
  );
  await db.query(
    `INSERT INTO agreements (agreement_number, partner_id, partner_type, route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'AGR-2026-LH-042', 2, 'airline', 'FRA-SIN', 
      JSON.stringify({ 'min': 6.20, '100kg': 5.80, '300kg': 5.50, '500kg': 5.10, '1000kg': 4.70 }),
      'Pharma / Temperature Controlled', 4.70, 0.60, 0.20, '2026-03-01', '2027-02-28', 'Active'
    ]
  );
  await db.query(
    `INSERT INTO agreements (agreement_number, partner_id, partner_type, route, weight_slabs, cargo_type, base_rate, fuel_surcharge, security_charges, effective_date, expiry_date, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'AGR-2026-SQ-089', 3, 'airline', 'SIN-LAX', 
      JSON.stringify({ 'min': 8.50, '100kg': 8.00, '300kg': 7.60, '500kg': 7.10, '1000kg': 6.50 }),
      'General Cargo', 6.50, 0.85, 0.25, '2026-02-15', '2026-08-15', 'Active' // Near expiry!
    ]
  );

  console.log('Database: Rate Agreements seeded.');

  // Seed Service Regions
  await db.query(
    `INSERT INTO service_regions (region_name, country, state, city, airport_codes, coverage_zones) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'Western Europe Hub', 'Germany', 'Hesse', 'Frankfurt', 'FRA, MUC, DUS', 'Frankfurt Rhine-Main Metropoli, Munich, Düsseldorf logistics zone'
    ]
  );
  await db.query(
    `INSERT INTO service_regions (region_name, country, state, city, airport_codes, coverage_zones) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'Middle East Gateway', 'United Arab Emirates', 'Dubai', 'Dubai', 'DXB, DWC', 'Dubai Maritime City, Jebel Ali Free Zone, Dubai World Central'
    ]
  );
  await db.query(
    `INSERT INTO service_regions (region_name, country, state, city, airport_codes, coverage_zones) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'US West Coast', 'United States', 'California', 'Los Angeles', 'LAX, SFO, SEA', 'Southern California commercial belt, Bay Area technology distribution'
    ]
  );

  console.log('Database: Service Regions seeded.');

  // Seed Contracts
  const details1 = JSON.stringify({
    clauses: [
      'Carrier guarantees a minimum allocated weekly capacity of 25 metric tons on route DXB-FRA.',
      'Slab rate holds constant for fuel price fluctuation index boundaries +/- 5%.',
      'Liabilities capped at 22 SDR per kilogram for lost or damaged general cargo.'
    ],
    risks: [
      'Clause 8.4 outlines unilateral suspension of route capacity in case of fuel spikes exceeding 15%.',
      'No explicit indemnification for delay losses caused by partner agent handling errors.'
    ],
    obligations: [
      'Shipper must notify carrier 48 hours in advance for cancellations.',
      'Payment terms structured net 30 days upon master air waybill issuance.'
    ],
    summary: 'Master capacity allocation contract between Emirates SkyCargo and CargoLink Pro, reserving 25T weekly space on key Europe-Middle East trade lanes.'
  });
  await db.query(
    `INSERT INTO contracts (contract_number, partner_name, partner_id, partner_type, start_date, end_date, status, document_path, details_json) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'CON-EK-2026-90', 'Emirates SkyCargo', 1, 'airline', '2026-01-01', '2026-12-31', 'Active', 'uploads/contract_emirates_2026.pdf', details1
    ]
  );

  const details2 = JSON.stringify({
    clauses: [
      'Lufthansa Cargo guarantees temperature accuracy within range 2°C to 8°C for pharma shipments.',
      'CargoLink commits to utilizing at least 80% of reserved monthly allotments on FRA-SIN.'
    ],
    risks: [
      'High penalty fee of $1.50 per kg for unutilized blocked space allotments.'
    ],
    obligations: [
      'Temperature monitoring log sheets must be attached to shipping dossiers.',
      'Payment terms structured net 15 days upon invoice submission.'
    ],
    summary: 'Cool Chain active pharma agreement with Lufthansa Cargo supporting temperature-controlled vaccines and biomedical shipments between Europe and APAC.'
  });
  await db.query(
    `INSERT INTO contracts (contract_number, partner_name, partner_id, partner_type, start_date, end_date, status, document_path, details_json) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'CON-LH-2026-11', 'Lufthansa Cargo', 2, 'airline', '2026-03-01', '2027-02-28', 'Active', 'uploads/contract_lufthansa_pharma.pdf', details2
    ]
  );

  const details3 = JSON.stringify({
    clauses: [
      'Singapore Airlines provides belly and freighter space on SIN-LAX corridor.',
      'Rate revisions scheduled bi-annually based on regional jet fuel index averages.'
    ],
    risks: [
      'Contract expires on 2026-08-15. Rate adjustments for post-August are subject to market spot increases.'
    ],
    obligations: [
      'Cargo must be delivered to warehouse 6 hours prior to scheduled departure.',
      'Immediate report of discrepancy within 2 hours of cargo discharge.'
    ],
    summary: 'Transpacific master cargo logistics agreement with Singapore Airlines. Capacity allocated on a first-to-claim booking arrangement.'
  });
  await db.query(
    `INSERT INTO contracts (contract_number, partner_name, partner_id, partner_type, start_date, end_date, status, document_path, details_json) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'CON-SQ-2026-44', 'Singapore Airlines Cargo', 3, 'airline', '2026-02-15', '2026-08-15', 'Active', 'uploads/contract_sia_transpacific.pdf', details3
    ]
  );

  console.log('Database: Contracts seeded.');

  // Seed Communications
  await db.query(
    `INSERT INTO communications (partner_id, partner_type, type, summary, contact_person, follow_up_date) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [1, 'airline', 'Meeting', 'Reviewed Q1 service SLA compliance and capacity blocks. Average load factor was 92%.', 'Tariq Al-Mansoori', '2026-06-15']
  );
  await db.query(
    `INSERT INTO communications (partner_id, partner_type, type, summary, contact_person, follow_up_date) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [2, 'airline', 'Email', 'Discussed new pharma flight schedules from Munich. Agreed to update base rates for winter schedule.', 'Dieter Schmidt', '2026-06-02']
  );
  await db.query(
    `INSERT INTO communications (partner_id, partner_type, type, summary, contact_person, follow_up_date) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [1, 'agent', 'Call', 'Inquired about customs hold backlog at Frankfurt Airport Cargo Terminal. Clearance delays sitting around 4 hours.', 'FCS Dispatcher', '2026-05-30']
  );

  console.log('Database: Communications seeded.');

  // Seed Notifications
  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, read) 
     VALUES (?, ?, ?, ?, ?)`,
    [2, 'Rate Expiration Warning', 'The Transpacific agreement AGR-2026-SQ-089 with Singapore Airlines Cargo is set to expire on August 15, 2026.', 'warning', 0]
  );
  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, read) 
     VALUES (?, ?, ?, ?, ?)`,
    [2, 'Missing Document Alert', 'The airport agent "dnata Cargo Dubai" is missing their updated TSA Compliance audit certification.', 'warning', 0]
  );
  await db.query(
    `INSERT INTO notifications (user_id, title, message, type, read) 
     VALUES (?, ?, ?, ?, ?)`,
    [2, 'Contract Renewal Reminder', 'Contract CON-SQ-2026-44 is coming up for renewal in less than 90 days. Initiate review.', 'info', 0]
  );

  console.log('Database: Notifications seeded.');
  console.log('Database: Seeding completed successfully!');
}
