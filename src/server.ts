import express from 'express';
import { config } from './config';
import { warnerEventService } from './services/warnerEventService';
import { logger } from './services/logger';

const app = express();
const PORT = config.port;

// Middleware
app.use(express.json());

// Endpoint de salud
app.get('/health', (req, res) => {
  const status = warnerEventService.getServiceStatus();
  
  res.json({
    status: 'ok',
    service: 'warner-event-processor',
    timestamp: new Date().toISOString(),
    ...status,
  });
});

// Endpoint de estado detallado
app.get('/status', (req, res) => {
  try {
    const status = warnerEventService.getServiceStatus();
    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error('Error obteniendo estado del servicio:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor',
    });
  }
});

// Endpoint para reiniciar el servicio
app.post('/restart', async (req, res) => {
  try {
    logger.info('Reinicio solicitado vía API');
    await warnerEventService.restart();
    
    res.json({
      success: true,
      message: 'Servicio reiniciado correctamente',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Error reiniciando servicio:', error);
    res.status(500).json({
      success: false,
      error: 'Error reiniciando el servicio',
    });
  }
});

// Endpoint para obtener logs (últimas 100 líneas)
app.get('/logs', (req, res) => {
  try {
    // En un entorno de producción, aquí podrías leer de archivos de log
    res.json({
      success: true,
      message: 'Logs disponibles en la consola del servicio',
      timestamp: new Date().toISOString(),
      note: 'Para logs detallados, revisar la consola del proceso en Render',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error obteniendo logs',
    });
  }
});

// Endpoint de información del evento
app.get('/event-info', (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        eventId: config.eventId,
        collectionName: `${config.eventId}_event_attendees`,
        externalApiUrl: config.externalApi.url,
        hasApiKey: !!config.externalApi.apiKey,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error obteniendo información del evento',
    });
  }
});

// Middleware para rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint no encontrado',
    availableEndpoints: [
      'GET /health',
      'GET /status',
      'GET /logs',
      'GET /event-info',
      'POST /restart',
    ],
  });
});

// Middleware de manejo de errores
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Error en servidor HTTP:', error);
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor',
  });
});

export const startServer = async (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const server = app.listen(PORT, () => {
      logger.info(`🌐 Servidor HTTP iniciado en puerto ${PORT}`);
      logger.info(`📊 Endpoints disponibles:`);
      logger.info(`   - GET  http://localhost:${PORT}/health`);
      logger.info(`   - GET  http://localhost:${PORT}/status`);
      logger.info(`   - GET  http://localhost:${PORT}/logs`);
      logger.info(`   - GET  http://localhost:${PORT}/event-info`);
      logger.info(`   - POST http://localhost:${PORT}/restart`);
      resolve();
    });

    server.on('error', (error) => {
      logger.error('Error iniciando servidor HTTP:', error);
      reject(error);
    });
  });
};
