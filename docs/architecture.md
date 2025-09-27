# 🏗️ Arquitectura del Sistema Warner Event Processor

## Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                    🌐 RENDER (Producción)                      │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              🎪 Warner Event Service                    │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │            📡 HTTP Server (Express)             │    │    │
│  │  │  • /health  • /status  • /restart              │    │    │
│  │  │  • /logs    • /event-info                      │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  │                                                         │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │         🔥 Firebase Service                     │    │    │
│  │  │  • Conexión Firestore                          │    │    │
│  │  │  • Listener en tiempo real                     │    │    │
│  │  │  • Colección: {event_id}_event_attendees       │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  │                                                         │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │         🔢 Code Generator Service               │    │    │
│  │  │  • Genera códigos de 6 dígitos                 │    │    │
│  │  │  • Basado en hash de email                     │    │    │
│  │  │  • Verifica unicidad                           │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  │                                                         │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │        👥 Attendee Processor Service            │    │    │
│  │  │  • Filtra asistentes sin código                │    │    │
│  │  │  • Procesa asignación automática               │    │    │
│  │  │  • Maneja errores individuales                 │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  │                                                         │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │          🌍 External API Service                │    │    │
│  │  │  • Envía datos a endpoint externo              │    │    │
│  │  │  • Manejo de autenticación                     │    │    │
│  │  │  • Procesamiento por lotes                     │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 📡 Firebase Listener
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    🔥 FIREBASE FIRESTORE                       │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │         📋 Colección: 6877ed86ee62eed9950c6ec2_        │    │
│  │              event_attendees                           │    │
│  │                                                         │    │
│  │  Documentos:                                            │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │ {                                               │    │    │
│  │  │   "_id": "68b476a49c849b7a96007b15",           │    │    │
│  │  │   "properties": {                               │    │    │
│  │  │     "email": "usuario@ejemplo.com",             │    │    │
│  │  │     "codigo": "123456",  ← GENERADO             │    │    │
│  │  │     "names": "Nombre Completo",                 │    │    │
│  │  │     "diaDelEvento": "28 de septiembre",         │    │    │
│  │  │     "bloqueHorario": "4:00 pm - 6:00 pm"        │    │    │
│  │  │   },                                            │    │    │
│  │  │   "checked_in": false,                          │    │    │
│  │  │   "created_at": { "seconds": 1756657316 },      │    │    │
│  │  │   "updated_at": { "seconds": 1758827255 }       │    │    │
│  │  │ }                                               │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    │ 📤 HTTP POST
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    🌍 API EXTERNO                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │           📡 Endpoint: /api/attendees                  │    │
│  │                                                         │    │
│  │  Payload enviado:                                       │    │
│  │  ┌─────────────────────────────────────────────────┐    │    │
│  │  │ {                                               │    │    │
│  │  │   "attendeeId": "68b476a49c849b7a96007b15",     │    │    │
│  │  │   "email": "usuario@ejemplo.com",               │    │    │
│  │  │   "codigo": "123456",                           │    │    │
│  │  │   "names": "Nombre Completo",                   │    │    │
│  │  │   "diaDelEvento": "28 de septiembre",           │    │    │
│  │  │   "bloqueHorario": "4:00 pm - 6:00 pm",         │    │    │
│  │  │   "checked_in": false,                          │    │    │
│  │  │   "created_at": 1756657316,                     │    │    │
│  │  │   "updated_at": 1758827255,                     │    │    │
│  │  │   "event_id": "6877ed86ee62eed9950c6ec2"        │    │    │
│  │  │ }                                               │    │    │
│  │  └─────────────────────────────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 Flujo de Datos

### 1. Inicialización
```
Start Service → Validate Config → Connect Firebase → Setup Listener → Process Existing
```

### 2. Detección en Tiempo Real
```
Firebase Change → Filter Attendees → Check for Missing Codes → Generate Codes → Update Firebase → Send to External API
```

### 3. Procesamiento Individual
```
Email → Hash Generation → Code Generation → Uniqueness Check → Firebase Update → External API Send
```

## 🛡️ Características de Robustez

### Manejo de Errores
- **Individual**: Errores en un asistente no afectan otros
- **Graceful Degradation**: Si el API externo falla, el procesamiento local continúa
- **Retry Logic**: Reintentos automáticos para operaciones críticas
- **Circuit Breaker**: Protección contra cascadas de fallos

### Monitoreo y Observabilidad
- **Health Checks**: Verificación automática cada 5 minutos
- **Metrics**: Estadísticas de procesamiento en tiempo real
- **Logging**: Logs estructurados con diferentes niveles
- **HTTP Endpoints**: Monitoreo y control remoto

### Escalabilidad
- **Stateless Design**: Sin estado compartido entre requests
- **Batch Processing**: Procesamiento eficiente por lotes
- **Rate Limiting**: Control de velocidad para APIs externas
- **Resource Management**: Uso eficiente de memoria y CPU

## 🔧 Componentes Principales

### Firebase Service
- **Responsabilidad**: Conexión y comunicación con Firestore
- **Funciones**: Listeners, queries, updates
- **Patrón**: Singleton con manejo de conexión

### Code Generator Service
- **Responsabilidad**: Generación de códigos únicos
- **Algoritmo**: SHA-256 hash del email normalizado
- **Rango**: 100000 - 999999 (6 dígitos)

### Attendee Processor Service
- **Responsabilidad**: Lógica de negocio de procesamiento
- **Funciones**: Filtrado, validación, coordinación
- **Patrón**: Service Layer con estado de procesamiento

### External API Service
- **Responsabilidad**: Comunicación con APIs externas
- **Funciones**: HTTP requests, autenticación, manejo de errores
- **Patrón**: HTTP Client con retry logic

### Warner Event Service
- **Responsabilidad**: Orquestación general del sistema
- **Funciones**: Startup, shutdown, health checks
- **Patrón**: Facade para todos los servicios

## 📊 Métricas y KPIs

### Operacionales
- **Uptime**: Tiempo de actividad del servicio
- **Processing Rate**: Asistentes procesados por minuto
- **Error Rate**: Porcentaje de errores en procesamiento
- **API Response Time**: Tiempo de respuesta del API externo

### De Negocio
- **Codes Generated**: Códigos generados exitosamente
- **API Success Rate**: Tasa de éxito en envío a API externo
- **Attendees Processed**: Total de asistentes procesados
- **Duplicate Prevention**: Códigos duplicados evitados

## 🚀 Despliegue y Configuración

### Variables de Entorno Críticas
```bash
FIREBASE_PROJECT_ID=tu-proyecto-firebase
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@...
EXTERNAL_API_URL=https://tu-api-externa.com/api/attendees
EVENT_ID=6877ed86ee62eed9950c6ec2
```

### Configuración de Render
- **Plan**: Free tier (suficiente para el uso esperado)
- **Health Check**: `/health` endpoint
- **Auto Deploy**: Habilitado para cambios en main branch
- **Environment**: Production con logging habilitado

## 🔍 Troubleshooting

### Problemas Comunes y Soluciones

1. **Firebase Connection Failed**
   - Verificar credenciales de servicio
   - Confirmar que Firestore está habilitado
   - Revisar reglas de seguridad de Firestore

2. **External API Timeout**
   - Verificar conectividad de red
   - Revisar configuración de timeout
   - Confirmar que el endpoint está disponible

3. **Code Generation Errors**
   - Verificar formato de emails
   - Revisar lógica de unicidad
   - Comprobar rango de códigos válidos

4. **High Memory Usage**
   - Revisar tamaño de batches de procesamiento
   - Verificar limpieza de listeners
   - Monitorear crecimiento de logs
