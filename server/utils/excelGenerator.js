const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { tienePension } = require('./pension');
const { leerHogar } = require('./hogar');
const { leerHermanosCentro, apilar } = require('./hermanosCentro');
const { textoRazones } = require('./estrato');

/**
 * Formats a date to DD/MM/YYYY
 */
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Formats a boolean value to SI/NO
 */
function formatBoolean(value) {
  if (value === true) return 'SÍ';
  if (value === false) return 'NO';
  return '';
}

/**
 * Safely get value or return empty string
 */
function getValue(value) {
  if (value === null || value === undefined || value === '') return '';
  return value;
}

/**
 * Generates an Excel file with all inscriptos
 */
function generateInscriptosExcel(inscriptos, outputPath) {
  return new Promise((resolve, reject) => {
    try {
      // Create a new workbook
      const workbook = XLSX.utils.book_new();

      // Define all columns (ALL fields from the database)
      const columns = [
        'Número Inscripción',
        'Estado',
        'Fecha Inscripción',
        
        // Section 1: Personal Data
        'Primer Nombre',
        'Segundo Nombre',
        'Primer Apellido',
        'Segundo Apellido',
        'Fecha Nacimiento',
        'Condicional Edad Autorizado',
        'Sexo',
        'CI',
        
        // Section 2: Address and Contact
        'Domicilio',
        'Barrio',
        'Barrio Aclaración',
        'Fuera de Zona',
        'Fuera de Zona Autorizado',
        'Tel. Fijo',
        'Celular 1',
        'Celular 2',
        'Celular 3',
        'Persona que Inscribe',
        'Parentesco',
        
        // Section 3: Educational Background
        'Ed. Inicial 2024',
        'Centro Extendido',
        'Último que Cursó',
        'Último Centro',
        'Último Centro Aclaración',
        'Tipo Centro (Público/Privado)',
        'Necesidades Educativas',
        'Necesidades Educativas Aclaración',
        
        // Section 3: Other Centers
        'Centro CAIF',
        'CAIF Inicio',
        'CAIF Fin',
        'Club de Niños',
        'Club Niños Inicio',
        'Club Niños Fin',
        'Club Deportivo',
        'Club Deportivo Inicio',
        'Club Deportivo Fin',
        'Centro Educativo Recreativo',
        'Centro Educativo Recreativo Inicio',
        'Centro Educativo Recreativo Fin',
        
        // Section 4: Household Composition
        'Monoparental',
        'Madre',
        'Padre',
        'Madrastra',
        'Padrastro',
        'Abuelos',
        'Abuelas',
        'Hermanos',
        'Hermanas',
        'Otros Adultos',
        'Otros Menores',
        'Aclaraciones Hogar',
        'Personas con Discapacidad',
        'Cantidad Menores',
        'Total Integrantes',
        
        // Section 5: Income and Benefits
        'Ingresos Totales',
        'Monto Ingresos',
        'Justificación del Monto',
        'Pensión',
        'Tarjeta Uruguay Social',
        'Asignación Familiar',
        
        // Section 6: Housing, Work and Assets
        'Tipo de Trabajo',
        'Vivienda',
        'Vivienda Aclaración',
        'Gasto Mensual Vivienda',
        'Vehículo',
        'Vehículo Otro Aclaración',
        'Auto Marca',
        'Auto Modelo',
        'Auto Año',
        'Auto Marca Otro Aclaración',
        'Moto Marca',
        'Moto Modelo',
        'Moto Año',
        'Moto Marca Otro Aclaración',
        
        // Section 7: Educational Level
        'Nivel Educativo Madre',
        'Nivel Educativo Padre',
        'Otro Responsable',
        'Otro Responsable Quién',
        'Otro Responsable Nivel',
        
        // Section 8: Motivations and Expectations
        'Propuesta Educativa',
        'Extensión Horaria',
        'Cercanía',
        'Seguridad',
        'Otra Razón',
        'Otra Razón Aclaración',
        'Último Año Centro Estudios',
        'Trabajo Futuro',
        'Trabajo Futuro Tipo',
        'Cómo se sintió en el Jardín',
        'Qué le gusta del Jardín',
        
        // Section 9: Siblings Enrolling
        'Cantidad Hermanos Inscriben',
        'Hermanos Que Inscriben (Detalle)',
        'Hermano 1 Nombre',
        'Hermano 1 Sexo',
        'Hermano 1 Nivel',
        'Hermano 1 CI',
        'Hermano 2 Nombre',
        'Hermano 2 Sexo',
        'Hermano 2 Nivel',
        'Hermano 2 CI',
        'Hermano 3 Nombre',
        'Hermano 3 Sexo',
        'Hermano 3 Nivel',
        'Hermano 3 CI',
        
        // Section 10: Siblings in Centro
        'Hermano en el centro Primaria',
        'Hermano Centro Nombre',
        'Hermano Centro Apellido',
        'Hermano Centro Nivel',
        'Hermano Centro Grupo',
        'Hermano Centro Forma de Ingreso',

        // Section 11: Observations and Officer
        'Funcionario',
        'Observaciones',
        
        // Socioeconomic stratification and conditionality
        'Estrato Socioeconómico',
        'Estado Condicional',
        'Razones Condicional',
        
        // Metadata
        'Creado Por (ID)',
        'Fecha Creación',
        'Fecha Actualización'
      ];

      // Map inscriptos to rows
      const rows = inscriptos.map(inscripto => {
        const hogar = leerHogar(inscripto);
        const hermanosCentro = leerHermanosCentro(inscripto);
        return [
          getValue(inscripto.numeroInscripcion),
          getValue(inscripto.estado).toUpperCase(),
          formatDate(inscripto.fechaInscripcion),
          
          // Section 1
          getValue(inscripto.nombre1),
          getValue(inscripto.nombre2),
          getValue(inscripto.apellido1),
          getValue(inscripto.apellido2),
          formatDate(inscripto.fechaNacimiento),
          formatBoolean(inscripto.condicionalEdadAutorizado),
          getValue(inscripto.sexo),
          getValue(inscripto.ci),
          
          // Section 2
          getValue(inscripto.domicilio),
          getValue(inscripto.barrio),
          getValue(inscripto.barrioAclarar),
          getValue(inscripto.zonaTolerancia),
          formatBoolean(inscripto.fueraDeZonaAutorizado),
          getValue(inscripto.telFijo),
          getValue(inscripto.cel1),
          getValue(inscripto.cel2),
          getValue(inscripto.cel3),
          getValue(inscripto.inscriptor),
          getValue(inscripto.parentesco),
          
          // Section 3
          getValue(inscripto.escuelaAnioActual),
          getValue(inscripto.escuelaAnioActualExtendido),
          getValue(inscripto.escuelaUltimo),
          getValue(inscripto.ultimoCentro),
          getValue(inscripto.ultimoCentroAclarar),
          getValue(inscripto.escuelaP),
          getValue(inscripto.necesidadesEducativas),
          getValue(inscripto.necesidadesEducativasAclarar),
          
          // Other centers
          formatBoolean(inscripto.caif),
          getValue(inscripto.caifInicio),
          getValue(inscripto.caifFin),
          formatBoolean(inscripto.clubNinos),
          getValue(inscripto.clubNinosInicio),
          getValue(inscripto.clubNinosFin),
          formatBoolean(inscripto.clubDeportivo),
          getValue(inscripto.clubDeportivoInicio),
          getValue(inscripto.clubDeportivoFin),
          formatBoolean(inscripto.centroEducativoRecreativo),
          getValue(inscripto.centroEducativoRecreativoInicio),
          getValue(inscripto.centroEducativoRecreativoFin),
          
          // Section 4
          getValue(inscripto.monoparental),
          formatBoolean(inscripto.madre),
          formatBoolean(inscripto.padre),
          formatBoolean(inscripto.madrastra),
          formatBoolean(inscripto.padrastro),
          getValue(hogar.abuelos),
          getValue(hogar.abuelas),
          getValue(hogar.hermanos),
          getValue(hogar.hermanas),
          getValue(hogar.otrosAdultos),
          getValue(hogar.otrosMenores),
          getValue(hogar.aclaraciones),
          getValue(inscripto.discapacidad),
          getValue(hogar.menores),
          getValue(inscripto.totalIntegrantesHogar),
          
          // Section 5
          getValue(inscripto.ingresos),
          getValue(inscripto.ingresosAclarar),
          getValue(inscripto.ingresosJustificacion),
          getValue(tienePension(inscripto)),
          getValue(inscripto.tarjetaUruguaySocial),
          getValue(inscripto.asignacionFamiliar),
          
          // Section 6
          getValue(inscripto.trabajo),
          getValue(inscripto.vivienda),
          getValue(inscripto.viviendaAclarar),
          getValue(inscripto.gastoVivienda),
          getValue(inscripto.vehiculo),
          getValue(inscripto.vehiculoOtroAclarar),
          getValue(inscripto.vehiculoMarca),
          getValue(inscripto.vehiculoModelo),
          getValue(inscripto.vehiculoAnio),
          getValue(inscripto.vehiculoAclaraciones),
          getValue(inscripto.motoMarca),
          getValue(inscripto.motoModelo),
          getValue(inscripto.motoAnio),
          getValue(inscripto.motoAclaraciones),
          
          // Section 7
          getValue(inscripto.nivelEducativoMadre),
          getValue(inscripto.nivelEducativoPadre),
          getValue(inscripto.otroResponsable),
          getValue(inscripto.otroResponsableQuien),
          getValue(inscripto.otroResponsableNivel),
          
          // Section 8 - Motivations (check if each option is in the razonElegirInstitucion array)
          Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('propuestaEducativa') ? 'SÍ' : 'NO',
          Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('extensionHoraria') ? 'SÍ' : 'NO',
          Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('cercania') ? 'SÍ' : 'NO',
          Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('seguridad') ? 'SÍ' : 'NO',
          Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('otra') ? 'SÍ' : 'NO',
          getValue(inscripto.razonElegirInstitucionOtra),
          getValue(inscripto.ultimoAnioCentroEstudios),
          getValue(inscripto.trabajoFuturo),
          getValue(inscripto.trabajoFuturoTipo),
          getValue(inscripto.sentimientoJardin),
          getValue(inscripto.gustaDelJardin),
          
          // Section 9
          getValue(inscripto.cantidadHermanosInscriben || inscripto.hermanosInscriben?.length || 0),
          // Format hermanosInscriben array as detailed text
          inscripto.hermanosInscriben && inscripto.hermanosInscriben.length > 0
            ? inscripto.hermanosInscriben.map(h => `${h.nombre || ''} (${h.sexo || ''}, Nivel: ${h.nivel || ''}, CI: ${h.ci || ''}${h.sentimientoJardin ? `, Cómo se sintió en el jardín: ${h.sentimientoJardin}` : ''}${h.gustaDelJardin ? `, Qué le gusta del jardín: ${h.gustaDelJardin}` : ''})`).join('; ')
            : '',
          getValue(inscripto.hermanosInscriben?.[0]?.nombre || inscripto.hermano1Nombre),
          getValue(inscripto.hermanosInscriben?.[0]?.sexo || ''),
          getValue(inscripto.hermanosInscriben?.[0]?.nivel || inscripto.hermano1Nivel),
          getValue(inscripto.hermanosInscriben?.[0]?.ci || inscripto.hermano1Cedula),
          getValue(inscripto.hermanosInscriben?.[1]?.nombre || inscripto.hermano2Nombre),
          getValue(inscripto.hermanosInscriben?.[1]?.sexo || ''),
          getValue(inscripto.hermanosInscriben?.[1]?.nivel || inscripto.hermano2Nivel),
          getValue(inscripto.hermanosInscriben?.[1]?.ci || inscripto.hermano2Cedula),
          getValue(inscripto.hermanosInscriben?.[2]?.nombre || inscripto.hermano3Nombre),
          getValue(inscripto.hermanosInscriben?.[2]?.sexo || ''),
          getValue(inscripto.hermanosInscriben?.[2]?.nivel || inscripto.hermano3Nivel),
          getValue(inscripto.hermanosInscriben?.[2]?.ci || inscripto.hermano3Cedula),
          
          // Section 10
          // Todos los hermanos, uno por línea dentro de cada celda
          getValue(hermanosCentro.tiene),
          apilar(hermanosCentro.hermanos, 'nombre'),
          apilar(hermanosCentro.hermanos, 'apellido'),
          apilar(hermanosCentro.hermanos, 'nivel'),
          apilar(hermanosCentro.hermanos, 'grupo'),
          apilar(hermanosCentro.hermanos, 'ingreso'),

          // Section 11
          getValue(inscripto.funcionario),
          getValue(inscripto.observaciones),
          
          // Socioeconomic stratification and conditionality
          getValue(inscripto.estratoSocioeconomico),
          formatBoolean(inscripto.estadoCondicional),
          textoRazones(inscripto.razonesCondicional),
          
          // Metadata
          getValue(inscripto.createdBy),
          formatDate(inscripto.createdAt),
          formatDate(inscripto.updatedAt)
        ];
      });

      // Combine columns and rows
      const data = [columns, ...rows];

      // Create worksheet
      const worksheet = XLSX.utils.aoa_to_sheet(data);

      // Set column widths for better readability
      const colWidths = columns.map(() => ({ wch: 15 }));
      worksheet['!cols'] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Inscriptos');

      // Write to file
      XLSX.writeFile(workbook, outputPath);

      resolve(outputPath);

    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generateInscriptosExcel
};



