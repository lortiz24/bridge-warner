# 🎪 Sistema de Asignación Automática de Códigos para Evento Warner

Sistema automatizado que detecta nuevos asistentes al evento Warner Bros y les asigna códigos únicos de 6 dígitos, además de enviar la información a un API externo.

## 🚀 Características

- **Detección en Tiempo Real**: Listener de Firebase que detecta nuevos asistentes automáticamente
- **Generación de Códigos**: Códigos únicos de 6 dígitos basados en email (consistencia garantizada)
- **Integración API Externa**: Envío automático de datos a endpoint externo
- **Manejo Robusto de Errores**: Sistema resiliente que no se detiene por errores individuales
- **Monitoreo HTTP**: Endpoints para monitorear el estado del servicio
- **Logging Detallado**: Sistema completo de logs para debugging y monitoreo

## 📋 Requisitos

- Node.js 18+
- Firebase Project con Firestore
- Cuenta en Render para despliegue

## 🛠️ Instalación Local

1. **Clonar el repositorio**
```bash
git clone <tu-repositorio>
cd bridge-warner-evius-datahub
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp env.example .env
```

Editar `.env` con tus credenciales:
```env
# Firebase
FIREBASE_PROJECT_ID=tu-proyecto-firebase
FIREBASE_PRIVATE_KEY_ID=tu-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\ntu-private-key\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-proyecto.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=tu-client-id

# Evento
EVENT_ID=6877ed86ee62eed9950c6ec2

# API Externa
EXTERNAL_API_URL=https://tu-api-externa.com/api/attendees
EXTERNAL_API_KEY=tu-api-key-opcional

# Configuración
LOG_LEVEL=info
PORT=3000
```

4. **Compilar y ejecutar**
```bash
# Desarrollo
npm run dev

# Producción
npm run build
npm start
```

## 🚀 Despliegue en Render

### Opción 1: Usando render.yaml (Recomendado)

1. **Conectar repositorio a Render**
2. **Configurar variables de entorno en Render Dashboard**
3. **El archivo `render.yaml` ya está configurado**

### Opción 2: Configuración Manual

1. **Crear nuevo Web Service en Render**
2. **Configurar**:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`

3. **Variables de entorno requeridas**:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY`
   - `FIREBASE_CLIENT_EMAIL`
   - `EXTERNAL_API_URL`
   - `EVENT_ID=6877ed86ee62eed9950c6ec2`

## 📊 Endpoints de Monitoreo

Una vez desplegado, el servicio expone los siguientes endpoints:

- **GET `/health`**: Estado básico del servicio
- **GET `/status`**: Estado detallado con estadísticas
- **GET `/logs`**: Información sobre logs
- **GET `/event-info`**: Información del evento configurado
- **POST `/restart`**: Reiniciar el servicio

### Ejemplo de respuesta `/health`:
```json
{
  "status": "ok",
  "service": "warner-event-processor",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "isRunning": true,
  "startTime": "2024-01-15T10:00:00.000Z",
  "uptime": 1800
}
```

## 🔧 Funcionamiento

### Flujo Principal

1. **Inicio del Servicio**:
   - Se conecta a Firebase
   - Configura listener en tiempo real
   - Procesa asistentes existentes sin código

2. **Detección de Cambios**:
   - Listener detecta cambios en la colección `{event_id}_event_attendees`
   - Filtra asistentes que tienen email pero no código

3. **Generación de Códigos**:
   - Genera código único de 6 dígitos basado en email
   - Verifica unicidad en la base de datos
   - Actualiza el documento en Firebase

4. **Envío a API Externa**:
   - Envía datos del asistente al endpoint configurado
   - Maneja errores sin afectar el flujo principal

### Estructura de Datos

**Colección Firebase**: `{event_id}_event_attendees`

```json
{
  "_id": "68b476a49c849b7a96007b15",
  "properties": {
    "email": "usuario@ejemplo.com",
    "codigo": "123456",
    "names": "Nombre Completo",
    "diaDelEvento": "28 de septiembre",
    "bloqueHorario": "4:00 pm - 6:00 pm"
  },
  "checked_in": false,
  "created_at": { "seconds": 1756657316 },
  "updated_at": { "seconds": 1758827255 }
}
```

**Payload para API Externa**:
```json
{
  "attendeeId": "68b476a49c849b7a96007b15",
  "email": "usuario@ejemplo.com",
  "codigo": "123456",
  "names": "Nombre Completo",
  "diaDelEvento": "28 de septiembre",
  "bloqueHorario": "4:00 pm - 6:00 pm",
  "checked_in": false,
  "created_at": 1756657316,
  "updated_at": 1758827255,
  "event_id": "6877ed86ee62eed9950c6ec2"
}
```

## 🛡️ Características de Seguridad y Robustez

- **Manejo de Errores**: Errores individuales no detienen el servicio
- **Health Checks**: Verificación automática cada 5 minutos
- **Graceful Shutdown**: Manejo correcto de señales del sistema
- **Logging Detallado**: Información completa para debugging
- **Validación de Datos**: Verificación de formato de códigos y emails
- **Rate Limiting**: Procesamiento por lotes para no sobrecargar APIs

## 📝 Logs

El sistema genera logs detallados con diferentes niveles:

- **INFO**: Información general del funcionamiento
- **WARN**: Advertencias sobre situaciones anómalas
- **ERROR**: Errores que no detienen el servicio
- **DEBUG**: Información detallada para debugging

En producción, los logs se muestran en la consola de Render y pueden ser monitoreados a través de los endpoints HTTP.

## 🔍 Troubleshooting

### Problemas Comunes

1. **Error de conexión a Firebase**:
   - Verificar credenciales en variables de entorno
   - Confirmar que el proyecto Firebase tiene Firestore habilitado

2. **Error de conexión al API externo**:
   - Verificar URL del endpoint
   - Confirmar que la API externa está disponible
   - Revisar autenticación si es requerida

3. **Códigos duplicados**:
   - El sistema tiene lógica para evitar duplicados
   - Si ocurre, revisar logs para identificar el problema

### Monitoreo

- Usar endpoint `/health` para verificar estado básico
- Usar endpoint `/status` para estadísticas detalladas
- Revisar logs en Render Dashboard
- Usar endpoint `/restart` si es necesario reiniciar

## 📞 Soporte

Para soporte técnico o reportar problemas:

1. Revisar logs del servicio
2. Verificar configuración de variables de entorno
3. Probar conectividad con endpoints de monitoreo
4. Contactar al equipo de desarrollo con logs detallados
