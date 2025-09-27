import dotenv from 'dotenv';
import { ServiceConfig } from '../types';

dotenv.config();

export const config: ServiceConfig = {
  eventId: process.env.EVENT_ID || '6877ed86ee62eed9950c6ec2',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID || '',
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n') || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    clientId: process.env.FIREBASE_CLIENT_ID || '',
    authUri: process.env.FIREBASE_AUTH_URI || 'https://accounts.google.com/o/oauth2/auth',
    tokenUri: process.env.FIREBASE_TOKEN_URI || 'https://oauth2.googleapis.com/token',
  },
  externalApi: {
    url: process.env.EXTERNAL_API_URL || '',
    apiKey: process.env.EXTERNAL_API_KEY,
  },
  logLevel: process.env.LOG_LEVEL || 'info',
  port: parseInt(process.env.PORT || '3000', 10),
};

export const validateConfig = (): void => {
  const requiredFields = [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_PRIVATE_KEY',
    'FIREBASE_CLIENT_EMAIL',
    'EXTERNAL_API_URL',
  ];

  const missingFields = requiredFields.filter(field => !process.env[field]);
  
  if (missingFields.length > 0) {
    throw new Error(`Faltan las siguientes variables de entorno requeridas: ${missingFields.join(', ')}`);
  }
};
