try {
  process.loadEnvFile();
} catch {
  // .env is optional
}

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-this-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  seedData: process.env.SEED_DATA !== 'false' && !isTest,
};

if (!process.env.JWT_SECRET && !isTest) {
  console.warn('[config] JWT_SECRET not set; using development fallback secret.');
}
