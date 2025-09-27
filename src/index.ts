import { validateConfig } from './config';
import { warnerEventService } from './services/warnerEventService';
import { startServer } from './server';
import { logger } from './services/logger';

/**
 * Función principal para iniciar el servicio
 */
async function main(): Promise<void> {
  try {
    logger.info('🚀 Iniciando Sistema de Asignación Automática de Códigos para Evento Warner');
    logger.info('=' .repeat(70));

    // Validar configuración
    logger.info('🔧 Validando configuración...');
    validateConfig();
    logger.info('✅ Configuración validada correctamente');

    // Iniciar servidor HTTP para monitoreo
    logger.info('🌐 Iniciando servidor HTTP...');
    await startServer();

    // Iniciar servicio principal
    logger.info('🎪 Iniciando servicio de evento Warner...');
    await warnerEventService.start();

    logger.info('=' .repeat(70));
    logger.info('✅ Sistema iniciado correctamente y funcionando en tiempo real');
    logger.info('💡 El servicio está escuchando cambios en Firebase y procesando automáticamente');
    logger.info('📊 Usa los endpoints HTTP para monitorear el estado del servicio');

  } catch (error) {
    logger.error('❌ Error crítico iniciando el sistema:', error);
    process.exit(1);
  }
}

/**
 * Manejo graceful de señales del sistema
 */
function setupGracefulShutdown(): void {
  const shutdown = async (signal: string) => {
    logger.info(`📡 Recibida señal ${signal}, iniciando apagado graceful...`);
    
    try {
      await warnerEventService.stop();
      logger.info('✅ Servicio detenido correctamente');
      process.exit(0);
    } catch (error) {
      logger.error('❌ Error durante el apagado:', error);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  
  // Manejo de errores no capturados
  process.on('uncaughtException', (error) => {
    logger.error('❌ Excepción no capturada:', error);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('❌ Promesa rechazada no manejada:', reason);
    process.exit(1);
  });
}

// Configurar manejo graceful de señales
setupGracefulShutdown();

// Iniciar la aplicación
main().catch((error) => {
  logger.error('❌ Error fatal en main():', error);
  process.exit(1);
});
