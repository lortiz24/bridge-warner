import { createHash } from 'crypto';

/**
 * Genera un código numérico de 6 dígitos basado en el email
 * El mismo email siempre genera el mismo código (consistencia)
 * Esta función es independiente y puede usarse en Cloud Functions
 */
export function generateCodeFromEmail(email: string): string {
  if (!email || typeof email !== 'string') {
    throw new Error('Email es requerido y debe ser una cadena válida');
  }

  const MIN_CODE = 100000;
  const MAX_CODE = 999999;

  // Normalizar email (minúsculas, sin espacios)
  const normalizedEmail = email.toLowerCase().trim();
  
  // Crear hash del email
  const hash = createHash('sha256').update(normalizedEmail).digest('hex');
  
  // Convertir los primeros caracteres del hash a número
  const hashNumber = parseInt(hash.substring(0, 8), 16);
  
  // Mapear a rango de 6 dígitos (100000 - 999999)
  const code = (hashNumber % (MAX_CODE - MIN_CODE + 1)) + MIN_CODE;
  
  return code.toString();
}

/**
 * Valida que un código tenga el formato correcto
 */
export function validateCode(codigo: string): boolean {
  if (!codigo || typeof codigo !== 'string') {
    return false;
  }
  
  const MIN_CODE = 100000;
  const MAX_CODE = 999999;
  const codeNumber = parseInt(codigo, 10);
  
  return !isNaN(codeNumber) && 
         codeNumber >= MIN_CODE && 
         codeNumber <= MAX_CODE && 
         codigo.length === 6;
}

/**
 * Genera un código alternativo cuando el código base ya existe
 * Útil para casos donde necesites generar códigos únicos sin verificar en base de datos
 */
export function generateAlternativeCode(email: string, attempt: number = 0): string {
  const MIN_CODE = 100000;
  const MAX_CODE = 999999;
  
  // Usar el email + timestamp + intentos para generar código alternativo
  const alternativeInput = `${email}_${Date.now()}_${attempt}`;
  const hash = createHash('sha256').update(alternativeInput).digest('hex');
  const hashNumber = parseInt(hash.substring(0, 8), 16);
  const alternativeCode = (hashNumber % (MAX_CODE - MIN_CODE + 1)) + MIN_CODE;
  
  return alternativeCode.toString();
}

/**
 * Configuración de códigos
 */
export const CODE_CONFIG = {
  MIN_CODE: 100000,
  MAX_CODE: 999999,
  TOTAL_POSSIBLE: 900000, // 999999 - 100000 + 1
} as const;
