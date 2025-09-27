import { createHash } from 'crypto';
import { firebaseService } from './firebase';
import { logger } from './logger';

class CodeGeneratorService {
  private readonly MIN_CODE = 100000;
  private readonly MAX_CODE = 999999;

  /**
   * Genera un código numérico de 6 dígitos basado en el email
   * El mismo email siempre genera el mismo código (consistencia)
   */
  generateCodeFromEmail(email: string): string {
    if (!email || typeof email !== 'string') {
      throw new Error('Email es requerido y debe ser una cadena válida');
    }

    // Normalizar email (minúsculas, sin espacios)
    const normalizedEmail = email.toLowerCase().trim();
    
    // Crear hash del email
    const hash = createHash('sha256').update(normalizedEmail).digest('hex');
    
    // Convertir los primeros caracteres del hash a número
    const hashNumber = parseInt(hash.substring(0, 8), 16);
    
    // Mapear a rango de 6 dígitos (100000 - 999999)
    const code = (hashNumber % (this.MAX_CODE - this.MIN_CODE + 1)) + this.MIN_CODE;
    
    logger.debug(`Código generado para email ${email}: ${code}`);
    return code.toString();
  }

  /**
   * Genera un código único que no existe en la base de datos
   * Si el código basado en email ya existe, genera uno alternativo
   */
  async generateUniqueCode(email: string): Promise<string> {
    try {
      // Primero intentar con el código basado en email
      const baseCode = this.generateCodeFromEmail(email);
      
      const codeExists = await firebaseService.codeExists(baseCode);
      
      if (!codeExists) {
        logger.info(`Código único generado para ${email}: ${baseCode}`);
        return baseCode;
      }

      // Si el código base ya existe, generar uno alternativo
      logger.warn(`Código base ${baseCode} ya existe para ${email}, generando alternativo`);
      return await this.generateAlternativeCode(email, baseCode);
      
    } catch (error) {
      logger.error(`Error generando código único para ${email}:`, error);
      throw error;
    }
  }

  /**
   * Genera un código alternativo cuando el código base ya existe
   */
  private async generateAlternativeCode(email: string, baseCode: string): Promise<string> {
    let attempts = 0;
    const maxAttempts = 100;
    
    while (attempts < maxAttempts) {
      // Usar el email + timestamp + intentos para generar código alternativo
      const alternativeInput = `${email}_${Date.now()}_${attempts}`;
      const hash = createHash('sha256').update(alternativeInput).digest('hex');
      const hashNumber = parseInt(hash.substring(0, 8), 16);
      const alternativeCode = (hashNumber % (this.MAX_CODE - this.MIN_CODE + 1)) + this.MIN_CODE;
      
      const codeExists = await firebaseService.codeExists(alternativeCode.toString());
      
      if (!codeExists) {
        logger.info(`Código alternativo generado para ${email}: ${alternativeCode}`);
        return alternativeCode.toString();
      }
      
      attempts++;
    }
    
    throw new Error(`No se pudo generar código único para ${email} después de ${maxAttempts} intentos`);
  }

  /**
   * Valida que un código tenga el formato correcto
   */
  validateCode(codigo: string): boolean {
    if (!codigo || typeof codigo !== 'string') {
      return false;
    }
    
    const codeNumber = parseInt(codigo, 10);
    return !isNaN(codeNumber) && 
           codeNumber >= this.MIN_CODE && 
           codeNumber <= this.MAX_CODE && 
           codigo.length === 6;
  }

  /**
   * Obtiene estadísticas de códigos generados
   */
  getCodeStats(): { minCode: number; maxCode: number; totalPossible: number } {
    return {
      minCode: this.MIN_CODE,
      maxCode: this.MAX_CODE,
      totalPossible: this.MAX_CODE - this.MIN_CODE + 1,
    };
  }
}

export const codeGeneratorService = new CodeGeneratorService();
