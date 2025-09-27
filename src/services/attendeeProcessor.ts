import { AttendeeDocument } from '../types';
import { firebaseService } from './firebase';
import { codeGeneratorService } from './codeGenerator';
import { externalApiService } from './externalApi';
import { logger } from './logger';

interface ProcessingResult {
  processed: number;
  successful: number;
  failed: number;
  errors: Array<{ attendeeId: string; email: string; error: string }>;
}

class AttendeeProcessorService {
  private isProcessing: boolean = false;
  private lastProcessedTimestamp: number = 0;

  /**
   * Procesa asistentes que tienen email pero no tienen código
   */
  async processAttendeesWithoutCode(attendees: AttendeeDocument[]): Promise<ProcessingResult> {
    if (this.isProcessing) {
      logger.warn('Ya hay un proceso de asignación de códigos en ejecución, saltando...');
      return { processed: 0, successful: 0, failed: 0, errors: [] };
    }

    // Filtrar asistentes que necesitan código
    const attendeesNeedingCode = this.filterAttendeesNeedingCode(attendees);
    
    if (attendeesNeedingCode.length === 0) {
      logger.debug('No hay asistentes que necesiten código asignado');
      return { processed: 0, successful: 0, failed: 0, errors: [] };
    }

    logger.info(`Procesando ${attendeesNeedingCode.length} asistentes que necesitan código`);

    this.isProcessing = true;
    const result: ProcessingResult = {
      processed: attendeesNeedingCode.length,
      successful: 0,
      failed: 0,
      errors: [],
    };

    try {
      // Procesar asistentes uno por uno para mejor control de errores
      for (const attendee of attendeesNeedingCode) {
        try {
          await this.processIndividualAttendee(attendee);
          result.successful++;
          
          logger.info(`✅ Asistente ${attendee._id} (${attendee.properties.email}) procesado exitosamente`);
          
        } catch (error) {
          result.failed++;
          const errorMessage = error instanceof Error ? error.message : String(error);
          result.errors.push({
            attendeeId: attendee._id,
            email: attendee.properties.email,
            error: errorMessage,
          });
          
          logger.error(`❌ Error procesando asistente ${attendee._id} (${attendee.properties.email}):`, error);
        }
      }

      // Actualizar timestamp del último procesamiento
      this.lastProcessedTimestamp = Date.now();

    } finally {
      this.isProcessing = false;
    }

    // Log del resumen
    logger.info(`Procesamiento completado: ${result.successful}/${result.processed} exitosos`);
    if (result.failed > 0) {
      logger.warn(`${result.failed} asistentes fallaron en el procesamiento`);
    }

    return result;
  }

  /**
   * Procesa nuevos asistentes y los envía al API externo
   */
  async processNewAttendees(attendees: AttendeeDocument[]): Promise<void> {
    try {
      // Filtrar asistentes nuevos (con código asignado pero no enviados al API externo)
      const newAttendees = this.filterNewAttendees(attendees);
      
      if (newAttendees.length === 0) {
        logger.debug('No hay nuevos asistentes para enviar al API externo');
        return;
      }

      logger.info(`Enviando ${newAttendees.length} nuevos asistentes al API externo`);

      // Enviar al API externo
      const apiResult = await externalApiService.sendAttendees(newAttendees);
      
      if (apiResult.successful > 0) {
        logger.info(`✅ ${apiResult.successful} asistentes enviados exitosamente al API externo`);
      }
      
      if (apiResult.failed > 0) {
        logger.warn(`❌ ${apiResult.failed} asistentes fallaron al enviar al API externo`);
      }

    } catch (error) {
      logger.error('Error procesando nuevos asistentes para API externo:', error);
    }
  }

  /**
   * Filtra asistentes que tienen email pero no tienen código
   */
  private filterAttendeesNeedingCode(attendees: AttendeeDocument[]): AttendeeDocument[] {
    return attendees.filter(attendee => {
      const hasEmail = attendee.properties?.email && attendee.properties.email.trim() !== '';
      const hasCode = attendee.properties?.codigo && attendee.properties.codigo.trim() !== '';
      
      return hasEmail && !hasCode;
    });
  }

  /**
   * Filtra asistentes nuevos que tienen código pero podrían necesitar ser enviados al API externo
   */
  private filterNewAttendees(attendees: AttendeeDocument[]): AttendeeDocument[] {
    return attendees.filter(attendee => {
      const hasEmail = attendee.properties?.email && attendee.properties.email.trim() !== '';
      const hasCode = attendee.properties?.codigo && attendee.properties.codigo.trim() !== '';
      
      // Solo considerar asistentes que fueron actualizados recientemente (últimos 5 minutos)
      const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
      const wasUpdatedRecently = attendee.updated_at.seconds * 1000 > fiveMinutesAgo;
      
      return hasEmail && hasCode && wasUpdatedRecently;
    });
  }

  /**
   * Procesa un asistente individual: genera código y actualiza en Firebase
   */
  private async processIndividualAttendee(attendee: AttendeeDocument): Promise<void> {
    const email = attendee.properties.email;
    
    if (!email) {
      throw new Error('Email no disponible para generar código');
    }

    // Generar código único
    const codigo = await codeGeneratorService.generateUniqueCode(email);
    
    // Validar código generado
    if (!codeGeneratorService.validateCode(codigo)) {
      throw new Error(`Código generado inválido: ${codigo}`);
    }

    // Actualizar en Firebase
    await firebaseService.updateAttendeeCode(attendee._id, codigo);
    
    logger.debug(`Código ${codigo} asignado y guardado para ${email}`);
  }

  /**
   * Procesa todos los asistentes del evento (útil para inicialización o corrección masiva)
   */
  async processAllAttendees(): Promise<ProcessingResult> {
    try {
      logger.info('Iniciando procesamiento completo de todos los asistentes...');
      
      const allAttendees = await firebaseService.getAttendees();
      const result = await this.processAttendeesWithoutCode(allAttendees);
      
      logger.info(`Procesamiento completo finalizado: ${result.successful}/${result.processed} exitosos`);
      return result;
      
    } catch (error) {
      logger.error('Error en procesamiento completo de asistentes:', error);
      throw error;
    }
  }

  /**
   * Obtiene estadísticas del procesador
   */
  getProcessingStats(): {
    isProcessing: boolean;
    lastProcessedTimestamp: number;
    lastProcessedDate: string;
  } {
    return {
      isProcessing: this.isProcessing,
      lastProcessedTimestamp: this.lastProcessedTimestamp,
      lastProcessedDate: new Date(this.lastProcessedTimestamp).toISOString(),
    };
  }

  /**
   * Resetea el estado del procesador (útil para testing)
   */
  resetProcessingState(): void {
    this.isProcessing = false;
    this.lastProcessedTimestamp = 0;
    logger.info('Estado del procesador reseteado');
  }
}

export const attendeeProcessorService = new AttendeeProcessorService();
