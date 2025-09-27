import * as admin from 'firebase-admin';
import { config } from '../config';
import { AttendeeDocument } from '../types';
import { logger } from './logger';

class FirebaseService {
  private db!: admin.firestore.Firestore;
  private attendeesCollection: string;

  constructor() {
    this.initializeFirebase();
    this.attendeesCollection = `${config.eventId}_event_attendees`;
  }

  private initializeFirebase(): void {
    try {
      const serviceAccount = {
        type: 'service_account',
        project_id: config.firebase.projectId,
        private_key_id: config.firebase.privateKeyId,
        private_key: config.firebase.privateKey,
        client_email: config.firebase.clientEmail,
        client_id: config.firebase.clientId,
        auth_uri: config.firebase.authUri,
        token_uri: config.firebase.tokenUri,
      };

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
        projectId: config.firebase.projectId,
      });

      this.db = admin.firestore();
      logger.info('Firebase inicializado correctamente');
    } catch (error) {
      logger.error('Error inicializando Firebase:', error);
      throw error;
    }
  }

  /**
   * Obtiene todos los asistentes del evento
   */
  async getAttendees(): Promise<AttendeeDocument[]> {
    try {
      const snapshot = await this.db
        .collection(this.attendeesCollection)
        .orderBy('updated_at', 'desc')
        .get();

      const attendees: AttendeeDocument[] = [];
      snapshot.forEach(doc => {
        attendees.push({
          _id: doc.id,
          ...doc.data(),
        } as AttendeeDocument);
      });

      logger.info(`Se obtuvieron ${attendees.length} asistentes del evento`);
      return attendees;
    } catch (error) {
      logger.error('Error obteniendo asistentes:', error);
      throw error;
    }
  }

  /**
   * Actualiza el código de un asistente específico
   */
  async updateAttendeeCode(attendeeId: string, codigo: string): Promise<void> {
    try {
      await this.db
        .collection(this.attendeesCollection)
        .doc(attendeeId)
        .update({
          'properties.codigo': codigo,
          updated_at: admin.firestore.FieldValue.serverTimestamp(),
        });

      logger.info(`Código ${codigo} asignado al asistente ${attendeeId}`);
    } catch (error) {
      logger.error(`Error actualizando código para asistente ${attendeeId}:`, error);
      throw error;
    }
  }

  /**
   * Configura un listener en tiempo real para cambios en la colección
   */
  setupRealtimeListener(
    onAttendeesChange: (attendees: AttendeeDocument[]) => void,
    onError: (error: Error) => void
  ): () => void {
    logger.info(`Configurando listener en tiempo real para colección: ${this.attendeesCollection}`);

    const unsubscribe = this.db
      .collection(this.attendeesCollection)
      .orderBy('updated_at', 'desc')
      .onSnapshot(
        async (snapshot) => {
          try {
            const attendees: AttendeeDocument[] = [];
            snapshot.forEach(doc => {
              attendees.push({
                _id: doc.id,
                ...doc.data(),
              } as AttendeeDocument);
            });

            logger.debug(`Listener detectó cambios: ${attendees.length} asistentes`);
            onAttendeesChange(attendees);
          } catch (error) {
            logger.error('Error procesando snapshot del listener:', error);
            onError(error as Error);
          }
        },
        (error) => {
          logger.error('Error en listener de Firebase:', error);
          onError(error);
        }
      );

    return unsubscribe;
  }

  /**
   * Obtiene asistentes que tienen email pero no tienen código
   */
  async getAttendeesWithoutCode(): Promise<AttendeeDocument[]> {
    try {
      const snapshot = await this.db
        .collection(this.attendeesCollection)
        .where('properties.email', '!=', null)
        .get();

      const attendeesWithoutCode: AttendeeDocument[] = [];
      
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.properties?.email && !data.properties?.codigo) {
          attendeesWithoutCode.push({
            _id: doc.id,
            ...data,
          } as AttendeeDocument);
        }
      });

      logger.info(`Se encontraron ${attendeesWithoutCode.length} asistentes sin código`);
      return attendeesWithoutCode;
    } catch (error) {
      logger.error('Error obteniendo asistentes sin código:', error);
      throw error;
    }
  }

  /**
   * Verifica si un código ya existe en la colección
   */
  async codeExists(codigo: string): Promise<boolean> {
    try {
      const snapshot = await this.db
        .collection(this.attendeesCollection)
        .where('properties.codigo', '==', codigo)
        .limit(1)
        .get();

      return !snapshot.empty;
    } catch (error) {
      logger.error(`Error verificando existencia del código ${codigo}:`, error);
      throw error;
    }
  }
}

export const firebaseService = new FirebaseService();
