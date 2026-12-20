import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  mongoUri: string;
  jwtSecret: string;
  clientUrl: string;
  nodeEnv: string;
}

export function getEnv(): EnvConfig {
  const port = Number(process.env.PORT) || 5000;
  const mongoUri = process.env.MONGO_URI || '';
  const jwtSecret = process.env.JWT_SECRET || '';
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const nodeEnv = process.env.NODE_ENV || 'development';

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is required.');
  }
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }

  return {
    port,
    mongoUri,
    jwtSecret,
    clientUrl,
    nodeEnv,
  };
}
