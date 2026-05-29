-- ========================================================
-- CargoLink Pro - Production Database Schema (PostgreSQL)
-- ========================================================

-- Drop tables if they exist (clean setup)
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS communications CASCADE;
DROP TABLE IF EXISTS service_regions CASCADE;
DROP TABLE IF EXISTS contracts CASCADE;
DROP TABLE IF EXISTS agreements CASCADE;
DROP TABLE IF EXISTS transport_partners CASCADE;
DROP TABLE IF EXISTS airport_agents CASCADE;
DROP TABLE IF EXISTS airlines CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users table (RBAC authorization scopes)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer')),
    assigned_region VARCHAR(255) DEFAULT 'Global',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for user credentials lookups
CREATE INDEX idx_users_email ON users(email);

-- 2. Airlines Partner Module
CREATE TABLE airlines (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    iata_code VARCHAR(3) UNIQUE NOT NULL,
    icao_code VARCHAR(4) UNIQUE NOT NULL,
    country VARCHAR(100) NOT NULL,
    headquarters VARCHAR(255),
    fleet_details TEXT,
    cargo_capacity NUMERIC(15,2) DEFAULT 0.00,
    contact_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    website VARCHAR(255),
    health_score INT DEFAULT 100 CHECK (health_score BETWEEN 0 AND 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for airline code matching
CREATE INDEX idx_airlines_codes ON airlines(iata_code, icao_code);

-- 3. Airport Handling Agents Module
CREATE TABLE airport_agents (
    id SERIAL PRIMARY KEY,
    agent_name VARCHAR(255) NOT NULL,
    airport_name VARCHAR(255) NOT NULL,
    airport_code VARCHAR(3) NOT NULL,
    city VARCHAR(100) NOT NULL,
    country VARCHAR(100) NOT NULL,
    services_offered TEXT,
    operating_hours VARCHAR(100) DEFAULT '24/7',
    contact_info TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for airport codes
CREATE INDEX idx_agents_airport_code ON airport_agents(airport_code);

-- 4. Transport Trucking Vendors Module
CREATE TABLE transport_partners (
    id SERIAL PRIMARY KEY,
    company_name VARCHAR(255) NOT NULL,
    fleet_size INT DEFAULT 0,
    vehicle_types VARCHAR(255),
    regions_covered TEXT,
    certifications TEXT,
    insurance_details TEXT,
    rating NUMERIC(3,2) DEFAULT 5.00 CHECK (rating BETWEEN 0 AND 5),
    contact_details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Rate Agreements Module (tariffs and weights slabs)
CREATE TABLE agreements (
    id SERIAL PRIMARY KEY,
    agreement_number VARCHAR(100) UNIQUE NOT NULL,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL CHECK (partner_type IN ('airline', 'agent', 'vendor')),
    route VARCHAR(100) NOT NULL,
    weight_slabs TEXT NOT NULL, -- JSON formatted slabs configuration
    cargo_type VARCHAR(100) NOT NULL DEFAULT 'General Cargo',
    base_rate NUMERIC(10,2) NOT NULL,
    fuel_surcharge NUMERIC(10,2) DEFAULT 0.00,
    security_charges NUMERIC(10,2) DEFAULT 0.00,
    effective_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active' CHECK (status IN ('Active', 'Expired', 'Pending')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for routing queries
CREATE INDEX idx_agreements_route ON agreements(route);
CREATE INDEX idx_agreements_partner ON agreements(partner_id, partner_type);

-- 6. Contracts Hub
CREATE TABLE contracts (
    id SERIAL PRIMARY KEY,
    contract_number VARCHAR(100) UNIQUE NOT NULL,
    partner_name VARCHAR(255) NOT NULL,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL CHECK (partner_type IN ('airline', 'agent', 'vendor')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Active', 'Suspended', 'Terminated')),
    document_path VARCHAR(255), -- File path in Supabase Storage/local disk
    details_json TEXT, -- AI Analyzer parsed output: summary, risks, obligations, clauses
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for contract expiry checks
CREATE INDEX idx_contracts_expiry ON contracts(end_date);

-- 7. Service Coverage Regions
CREATE TABLE service_regions (
    id SERIAL PRIMARY KEY,
    region_name VARCHAR(255) NOT NULL,
    country VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    city VARCHAR(100),
    airport_codes TEXT, -- Comma-separated airports
    coverage_zones TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Communication Log Center
CREATE TABLE communications (
    id SERIAL PRIMARY KEY,
    partner_id INT NOT NULL,
    partner_type VARCHAR(50) NOT NULL CHECK (partner_type IN ('airline', 'agent', 'vendor')),
    type VARCHAR(50) NOT NULL CHECK (type IN ('Call', 'Email', 'Meeting', 'Note')),
    summary TEXT NOT NULL,
    contact_person VARCHAR(255),
    date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    follow_up_date DATE
);

-- Index for timeline query
CREATE INDEX idx_communications_timeline ON communications(partner_id, partner_type, date DESC);

-- 9. System Compliance Notifications
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'warning', 'compliance')),
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for checking unread user alerts
CREATE INDEX idx_notifications_user_read ON notifications(user_id, read);

-- 10. Security Audit activity Logs
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    user_email VARCHAR(255),
    action VARCHAR(255) NOT NULL,
    target_type VARCHAR(50),
    target_id INT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for activity audit streams
CREATE INDEX idx_activity_timestamp ON activity_logs(timestamp DESC);
