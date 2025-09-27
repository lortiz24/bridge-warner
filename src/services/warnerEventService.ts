import { AttendeeDocument } from '../types';
import { firebaseService } from './firebase';
import { attendeeProcessorService } from './attendeeProcessor';
import { externalApiService } from './externalApi';
import { logger } from './logger';
import { config } from '../config';

class WarnerEventService {
  private isRunning: boolean = false;
  private unsubscribeFirebase?: () => void;
  private healthCheckInterval?: NodeJS.Timeout;
  private startTime: Date | null = null;

  /**
   * Inicia el servicio principal
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('El servicio ya está ejecutándose');
      return;
    }

    try {
      logger.info('🚀 Iniciando servicio de asignación automática de códigos para evento Warner');
      logger.info(`📋 ID del Evento: ${config.eventId}`);
      
      this.startTime = new Date();
      this.isRunning = true;

      // Verificar conectividad con API externo
      await this.checkExternalApiConnectivity();

      // Configurar listener en tiempo real de Firebase
      this.setupFirebaseListener();

      // Configurar health check
      this.setupHealthCheck();

      // Procesar asistentes existentes sin código
      await this.processExistingAttendees();

      logger.info('✅ Servicio iniciado correctamente y escuchando cambios en tiempo real');
      
    } catch (error) {
      logger.error('❌ Error iniciando el servicio:', error);
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Detiene el servicio
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      logger.warn('El servicio no está ejecutándose');
      return;
    }

    try {
      logger.info('🛑 Deteniendo servicio de asignación automática de códigos...');

      // Detener listener de Firebase
      if (this.unsubscribeFirebase) {
        this.unsubscribeFirebase();
        this.unsubscribeFirebase = undefined;
      }

      // Detener health check
      if (this.healthCheckInterval) {
        clearInterval(this.healthCheckInterval);
        this.healthCheckInterval = undefined;
      }

      this.isRunning = false;
      this.startTime = null;

      logger.info('✅ Servicio detenido correctamente');

    } catch (error) {
      logger.error('❌ Error deteniendo el servicio:', error);
      throw error;
    }
  }

  /**
   * Verifica la conectividad con el API externo
   */
  private async checkExternalApiConnectivity(): Promise<void> {
    try {
      logger.info('🔍 Verificando conectividad con API externo...');
      
      const isConnected = await externalApiService.testConnection();
      
      if (!isConnected) {
        logger.warn('⚠️ No se pudo verificar la conectividad con el API externo');
        logger.warn('⚠️ Los asistentes se procesarán localmente pero no se enviarán al API externo');
      } else {
        logger.info('✅ Conectividad con API externo verificada');
      }
      
    } catch (error) {
      logger.error('❌ Error verificando conectividad con API externo:', error);
    }
  }

  /**
   * Configura el listener en tiempo real de Firebase
   */
  private setupFirebaseListener(): void {
    logger.info('👂 Configurando listener en tiempo real de Firebase...');

    this.unsubscribeFirebase = firebaseService.setupRealtimeListener(
      // Callback para cambios en asistentes
      async (attendees: AttendeeDocument[]) => {
        await this.handleAttendeesChange(attendees);
      },
      // Callback para errores
      (error: Error) => {
        logger.error('❌ Error en listener de Firebase:', error);
      }
    );

    logger.info('✅ Listener de Firebase configurado correctamente');
  }

  /**
   * Maneja los cambios en la colección de asistentes
   */
  private async handleAttendeesChange(attendees: AttendeeDocument[]): Promise<void> {
    try {
      logger.debug(`📊 Se detectaron cambios: ${attendees.length} asistentes en total`);

      // 1. Procesar asistentes sin código
      const codeResult = await attendeeProcessorService.processAttendeesWithoutCode(attendees);
      
      if (codeResult.processed > 0) {
        logger.info(`🔢 Procesados ${codeResult.processed} asistentes para asignación de códigos`);
        logger.info(`✅ ${codeResult.successful} códigos asignados exitosamente`);
        
        if (codeResult.failed > 0) {
          logger.warn(`❌ ${codeResult.failed} asistentes fallaron en la asignación de códigos`);
        }
      }

      // 2. Enviar nuevos asistentes al API externo
      await attendeeProcessorService.processNewAttendees(attendees);

    } catch (error) {
      logger.error('❌ Error manejando cambios en asistentes:', error);
    }
  }

  /**
   * Procesa asistentes existentes que no tienen código
   */
  private async processExistingAttendees(): Promise<void> {
    try {
      logger.info('🔄 Procesando asistentes existentes sin código...');
      
      const result = await attendeeProcessorService.processAllAttendees();
      
      if (result.processed > 0) {
        logger.info(`🔢 Procesados ${result.processed} asistentes existentes`);
        logger.info(`✅ ${result.successful} códigos asignados exitosamente`);
        
        if (result.failed > 0) {
          logger.warn(`❌ ${result.failed} asistentes fallaron en la asignación de códigos`);
        }
      } else {
        logger.info('ℹ️ No hay asistentes existentes que necesiten código');
      }
      
    } catch (error) {
      logger.error('❌ Error procesando asistentes existentes:', error);
    }
  }

  /**
   * Configura el health check del servicio
   */
  private setupHealthCheck(): void {
    // Health check cada 5 minutos
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 5 * 60 * 1000);

    logger.info('💓 Health check configurado (cada 5 minutos)');
  }

  /**
   * Realiza un health check del servicio
   */
  private performHealthCheck(): void {
    try {
      const stats = attendeeProcessorService.getProcessingStats();
      const uptime = this.startTime ? Date.now() - this.startTime.getTime() : 0;
      
      logger.info('💓 Health Check:', {
        isRunning: this.isRunning,
        uptime: `${Math.floor(uptime / 1000)}s`,
        isProcessing: stats.isProcessing,
        lastProcessed: stats.lastProcessedDate,
      });

      // Verificar que el listener de Firebase sigue activo
      if (!this.unsubscribeFirebase) {
        logger.warn('⚠️ Listener de Firebase no está activo, reiniciando...');
        this.setupFirebaseListener();
      }

    } catch (error) {
      logger.error('❌ Error en health check:', error);
    }
  }

  /**
   * Obtiene el estado actual del servicio
   */
  getServiceStatus(): {
    isRunning: boolean;
    startTime: string | null;
    uptime: number;
    processingStats: any;
    apiStats: any;
  } {
    const uptime = this.startTime ? Date.now() - this.startTime.getTime() : 0;
    
    return {
      isRunning: this.isRunning,
      startTime: this.startTime?.toISOString() || null,
      uptime: Math.floor(uptime / 1000),
      processingStats: attendeeProcessorService.getProcessingStats(),
      apiStats: externalApiService.getApiStats(),
    };
  }

  /**
   * Reinicia el servicio
   */
  async restart(): Promise<void> {
    logger.info('🔄 Reiniciando servicio...');
    await this.stop();
    await new Promise(resolve => setTimeout(resolve, 2000)); // Esperar 2 segundos
    await this.start();
  }
}

export const warnerEventService = new WarnerEventService();
