/*
  Script: Import 2024 SQL dump (inscriptosc.sql) into MongoDB Inscripto collection
  Usage:
    node server/migrations/import-2024-sql-to-mongo.js "C:\\Users\\Admin\\Downloads\\inscriptosc.sql"
*/

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Inscripto = require('../models/Inscripto');
const User = require('../models/User');

function toBoolean(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim().toLowerCase();
  return ['1', 'si', 'sí', 'true', 'tr', 'x'].includes(s);
}

function toStringOrEmpty(val) {
  if (val === null || val === undefined) return '';
  return String(val);
}

function parseInsertSQL(sql) {
  // Extract column list
  const insertRegex = /INSERT\s+INTO\s+`?inscriptosc`?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*);/i;
  const match = sql.match(insertRegex);
  if (!match) {
    return { columns: [], rows: [] };
  }
  const columns = match[1]
    .split(',')
    .map((c) => c.trim().replace(/`/g, ''));

  // Split values into rows respecting parentheses
  const valuesBlock = match[2].trim();
  const rows = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < valuesBlock.length; i++) {
    const ch = valuesBlock[i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      if (current.trim()) rows.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) rows.push(current.trim());

  // Each row like: ('a', 1, NULL, ...)
  const parsedRows = rows.map((row) => {
    const inner = row.replace(/^\(/, '').replace(/\)$/,'');
    const values = [];
    let token = '';
    let inString = false;
    let escapeNext = false;
    for (let i = 0; i < inner.length; i++) {
      const c = inner[i];
      if (inString) {
        if (escapeNext) {
          token += c;
          escapeNext = false;
        } else if (c === "\\") {
          escapeNext = true;
        } else if (c === "'") {
          inString = false;
        } else {
          token += c;
        }
      } else {
        if (c === "'") {
          inString = true;
        } else if (c === ',') {
          values.push(token.trim());
          token = '';
        } else {
          token += c;
        }
      }
    }
    values.push(token.trim());
    // Normalize NULLs and quoted strings
    const normalized = values.map((v) => {
      if (v.toUpperCase && v.toUpperCase() === 'NULL') return null;
      // Remove surrounding quotes if any (handled above for strings)
      return v;
    });
    return normalized;
  });

  // Map rows to objects
  const objects = parsedRows.map((vals) => {
    const obj = {};
    columns.forEach((col, idx) => {
      obj[col] = vals[idx] ?? null;
    });
    return obj;
  });

  return { columns, rows: objects };
}

function mapSqlRowToInscripto(sqlRow) {
  // Convert and map fields
  let fechaInscripcion = null;
  if (sqlRow.hora) {
    const parsed = new Date(sqlRow.hora.replace(' ', 'T') + 'Z');
    fechaInscripcion = isNaN(parsed.getTime()) ? null : parsed;
  }
  if (!fechaInscripcion) {
    // Fallback to a valid 2024 date
    fechaInscripcion = new Date('2024-06-30T12:00:00Z');
  }
  const mapped = {
    numeroInscripcion: sqlRow.numero && !isNaN(parseInt(sqlRow.numero)) && parseInt(sqlRow.numero) > 0 ? parseInt(sqlRow.numero) : undefined,
    nombre1: toStringOrEmpty(sqlRow.nombre1),
    nombre2: toStringOrEmpty(sqlRow.nombre2),
    apellido1: toStringOrEmpty(sqlRow.apellido1),
    apellido2: toStringOrEmpty(sqlRow.apellido2),
    fechaNacimiento: toStringOrEmpty(sqlRow.fechaNacimiento),
    sexo: toStringOrEmpty(sqlRow.sexo),
    ci: toStringOrEmpty(sqlRow.cedula),
    domicilio: toStringOrEmpty(sqlRow.domicilio),
    barrio: toStringOrEmpty(sqlRow.barrio),
    barrioAclarar: toStringOrEmpty(sqlRow.barrioOtro),
    telFijo: toStringOrEmpty(sqlRow.telefono),
    cel1: toStringOrEmpty(sqlRow.celularReferencia),
    cel2: toStringOrEmpty(sqlRow.celularEstudiante),
    cel3: toStringOrEmpty(sqlRow.celularOtro),
    inscriptor: toStringOrEmpty(sqlRow.nombreCompletoInscriptor),
    parentesco: toStringOrEmpty(sqlRow.parentesco),
    escuelaAnioActual: toStringOrEmpty(sqlRow.escuelaAnioActual),
    escuelaAnioActualExtendido: toStringOrEmpty(sqlRow.escuelaAnioActualExtendido),
    escuelaUltimo: toStringOrEmpty(sqlRow.escuelaUltimo),
    ultimoCentro: toStringOrEmpty(sqlRow.ultimoCentro),
    necesidadesEducativas: toStringOrEmpty(sqlRow.necesidadesEducativas),
    necesidadesEducativasAclarar: toStringOrEmpty(sqlRow.necesidadesEducativasAclarar),
    caif: toBoolean(sqlRow.Caif),
    clubNinos: toBoolean(sqlRow.ClubNinios),
    clubDeportivo: toBoolean(sqlRow.ClubDeportivo),
    centroEducativoRecreativo: toBoolean(sqlRow.centroEducativoRecreativo),
    caifInicio: toStringOrEmpty(sqlRow.caifInicio),
    caifFin: toStringOrEmpty(sqlRow.caifFin),
    clubNinosInicio: toStringOrEmpty(sqlRow.clubNinosInicio),
    clubNinosFin: toStringOrEmpty(sqlRow.clubNinosFin),
    clubDeportivoInicio: toStringOrEmpty(sqlRow.clubDeportivoInicio),
    clubDeportivoFin: toStringOrEmpty(sqlRow.clubDeportivoFin),
    centroEducativoRecreativoInicio: toStringOrEmpty(sqlRow.centroEducativoRecreativoInicio),
    centroEducativoRecreativoFin: toStringOrEmpty(sqlRow.centroEducativoRecreativoFin),
    monoparental: toStringOrEmpty(sqlRow.IntHogarMonoparental),
    madre: toBoolean(sqlRow.IntHogarMadre),
    padre: toBoolean(sqlRow.IntHogarPadre),
    madrastra: toBoolean(sqlRow.IntHogarMadrastra),
    padrastro: toBoolean(sqlRow.IntHogarPadrastro),
    cantAbuelos: toStringOrEmpty(sqlRow.IntHogarAbuelo),
    cantAbuelas: toStringOrEmpty(sqlRow.IntHogarAbuela),
    cantHermanas: toStringOrEmpty(sqlRow.Hermanas),
    cantHermanos: toStringOrEmpty(sqlRow.Hermanos),
    cantOtrosAdultos: toStringOrEmpty(sqlRow.OtrosAdultos),
    otrosAdultosAclarar: toStringOrEmpty(sqlRow.OtrosAdultosAclarar),
    discapacidad: toStringOrEmpty(sqlRow.discapacidad),
    cantMenores: toStringOrEmpty(sqlRow.menores),
    totalIntegrantesHogar: toStringOrEmpty(sqlRow.totalIntegrantesHogar),
    ingresos: toStringOrEmpty(sqlRow.ingresos),
    ingresosAclarar: toStringOrEmpty(sqlRow.ingresosAclarar),
    planEquidad: toBoolean(sqlRow.recibeEquidadAsignacion),
    asignacionFamiliar: toBoolean(sqlRow.recibeEquidadAsignacion),
    tarjetaUruguaySocial: toBoolean(sqlRow.recibeTarjetaMides),
    trabajo: toStringOrEmpty(sqlRow.tipoTrabajo),
    vivienda: toStringOrEmpty(sqlRow.viviendaSituacion),
    viviendaAclarar: toStringOrEmpty(sqlRow.viviendaOtro),
    vehiculo: toStringOrEmpty(sqlRow.vehiculoSituacion),
    vehiculoOtroAclarar: toStringOrEmpty(sqlRow.vehiculoOtro),
    vehiculoMarca: toStringOrEmpty(sqlRow.marcaAuto),
    vehiculoAclaraciones: toStringOrEmpty(sqlRow.marcaAutoOtroAclarar),
    vehiculoModelo: toStringOrEmpty(sqlRow.modeloAuto),
    vehiculoAnio: toStringOrEmpty(sqlRow.anioAuto),
    nivelEducativoMadre: toStringOrEmpty(sqlRow.madreMaxNivel),
    nivelEducativoPadre: toStringOrEmpty(sqlRow.padreMaxNivel),
    otroResponsableNivel: toStringOrEmpty(sqlRow.otroMaxNivel),
    otroResponsableQuien: toStringOrEmpty(sqlRow.estudiosOtroQuien),
    trabajoFuturo: toStringOrEmpty(sqlRow.CuandoSeaGrande),
    trabajoFuturoTipoOtro: toStringOrEmpty(sqlRow.CuandoSeaGrandeAclarar),
    cantidadHermanosInscriben: toStringOrEmpty(sqlRow.cantidadHermanosPreinscriben),
    funcionario: toStringOrEmpty(sqlRow.docente),
    observaciones: [sqlRow.observacionesDocente, sqlRow.observacionesMias, sqlRow.texto].filter(Boolean).join(' | '),
    tieneHermanosPrimaria: toBoolean(sqlRow.hermanoEnCentro),
    hermanoCentroPrimariaNombre: toStringOrEmpty(sqlRow.hermanoEnCentroAclararNombre),
    hermanoCentroPrimariaApellido: toStringOrEmpty(sqlRow.hermanoEnCentroAclararApellido),
    hermanoCentroPrimariaNivel: toStringOrEmpty(sqlRow.hermanoEnCentroAclararNivel),
    hermanoCentroPrimariaGrupo: toStringOrEmpty(sqlRow.hermanoEnCentroAclararGrupo),
    fueraDeZonaAutorizado: toBoolean(sqlRow.fueraDeZona),
    fechaInscripcion,
    estado: 'pendiente'
  };

  // Normalize CI: if empty string, unset to avoid unique index collisions
  if (mapped.ci !== undefined && String(mapped.ci).trim() === '') {
    delete mapped.ci;
  }

  // Clean NaN-like values to strings
  ['cantAbuelos','cantAbuelas','cantHermanas','cantHermanos','cantMenores','totalIntegrantesHogar'].forEach((f) => {
    if (mapped[f] !== undefined && mapped[f] !== null) mapped[f] = String(mapped[f]);
  });

  // Normalize enum fields to allowed values
  const enumFields = {
    totalIntegrantesHogar: ['1', '2', '3', '4', '5', '6', '7', 'masde7'],
    cantMenores: ['0', '1', '2', '3', '4', 'masde4'],
    cantAbuelos: ['0', '1', '2'],
    cantAbuelas: ['0', '1', '2'],
    cantHermanos: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+'],
    cantHermanas: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+'],
    cantOtrosAdultos: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+'],
    cantOtrosMenores: ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+']
  };

  Object.keys(enumFields).forEach((field) => {
    if (mapped[field] !== undefined) {
      const val = String(mapped[field] ?? '').trim();
      if (!enumFields[field].includes(val)) {
        if (field === 'totalIntegrantesHogar') mapped[field] = '2';
        else if (field === 'cantMenores') mapped[field] = '0';
        else mapped[field] = '0';
      } else {
        mapped[field] = val;
      }
    }
  });

  return mapped;
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Missing SQL file path. Example: node server/migrations/import-2024-sql-to-mongo.js "C:\\Users\\Admin\\Downloads\\inscriptosc.sql"');
    process.exit(1);
  }

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in environment.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const sql = fs.readFileSync(path.resolve(filePath), 'utf8');
  const { rows } = parseInsertSQL(sql);
  console.log(`Parsed ${rows.length} rows from SQL`);

  // Resolve createdBy: pick any administrador active user, fallback to first user
  let createdByUser = await User.findOne({ role: 'administrador', activo: true }).select('_id');
  if (!createdByUser) {
    createdByUser = await User.findOne().select('_id');
  }
  if (!createdByUser) {
    console.warn('No users found. Import will fail due to createdBy requirement. Please create a user first.');
    process.exit(1);
  }

  let imported = 0;
  for (const row of rows) {
    const docData = mapSqlRowToInscripto(row);
    // Ensure createdBy and estado defaults
    docData.createdBy = createdByUser._id;
    docData.estado = docData.estado || 'pendiente';

    // Avoid overwriting current-year records: resolve numeroInscripcion collisions
    if (docData.numeroInscripcion) {
      const collision = await Inscripto.findOne({ numeroInscripcion: docData.numeroInscripcion }).select('fechaInscripcion');
      if (collision) {
        // Keep current data intact; assign a disjoint legacy number for 2024 imports
        docData.numeroInscripcion = 2024000 + parseInt(row.numero || docData.numeroInscripcion);
      }
    }

    try {
      const ins = new Inscripto(docData);
      ins.calculateEstratoYCondicionalidad();
      await ins.save();
      imported++;
    } catch (e) {
      if (String(e.message || '').includes('duplicate key error') && docData.numeroInscripcion) {
        // If duplicate persists, increment until free
        let n = docData.numeroInscripcion;
        let attempts = 0;
        while (attempts < 20) {
          n++;
          const exists = await Inscripto.findOne({ numeroInscripcion: n }).select('_id');
          if (!exists) {
            try {
              docData.numeroInscripcion = n;
              const ins2 = new Inscripto(docData);
              ins2.calculateEstratoYCondicionalidad();
              await ins2.save();
              imported++;
              break;
            } catch (e2) {
              attempts++;
            }
          } else {
            attempts++;
          }
        }
        if (attempts >= 20) {
          console.error('Failed to import row after resolving duplicates.');
        }
      } else {
        console.error('Failed to import row:', e.message);
      }
    }
  }

  console.log(`Imported/updated ${imported} records.`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


