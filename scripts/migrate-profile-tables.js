require('dotenv').config({ path: './backend/.env' });
const { query } = require('../backend/src/database/pool');

async function run() {
  await query(`
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      notification_preferences JSONB NOT NULL DEFAULT '{"email": true, "inApp": true, "academicAlerts": true, "securityAlerts": true}'::jsonb,
      theme VARCHAR(20) NOT NULL DEFAULT 'dark',
      language VARCHAR(10) NOT NULL DEFAULT 'en',
      extra_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS profile_change_requests (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      request_type VARCHAR(50) NOT NULL,
      field_name VARCHAR(50) NOT NULL,
      current_value TEXT,
      requested_value TEXT NOT NULL,
      reason TEXT NOT NULL,
      document_url TEXT,
      status VARCHAR(30) NOT NULL DEFAULT 'pending',
      reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
      review_comments TEXT,
      reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log('Tables user_settings and profile_change_requests verified/created successfully!');
  process.exit(0);
}

run().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});
