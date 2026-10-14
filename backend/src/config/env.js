/**
 * Environment variable validation
 * Validates required environment variables are present at startup
 */

const requiredVars = [
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
];

const optionalVars = [
  'PORT',
  'NODE_ENV',
  'FRONTEND_ORIGIN',
  'AI_SERVICE_URL',
  'AI_SERVICE_SECRET',
  'LOG_LEVEL',
  'ACCESS_TOKEN_TTL',
  'REFRESH_TOKEN_TTL',
  'STORAGE_PROVIDER',
  'STORAGE_BUCKET',
  'STORAGE_REGION',
  'STORAGE_ACCESS_KEY',
  'STORAGE_SECRET_KEY',
];

const validateEnv = () => {
  const missing = requiredVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Copy .env.example to .env and fill in the values.'
    );
  }

  // Log warnings for missing optional vars
  const missingOptional = optionalVars.filter((key) => !process.env[key]);
  if (missingOptional.length > 0) {
    console.warn(`⚠️  Missing optional environment variables: ${missingOptional.join(', ')}`);
  }

  return {
    port: parseInt(process.env.PORT || '5000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    databaseUrl: process.env.DATABASE_URL,
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTokenTTL: process.env.ACCESS_TOKEN_TTL || '15m',
    refreshTokenTTL: process.env.REFRESH_TOKEN_TTL || '7d',
    frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
    aiServiceSecret: process.env.AI_SERVICE_SECRET || '',
    logLevel: process.env.LOG_LEVEL || 'info',
    storageProvider: process.env.STORAGE_PROVIDER || 'local',
    storageBucket: process.env.STORAGE_BUCKET || 'uploads',
  };
};

module.exports = { validateEnv };
