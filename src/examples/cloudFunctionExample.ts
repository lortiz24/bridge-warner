/**
 * Ejemplo de cómo usar la función generateCodeFromEmail en Cloud Functions
 */

import { generateCodeFromEmail, validateCode, generateAlternativeCode } from '../utils/codeGeneratorUtil';

// Ejemplo de Cloud Function HTTP
export const generateAttendeeCode = async (req: any, res: any) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Email es requerido'
      });
    }

    // Generar código basado en email
    const code = generateCodeFromEmail(email);

    // Validar que el código sea correcto
    if (!validateCode(code)) {
      throw new Error('Código generado no es válido');
    }

    res.status(200).json({
      email,
      code,
      message: 'Código generado exitosamente'
    });

  } catch (error) {
    console.error('Error generando código:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
};

// Ejemplo de Cloud Function con Firestore trigger
export const processNewAttendee = async (snap: any, context: any) => {
  try {
    const attendeeData = snap.data();
    const { email } = attendeeData;

    if (!email) {
      console.log('No hay email, saltando generación de código');
      return;
    }

    // Generar código
    const code = generateCodeFromEmail(email);

    // Actualizar el documento con el código generado
    await snap.ref.update({
      'properties.codigo': code,
      updated_at: new Date()
    });

    console.log(`Código ${code} asignado al asistente con email ${email}`);

  } catch (error) {
    console.error('Error procesando asistente:', error);
  }
};

// Ejemplo de función que genera múltiples códigos alternativos
export const generateMultipleCodes = (email: string, count: number = 3): string[] => {
  const codes: string[] = [];
  
  // Código principal
  codes.push(generateCodeFromEmail(email));
  
  // Códigos alternativos
  for (let i = 0; i < count - 1; i++) {
    codes.push(generateAlternativeCode(email, i));
  }
  
  return codes;
};

// Ejemplo de uso en una función auxiliar
export const processBatchEmails = (emails: string[]): Array<{email: string, code: string}> => {
  return emails.map(email => ({
    email,
    code: generateCodeFromEmail(email)
  }));
};
