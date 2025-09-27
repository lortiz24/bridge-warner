/**
 * Script de prueba para el sistema de asignación automática de códigos
 * 
 * Este script simula el comportamiento del sistema sin necesidad de Firebase
 * Útil para testing y desarrollo local
 */

import { codeGeneratorService } from '../src/services/codeGenerator';
import { logger } from '../src/services/logger';

interface TestAttendee {
  _id: string;
  email: string;
  names?: string;
  hasCode: boolean;
}

// Datos de prueba
const testAttendees: TestAttendee[] = [
  {
    _id: 'test_001',
    email: 'usuario1@ejemplo.com',
    names: 'Usuario Uno',
    hasCode: false,
  },
  {
    _id: 'test_002',
    email: 'usuario2@ejemplo.com',
    names: 'Usuario Dos',
    hasCode: false,
  },
  {
    _id: 'test_003',
    email: 'usuario3@ejemplo.com',
    names: 'Usuario Tres',
    hasCode: false,
  },
  {
    _id: 'test_004',
    email: 'usuario1@ejemplo.com', // Email duplicado para probar consistencia
    names: 'Usuario Uno Duplicado',
    hasCode: false,
  },
];

async function testCodeGeneration(): Promise<void> {
  console.log('🧪 Iniciando pruebas de generación de códigos...');
  console.log('=' .repeat(50));

  // Probar generación de códigos
  console.log('\n📋 Probando generación de códigos:');
  
  for (const attendee of testAttendees) {
    try {
      const codigo = codeGeneratorService.generateCodeFromEmail(attendee.email);
      
      console.log(`✅ ${attendee.email} → ${codigo}`);
      
      // Verificar que el código sea válido
      const isValid = codeGeneratorService.validateCode(codigo);
      if (!isValid) {
        console.log(`❌ Código inválido generado para ${attendee.email}: ${codigo}`);
      }
      
    } catch (error) {
      console.log(`❌ Error generando código para ${attendee.email}:`, error);
    }
  }

  // Probar consistencia
  console.log('\n🔄 Probando consistencia de códigos:');
  const testEmail = 'consistencia@ejemplo.com';
  
  const codigo1 = codeGeneratorService.generateCodeFromEmail(testEmail);
  const codigo2 = codeGeneratorService.generateCodeFromEmail(testEmail);
  
  if (codigo1 === codigo2) {
    console.log(`✅ Consistencia verificada: ${testEmail} → ${codigo1}`);
  } else {
    console.log(`❌ Error de consistencia: ${codigo1} ≠ ${codigo2}`);
  }

  // Probar validación
  console.log('\n✔️ Probando validación de códigos:');
  const validCodes = ['123456', '999999', '100000'];
  const invalidCodes = ['12345', '1234567', 'abc123', '12345a', ''];

  validCodes.forEach(codigo => {
    const isValid = codeGeneratorService.validateCode(codigo);
    console.log(`${isValid ? '✅' : '❌'} ${codigo} → ${isValid ? 'Válido' : 'Inválido'}`);
  });

  invalidCodes.forEach(codigo => {
    const isValid = codeGeneratorService.validateCode(codigo);
    console.log(`${isValid ? '✅' : '❌'} "${codigo}" → ${isValid ? 'Válido' : 'Inválido'}`);
  });

  // Estadísticas
  console.log('\n📊 Estadísticas de códigos:');
  const stats = codeGeneratorService.getCodeStats();
  console.log(`   Rango: ${stats.minCode} - ${stats.maxCode}`);
  console.log(`   Total posible: ${stats.totalPossible.toLocaleString()}`);
}

async function testEmailVariations(): Promise<void> {
  console.log('\n🔤 Probando variaciones de email:');
  
  const emailVariations = [
    'test@example.com',
    'TEST@EXAMPLE.COM',
    ' test@example.com ',
    'Test@Example.Com',
    'test+tag@example.com',
    'test.user@example.com',
  ];

  const results = new Map<string, string>();

  for (const email of emailVariations) {
    const codigo = codeGeneratorService.generateCodeFromEmail(email);
    results.set(email, codigo);
    console.log(`   ${email} → ${codigo}`);
  }

  // Verificar que todas las variaciones del mismo email generen el mismo código
  const baseEmail = 'test@example.com';
  const baseCode = results.get(baseEmail);
  
  console.log('\n🔄 Verificando normalización de emails:');
  emailVariations.forEach(email => {
    const codigo = results.get(email);
    const isConsistent = codigo === baseCode;
    console.log(`   ${isConsistent ? '✅' : '❌'} ${email} → ${codigo}`);
  });
}

async function main(): Promise<void> {
  try {
    console.log('🚀 Iniciando pruebas del sistema de códigos Warner');
    console.log('=' .repeat(60));

    await testCodeGeneration();
    await testEmailVariations();

    console.log('\n' + '=' .repeat(60));
    console.log('✅ Todas las pruebas completadas');
    console.log('💡 Para probar con Firebase real, ejecuta: npm run dev');

  } catch (error) {
    console.error('❌ Error en las pruebas:', error);
    process.exit(1);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

export { testCodeGeneration, testEmailVariations };
