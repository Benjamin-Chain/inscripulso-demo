const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const { tienePension } = require('./pension');
const { leerHogar } = require('./hogar');
const { leerHermanosCentro } = require('./hermanosCentro');
const { textoRazones } = require('./estrato');

/**
 * Formats a date to DD/MM/YYYY
 */
function formatDate(date) {
  if (!date) return 'N/A';
  const d = new Date(date);
  if (isNaN(d.getTime())) return 'N/A';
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
  return 'N/A';
}

/**
 * Safely get value or return N/A
 */
function getValue(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return value;
}

/**
 * Generates a PDF for a single inscripto
 */
function generateInscriptoPDF(inscripto, outputPath) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const writeStream = fs.createWriteStream(outputPath);
      
      doc.pipe(writeStream);

      // Logo
      const logoPath = path.join(__dirname, '../assets/logo.png');
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, 50, 45, { width: 80 });
      }

      // Header
      doc.font('Helvetica-Bold')
         .fontSize(18)
         .text('Centro Educativo Demo', 150, 50)
         .fontSize(14)
         .text('Formulario de Inscripción', 150, 75);

      doc.font('Helvetica')
         .fontSize(10)
         .text(`Número de Inscripción: ${inscripto.numeroInscripcion || 'N/A'}`, 150, 95)
         .text(`Fecha: ${formatDate(inscripto.fechaInscripcion)}`, 150, 110)
         .text(`Estado: ${inscripto.estado ? inscripto.estado.toUpperCase() : 'N/A'}`, 150, 125);

      let y = 170;

      // Section 1: Personal Data
      doc.font('Helvetica-Bold').fontSize(12).text('1. DATOS PERSONALES DEL ESTUDIANTE', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Primer Nombre: ${getValue(inscripto.nombre1)}`, 60, y);
      y += 15;
      doc.text(`Segundo Nombre: ${getValue(inscripto.nombre2)}`, 60, y);
      y += 15;
      doc.text(`Primer Apellido: ${getValue(inscripto.apellido1)}`, 60, y);
      y += 15;
      doc.text(`Segundo Apellido: ${getValue(inscripto.apellido2)}`, 60, y);
      y += 15;
      doc.text(`Fecha de Nacimiento: ${formatDate(inscripto.fechaNacimiento)}`, 60, y);
      y += 15;
      if (inscripto.condicionalEdadAutorizado) {
        doc.text(`🔒 Condicional Edad Autorizado: ${formatBoolean(inscripto.condicionalEdadAutorizado)}`, 60, y);
        y += 15;
      }
      doc.text(`Sexo: ${getValue(inscripto.sexo)}`, 60, y);
      y += 15;
      doc.text(`Cédula de Identidad: ${getValue(inscripto.ci)}`, 60, y);
      y += 25;

      // Section 2: Address and Contact
      doc.font('Helvetica-Bold').fontSize(12).text('2. DOMICILIO Y CONTACTO', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Domicilio: ${getValue(inscripto.domicilio)}`, 60, y);
      y += 15;
      doc.text(`Barrio: ${getValue(inscripto.barrio)}`, 60, y);
      y += 15;
      if (inscripto.barrioAclarar) {
        doc.text(`Aclaración de Barrio: ${inscripto.barrioAclarar}`, 60, y);
        y += 15;
      }
      doc.text(`¿Está fuera de zona?: ${getValue(inscripto.zonaTolerancia)}`, 60, y);
      y += 15;
      if (inscripto.fueraDeZonaAutorizado) {
        doc.text(`🔒 Fuera de Zona Autorizado: ${formatBoolean(inscripto.fueraDeZonaAutorizado)}`, 60, y);
        y += 15;
      }
      doc.text(`Teléfono Fijo: ${getValue(inscripto.telFijo)}`, 60, y);
      y += 15;
      doc.text(`Celular de referencia: ${getValue(inscripto.cel1)}`, 60, y);
      y += 15;
      doc.text(`Celular estudiante/otro: ${getValue(inscripto.cel2)}`, 60, y);
      y += 15;
      doc.text(`Otro celular: ${getValue(inscripto.cel3)}`, 60, y);
      y += 15;
      doc.text(`Persona que inscribe: ${getValue(inscripto.inscriptor)}`, 60, y);
      y += 15;
      doc.text(`Parentesco: ${getValue(inscripto.parentesco)}`, 60, y);
      y += 25;

      // Check if we need a new page
      if (y > 700) {
        doc.addPage();
        y = 50;
      }

      // Section 3: Educational Background
      doc.font('Helvetica-Bold').fontSize(12).text('3. TRAYECTORIA EDUCATIVA', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`¿Concurrió a Ed. Inicial en 2024?: ${getValue(inscripto.escuelaAnioActual)}`, 60, y);
      y += 15;
      doc.text(`¿Centro de tiempo completo/extendido?: ${getValue(inscripto.escuelaAnioActualExtendido)}`, 60, y);
      y += 15;
      // Pregunta discontinuada: solo se imprime si el registro la tiene cargada
      if (inscripto.escuelaUltimo) {
        doc.text(`Lo último que cursó: ${getValue(inscripto.escuelaUltimo)}`, 60, y);
        y += 15;
      }
      doc.text(`Último centro de estudios: ${getValue(inscripto.ultimoCentro)}`, 60, y);
      y += 15;
      if (inscripto.ultimoCentroAclarar) {
        doc.text(`Aclaración: ${inscripto.ultimoCentroAclarar}`, 60, y);
        y += 15;
      }
      doc.text(`Tipo de centro: ${getValue(inscripto.escuelaP)}`, 60, y);
      y += 15;
      doc.text(`¿Necesidades educativas especiales?: ${getValue(inscripto.necesidadesEducativas)}`, 60, y);
      y += 15;
      if (inscripto.necesidadesEducativasAclarar) {
        doc.text(`Observaciones: ${inscripto.necesidadesEducativasAclarar}`, 60, y);
        y += 15;
      }
      
      // Other centers
      doc.font('Helvetica-Bold').fontSize(10).text('Otros centros a los que concurrió:', 60, y);
      y += 15;
      doc.font('Helvetica');
      doc.text(`Centro CAIF: ${formatBoolean(inscripto.caif)}`, 70, y);
      if (inscripto.caif) {
        doc.text(` (${getValue(inscripto.caifInicio)} - ${getValue(inscripto.caifFin)})`, 200, y);
      }
      y += 15;
      doc.text(`Club de niños: ${formatBoolean(inscripto.clubNinos)}`, 70, y);
      if (inscripto.clubNinos) {
        doc.text(` (${getValue(inscripto.clubNinosInicio)} - ${getValue(inscripto.clubNinosFin)})`, 200, y);
      }
      y += 15;
      doc.text(`Club deportivo: ${formatBoolean(inscripto.clubDeportivo)}`, 70, y);
      if (inscripto.clubDeportivo) {
        doc.text(` (${getValue(inscripto.clubDeportivoInicio)} - ${getValue(inscripto.clubDeportivoFin)})`, 200, y);
      }
      y += 15;
      doc.text(`Centro educativo recreativo: ${formatBoolean(inscripto.centroEducativoRecreativo)}`, 70, y);
      if (inscripto.centroEducativoRecreativo) {
        doc.text(` (${getValue(inscripto.centroEducativoRecreativoInicio)} - ${getValue(inscripto.centroEducativoRecreativoFin)})`, 200, y);
      }
      y += 25;

      // Check if we need a new page
      if (y > 650) {
        doc.addPage();
        y = 50;
      }

      // Section 4: Household Composition
      doc.font('Helvetica-Bold').fontSize(12).text('4. COMPOSICIÓN Y SITUACIÓN DEL HOGAR', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`¿Monoparental?: ${getValue(inscripto.monoparental)}`, 60, y);
      y += 15;
      doc.font('Helvetica-Bold').text('Integrantes del hogar:', 60, y);
      y += 15;
      doc.font('Helvetica');
      doc.text(`Madre: ${formatBoolean(inscripto.madre)}`, 70, y);
      y += 15;
      doc.text(`Padre: ${formatBoolean(inscripto.padre)}`, 70, y);
      y += 15;
      doc.text(`Madrastra: ${formatBoolean(inscripto.madrastra)}`, 70, y);
      y += 15;
      doc.text(`Padrastro: ${formatBoolean(inscripto.padrastro)}`, 70, y);
      y += 15;
      const hogar = leerHogar(inscripto);
      doc.text(`Abuelos: ${getValue(hogar.abuelos)}`, 70, y);
      y += 15;
      doc.text(`Abuelas: ${getValue(hogar.abuelas)}`, 70, y);
      y += 15;
      doc.text(`Hermanos: ${getValue(hogar.hermanos)}`, 70, y);
      y += 15;
      doc.text(`Hermanas: ${getValue(hogar.hermanas)}`, 70, y);
      y += 15;
      doc.text(`Otros adultos: ${getValue(hogar.otrosAdultos)}`, 70, y);
      y += 15;
      doc.text(`Otros menores: ${getValue(hogar.otrosMenores)}`, 70, y);
      y += 15;
      if (hogar.aclaraciones) {
        doc.text(`Aclaraciones: ${hogar.aclaraciones}`, 60, y);
        y += 15;
      }
      if (inscripto.discapacidad) {
        doc.text(`Personas con discapacidad: ${inscripto.discapacidad}`, 60, y);
        y += 15;
      }
      doc.text(`Cantidad de menores en el hogar: ${getValue(hogar.menores)}`, 60, y);
      y += 15;
      doc.text(`Total de integrantes del hogar: ${getValue(inscripto.totalIntegrantesHogar)}`, 60, y);
      y += 25;

      // Check if we need a new page
      if (y > 650) {
        doc.addPage();
        y = 50;
      }

      // Section 5: Income and Benefits
      doc.font('Helvetica-Bold').fontSize(12).text('5. INGRESOS Y BENEFICIOS', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Ingresos totales del hogar: ${getValue(inscripto.ingresos)}`, 60, y);
      y += 15;
      doc.text(`Monto aclarado: ${getValue(inscripto.ingresosAclarar)}`, 60, y);
      y += 15;
      if (inscripto.ingresosJustificacion) {
        doc.text(`Justificación del monto: ${inscripto.ingresosJustificacion}`, 60, y, { width: 480 });
        y += doc.heightOfString(`Justificación del monto: ${inscripto.ingresosJustificacion}`, { width: 480 }) + 5;
      }
      doc.text(`Pensión: ${getValue(tienePension(inscripto))}`, 60, y);
      y += 15;
      doc.text(`Tarjeta Uruguay Social (MIDES): ${getValue(inscripto.tarjetaUruguaySocial)}`, 60, y);
      y += 15;
      doc.text(`Asignación Familiar: ${getValue(inscripto.asignacionFamiliar)}`, 60, y);
      y += 25;

      // Section 6: Housing, Work and Assets
      doc.font('Helvetica-Bold').fontSize(12).text('6. VIVIENDA, TRABAJO Y BIENES', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Tipo de trabajo del responsable: ${getValue(inscripto.trabajo)}`, 60, y);
      y += 15;
      doc.text(`Vivienda: ${getValue(inscripto.vivienda)}`, 60, y);
      y += 15;
      if (inscripto.viviendaAclarar) {
        doc.text(`Aclaración: ${inscripto.viviendaAclarar}`, 60, y);
        y += 15;
      }
      if (inscripto.gastoVivienda) {
        doc.text(`Gasto mensual de la vivienda: $${inscripto.gastoVivienda}`, 60, y);
        y += 15;
      }
      doc.text(`Vehículo: ${getValue(inscripto.vehiculo)}`, 60, y);
      y += 15;
      if (inscripto.vehiculoTipo) {
        doc.text(`Tipo: ${inscripto.vehiculoTipo}`, 70, y);
        y += 15;
      }
      if (inscripto.vehiculoMarca) {
        doc.text(`Marca: ${inscripto.vehiculoMarca}`, 70, y);
        y += 15;
      }
      if (inscripto.vehiculoModelo) {
        doc.text(`Modelo: ${inscripto.vehiculoModelo}`, 70, y);
        y += 15;
      }
      if (inscripto.vehiculoAnio) {
        doc.text(`Año: ${inscripto.vehiculoAnio}`, 70, y);
        y += 15;
      }
      if (inscripto.vehiculoAclaraciones) {
        doc.text(`Aclaraciones: ${inscripto.vehiculoAclaraciones}`, 70, y);
        y += 15;
      }
      y += 15;

      // Check if we need a new page
      if (y > 650) {
        doc.addPage();
        y = 50;
      }

      // Section 7: Educational Level
      doc.font('Helvetica-Bold').fontSize(12).text('7. NIVEL EDUCATIVO DE LOS RESPONSABLES', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Nivel educativo de la madre: ${getValue(inscripto.nivelEducativoMadre)}`, 60, y);
      y += 15;
      doc.text(`Nivel educativo del padre: ${getValue(inscripto.nivelEducativoPadre)}`, 60, y);
      y += 15;
      if (inscripto.otroResponsable) {
        doc.text(`Otro responsable: ${inscripto.otroResponsable}`, 60, y);
        y += 15;
        if (inscripto.otroResponsableQuien) {
          doc.text(`Quién: ${inscripto.otroResponsableQuien}`, 70, y);
          y += 15;
        }
        if (inscripto.otroResponsableNivel) {
          doc.text(`Nivel educativo: ${inscripto.otroResponsableNivel}`, 70, y);
          y += 15;
        }
      }
      y += 15;

      // Section 8: Motivations and Expectations
      doc.font('Helvetica-Bold').fontSize(12).text('8. MOTIVACIONES Y EXPECTATIVAS', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.font('Helvetica-Bold').text('Razones para elegir la institución:', 60, y);
      y += 15;
      doc.font('Helvetica');
      doc.text(`Propuesta educativa: ${(Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('propuestaEducativa')) ? 'SÍ' : 'NO'}`, 70, y);
      y += 15;
      doc.text(`Extensión horaria: ${(Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('extensionHoraria')) ? 'SÍ' : 'NO'}`, 70, y);
      y += 15;
      doc.text(`Cercanía: ${(Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('cercania')) ? 'SÍ' : 'NO'}`, 70, y);
      y += 15;
      doc.text(`Seguridad: ${(Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('seguridad')) ? 'SÍ' : 'NO'}`, 70, y);
      y += 15;
      doc.text(`Otra razón: ${(Array.isArray(inscripto.razonElegirInstitucion) && inscripto.razonElegirInstitucion.includes('otra')) ? 'SÍ' : 'NO'}`, 70, y);
      y += 15;
      if (inscripto.otraRazonAclarar) {
        doc.text(`Aclaración: ${inscripto.otraRazonAclarar}`, 70, y);
        y += 15;
      }
      doc.text(`Cómo se sintió en el jardín: ${getValue(inscripto.sentimientoJardin)}`, 60, y);
      y += 15;
      doc.text(`Qué le gusta del jardín: ${getValue(inscripto.gustaDelJardin)}`, 60, y);
      // Preguntas discontinuadas: solo se imprimen si el registro las tiene cargadas
      if (inscripto.ultimoAnioCentroEstudios) {
        y += 15;
        doc.text(`Cómo se sintió el último año: ${getValue(inscripto.ultimoAnioCentroEstudios)}`, 60, y);
      }
      if (inscripto.trabajoFuturo || inscripto.trabajoFuturoTipo) {
        y += 15;
        doc.text(`¿En qué le gustaría trabajar?: ${getValue(inscripto.trabajoFuturo)}`, 60, y);
        y += 15;
        doc.text(`Tipo de trabajo: ${getValue(inscripto.trabajoFuturoTipo)}`, 60, y);
      }
      y += 25;

      // Check if we need a new page
      if (y > 650) {
        doc.addPage();
        y = 50;
      }

      // Section 9: Siblings Enrolling (Optional)
      const hasHermanosInscriben = (inscripto.hermanosInscriben && inscripto.hermanosInscriben.length > 0) || 
                                    (inscripto.cantidadHermanosInscriben && inscripto.cantidadHermanosInscriben !== '0');
      
      if (hasHermanosInscriben) {
        doc.font('Helvetica-Bold').fontSize(12).text('9. HERMANOS QUE SE INSCRIBEN ESTE AÑO', 50, y);
        y += 20;
        doc.font('Helvetica').fontSize(10);
        
        const cantidad = inscripto.hermanosInscriben?.length || inscripto.cantidadHermanosInscriben || 0;
        doc.text(`Cantidad: ${cantidad}`, 60, y);
        y += 15;
        
        // Use hermanosInscriben array if available, otherwise fall back to individual fields
        if (inscripto.hermanosInscriben && inscripto.hermanosInscriben.length > 0) {
          inscripto.hermanosInscriben.forEach((hermano, index) => {
            const hermanoText = `Hermano ${index + 1}: ${hermano.nombre || ''} (${hermano.sexo || ''})${hermano.nivel ? ` - Nivel: ${hermano.nivel}` : ''} - CI: ${hermano.ci || ''}`;
            doc.text(hermanoText, 70, y);
            y += 15;
            if (hermano.sentimientoJardin) {
              doc.text(`Cómo se sintió en el jardín: ${hermano.sentimientoJardin}`, 80, y);
              y += 15;
            }
            if (hermano.gustaDelJardin) {
              doc.text(`Qué le gusta del jardín: ${hermano.gustaDelJardin}`, 80, y);
              y += 15;
            }
          });
        } else {
          // Fall back to old format
          if (inscripto.hermano1Nombre) {
            doc.text(`Hermano 1: ${inscripto.hermano1Nombre} - ${getValue(inscripto.hermano1Nivel)} - CI: ${getValue(inscripto.hermano1Cedula)}`, 70, y);
            y += 15;
          }
          if (inscripto.hermano2Nombre) {
            doc.text(`Hermano 2: ${inscripto.hermano2Nombre} - ${getValue(inscripto.hermano2Nivel)} - CI: ${getValue(inscripto.hermano2Cedula)}`, 70, y);
            y += 15;
          }
          if (inscripto.hermano3Nombre) {
            doc.text(`Hermano 3: ${inscripto.hermano3Nombre} - ${getValue(inscripto.hermano3Nivel)} - CI: ${getValue(inscripto.hermano3Cedula)}`, 70, y);
            y += 15;
          }
        }
        y += 15;
      }

      // Section 10: Siblings in Centro (Optional)
      const hermanosCentro = leerHermanosCentro(inscripto);
      if (hermanosCentro.tiene === 'Sí' || hermanosCentro.hermanos.length > 0) {
        doc.font('Helvetica-Bold').fontSize(12).text('10. HERMANOS EN CENTRO', 50, y);
        y += 20;
        doc.font('Helvetica').fontSize(10);
        doc.text(`Tiene hermano en Primaria del centro: SÍ`, 60, y);
        y += 15;
        hermanosCentro.hermanos.forEach((hermano, index) => {
          const nombre = [hermano.nombre, hermano.apellido].filter(Boolean).join(' ');
          const detalle = [
            hermano.nivel && `Nivel: ${hermano.nivel}`,
            hermano.grupo && `Grupo: ${hermano.grupo}`,
            hermano.ingreso && `Forma de ingreso: ${hermano.ingreso}`
          ].filter(Boolean).join(' - ');
          doc.text(`Hermano ${index + 1}: ${nombre || 'N/A'}${detalle ? ` - ${detalle}` : ''}`, 70, y);
          y += 15;
        });
        y += 15;
      }

      // Section 11: Observations and Officer
      doc.font('Helvetica-Bold').fontSize(12).text('11. OBSERVACIONES Y VOLUNTARIO/A', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Voluntario/a que inscribe: ${getValue(inscripto.funcionario)}`, 60, y);
      y += 15;
      if (inscripto.observaciones) {
        doc.text(`Observaciones: ${inscripto.observaciones}`, 60, y, { width: 480 });
        y += 30;
      }

      // Socioeconomic stratification and conditionality
      if (y > 650) {
        doc.addPage();
        y = 50;
      }
      
      doc.font('Helvetica-Bold').fontSize(12).text('ESTRATIFICACIÓN Y CONDICIONALIDAD', 50, y);
      y += 20;
      doc.font('Helvetica').fontSize(10);
      doc.text(`Estrato Socioeconómico: ${getValue(inscripto.estratoSocioeconomico).toUpperCase()}`, 60, y);
      y += 15;
      doc.text(`Estado Condicional: ${formatBoolean(inscripto.estadoCondicional)}`, 60, y);
      y += 15;
      
      if (inscripto.razonesCondicional && inscripto.razonesCondicional.length > 0) {
        const razonesTexto = textoRazones(inscripto.razonesCondicional);
        doc.text(`Razones: ${razonesTexto}`, 60, y, { width: 480 });
        y += 20;
      }

      // Add footer text at the end
      doc.fontSize(8)
         .font('Helvetica')
         .text('Centro Educativo Demo - Sistema de Inscripciones', 50, 780, { align: 'center', width: 495 });

      doc.end();

      writeStream.on('finish', () => {
        resolve(outputPath);
      });

      writeStream.on('error', (error) => {
        reject(error);
      });

    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generateInscriptoPDF
};


