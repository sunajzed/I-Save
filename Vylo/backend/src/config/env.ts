import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  frontendUrl: string;
  mediaProvider: string;
  mediaProviderApiKey: string;
  mediaProviderBaseUrl: string;
  requestTimeoutMs: number;
}

export const env: EnvConfig = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  mediaProvider: process.env.MEDIA_PROVIDER || 'rapidapi-instagram',
  mediaProviderApiKey: process.env.MEDIA_PROVIDER_API_KEY || '',
  mediaProviderBaseUrl:
    process.env.MEDIA_PROVIDER_BASE_URL || 'https://instagram-scraper-api2.p.rapidapi.com',
  requestTimeoutMs: parseInt(process.env.REQUEST_TIMEOUT_MS || '30000', 10),
};

export function validateEnv(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!env.mediaProviderApiKey || env.mediaProviderApiKey === 'your_rapidapi_key_here') {
    missing.push('MEDIA_PROVIDER_API_KEY');
  }
  return {
    valid: missing.length === 0,
    missing,
  };
}
