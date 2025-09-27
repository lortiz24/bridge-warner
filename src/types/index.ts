export interface AttendeeProperties {
  email: string;
  codigo?: string;
  names?: string;
  diaDelEvento?: string;
  bloqueHorario?: string;
  [key: string]: any;
}

export interface AttendeeDocument {
  _id: string;
  properties: AttendeeProperties;
  checked_in: boolean;
  created_at: { seconds: number };
  updated_at: { seconds: number };
}

export interface FirebaseConfig {
  projectId: string;
  privateKeyId: string;
  privateKey: string;
  clientEmail: string;
  clientId: string;
  authUri: string;
  tokenUri: string;
}

export interface ExternalApiConfig {
  url: string;
  apiKey?: string;
}

export interface ServiceConfig {
  eventId: string;
  firebase: FirebaseConfig;
  externalApi: ExternalApiConfig;
  logLevel: string;
  port: number;
}
