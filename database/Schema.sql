-- Create database (run this separately if database doesn't exist)
-- CREATE DATABASE farm_applications;

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS applications CASCADE;

-- Create applications table
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    
    -- Personal Information
    full_name VARCHAR(100) NOT NULL,
    current_address TEXT NOT NULL,
    dob DATE NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL,
    gender VARCHAR(50) NOT NULL CHECK (gender IN ('Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other')),
    
    -- Background Information
    criminal_record VARCHAR(50) NOT NULL CHECK (criminal_record IN ('Yes', 'No', 'Prefer not to disclose')),
    bank_name VARCHAR(100) NOT NULL,
    has_credit_card VARCHAR(10) NOT NULL CHECK (has_credit_card IN ('Yes', 'No')),
    salary_preference VARCHAR(50) NOT NULL CHECK (salary_preference IN ('Direct Deposit', 'Physical Check')),
    
    -- Employment Agreement
    agree_to_rules VARCHAR(10) NOT NULL CHECK (agree_to_rules IN ('Yes', 'No')),
    flexible_hours VARCHAR(50) NOT NULL CHECK (flexible_hours IN ('Yes', 'No', 'With restrictions')),
    payment_cycle VARCHAR(20) NOT NULL CHECK (payment_cycle IN ('Weekly', 'Bi-Weekly')),
    mobile_carrier VARCHAR(50) NOT NULL,
    previous_job_type VARCHAR(100) NOT NULL,
    worked_remotely VARCHAR(20) NOT NULL CHECK (worked_remotely IN ('Yes', 'No', 'Occasionally')),
    about_yourself TEXT NOT NULL CHECK (LENGTH(about_yourself) >= 20),
    
    -- Metadata
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')),
    ip_address VARCHAR(45),
    user_agent TEXT,
    application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_applications_email ON applications(email);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_applications_application_date ON applications(application_date DESC);
CREATE INDEX idx_applications_full_name ON applications(full_name);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to update updated_at on row update
CREATE TRIGGER update_applications_updated_at 
    BEFORE UPDATE ON applications 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create view for application statistics
CREATE VIEW application_stats AS
SELECT 
    COUNT(*) as total,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
    COUNT(CASE WHEN status = 'reviewed' THEN 1 END) as reviewed,
    COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted,
    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
    COUNT(CASE WHEN application_date >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as last_30_days
FROM applications;

