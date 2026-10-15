-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 00_extensions.sql
-- Description: Core extensions, helper functions, and shared trigger routines
-- ======================================================================

-- Enable UUID extension for cryptographic identifiers if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for hashing and cryptographic primitives
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable citext for case-insensitive email and username queries
CREATE EXTENSION IF NOT EXISTS "citext";

-- Enable pg_trgm for fuzzy text searching and complaint indexing
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ----------------------------------------------------------------------
-- Shared Trigger Function: update_timestamp()
-- Automatically updates the updated_at column on modified records
-- ----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
