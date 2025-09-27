import axios, { AxiosResponse } from 'axios';
import { config } from '../config';
import { AttendeeDocument } from '../types';
import { logger } from './logger';

interface ExternalApiResponse {
  success: boolean;
  message?: string;
  data?: any;
}

interface AttendeePayload {
  attendeeId: string;
  email: string;
  codigo: string;
  names?: string;
  diaDelEvento?: string;
  bloqueHorario?: string;
  checked_in: boolean;
  created_at: number;
  updated_at: number;
  event_id: string;
}

class ExternalApiService {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeout: number = 10000; // 10 segundos

  constructor() {
    this.baseUrl = config.externalApi.url;
    this.apiKey = config.externalApi.apiKey;
    
    if (!this.baseUrl) {
      throw new Error('URL del API externo no configurada');
    }
  }

  /**
   * Convierte un documento de asistente a payload para API externa
   */
  private convertAttendeeToPayload(attendee: AttendeeDocument): AttendeePayload {
    return {
      attendeeId: attendee._id,
      email: attendee.properties.email,
      codigo: attendee.properties.codigo || '',
      names: attendee.properties.names,
      diaDelEvento: attendee.properties.diaDelEvento,
      bloqueHorario: attendee.properties.bloqueHorario,
      checked_in: attendee.checked_in,
      created_at: attendee.created_at.seconds,
      updated_at: attendee.updated_at.seconds,
      event_id: config.eventId,
    };
  }

  /**
   * Envía un asistente individual al API externo
   */
  async sendAttendee(attendee: AttendeeDocument): Promise<ExternalApiResponse> {
    try {
      const payload = this.convertAttendeeToPayload(attendee);
      
      logger.info(`Enviando asistente ${attendee._id} al API externo`);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
        headers['X-API-Key'] = this.apiKey;
      }

      const response: AxiosResponse<ExternalApiResponse> = await axios.post(
        this.baseUrl,
        payload,
        {
          headers,
          timeout: this.timeout,
        }
      );

      logger.info(`Asistente ${attendee._id} enviado exitosamente al API externo`);
      return response.data;

    } catch (error) {
      logger.error(`Error enviando asistente ${attendee._id} al API externo:`, error);
      
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          message: `Error HTTP ${error.response?.status}: ${error.message}`,
          data: error.response?.data,
        };
      }
      
      return {
        success: false,
        message: `Error desconocido: ${error}`,
      };
    }
  }

  /**
   * Envía múltiples asistentes al API externo
   */
  async sendAttendees(attendees: AttendeeDocument[]): Promise<{
    successful: number;
    failed: number;
    errors: Array<{ attendeeId: string; error: string }>;
  }> {
    const results = {
      successful: 0,
      failed: 0,
      errors: [] as Array<{ attendeeId: string; error: string }>,
    };

    logger.info(`Enviando ${attendees.length} asistentes al API externo`);

    // Procesar asistentes en paralelo pero con límite de concurrencia
    const batchSize = 5;
    const batches = [];
    
    for (let i = 0; i < attendees.length; i += batchSize) {
      batches.push(attendees.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      const promises = batch.map(async (attendee) => {
        try {
          const result = await this.sendAttendee(attendee);
          
          if (result.success) {
            results.successful++;
          } else {
            results.failed++;
            results.errors.push({
              attendeeId: attendee._id,
              error: result.message || 'Error desconocido',
            });
          }
        } catch (error) {
          results.failed++;
          results.errors.push({
            attendeeId: attendee._id,
            error: `Error inesperado: ${error}`,
          });
        }
      });

      await Promise.all(promises);
      
      // Pequeña pausa entre batches para no sobrecargar el API
      if (batches.indexOf(batch) < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    logger.info(`Procesamiento completado: ${results.successful} exitosos, ${results.failed} fallidos`);
    
    if (results.errors.length > 0) {
      logger.warn('Errores en el envío:', results.errors);
    }

    return results;
  }

  /**
   * Verifica la conectividad con el API externo
   */
  async testConnection(): Promise<boolean> {
    try {
      logger.info('Verificando conectividad con API externo...');
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
        headers['X-API-Key'] = this.apiKey;
      }

      // Intentar hacer una petición HEAD o GET simple
      await axios.head(this.baseUrl, {
        headers,
        timeout: 5000,
      });

      logger.info('Conectividad con API externo verificada exitosamente');
      return true;

    } catch (error) {
      logger.error('Error verificando conectividad con API externo:', error);
      return false;
    }
  }

  /**
   * Obtiene estadísticas del API externo
   */
  getApiStats(): {
    baseUrl: string;
    hasApiKey: boolean;
    timeout: number;
  } {
    return {
      baseUrl: this.baseUrl,
      hasApiKey: !!this.apiKey,
      timeout: this.timeout,
    };
  }
}

export const externalApiService = new ExternalApiService();
