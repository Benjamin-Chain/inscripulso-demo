/*
  Importador V2 desde SQL (INSERT ... VALUES) con mapeo explícito y dry-run.

  Uso:
    node server/migrations/import-v2-from-sql.js --file "C:\\Users\\Admin\\Downloads\\inscriptosc.sql" --year 2024 --dry-run --limit 50

  Flags:
    --file   Ruta absoluta del .sql (requerido)
    --year   Año a aplicar para fechaInscripcion por defecto (ej. 2024)
    --dry-run  Si está presente NO escribe en DB
    --limit  Limitar cantidad de filas procesadas (opcional)
*/
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Inscripto = require('../models/Inscripto');
const User = require('../models/User');

function getArg(flag, defaultValue = undefined) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) return process.argv[idx + 1];
  if (flag.startsWith('--') && process.argv.includes(flag)) return true;
  return defaultValue;
}

const filePath = getArg('--file');
const yearOpt = parseInt(getArg('--year'));
const isDryRun = !!getArg('--dry-run', false);
const limitOpt = parseInt(getArg('--limit'));
const skipExisting = !!getArg('--skip-existing', false);
const fromNumero = parseInt(getArg('--from'));
const toNumero = parseInt(getArg('--to'));

if (!filePath) {
  console.error('Missing --file path');
  process.exit(1);
}

function toBoolean(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim().toLowerCase();
  return ['1', 'si', 'sí', 'true', 'tr', 'x'].includes(s);
}
function toStringOrEmpty(val) {
  if (val === null || val === undefined) return '';
  // Strip surrounding quotes if present (by parser)
  return String(val);
}

function parseSqlInserts(sqlText) {
  // Soporta múltiples bloques INSERT ... VALUES (...),(...);
  const insertRegex = /INSERT\s+INTO\s+`?inscriptosc`?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);/ig;
  const entries = [];
  let match;
  while ((match = insertRegex.exec(sqlText)) !== null) {
    const columns = match[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    const valuesBlock = match[2].trim();

    // Split a nivel top por paréntesis balanceados
    const rows = [];
    let cur = '';
    let depth = 0;
    for (let i = 0; i < valuesBlock.length; i++) {
      const ch = valuesBlock[i];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        if (cur.trim()) rows.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) rows.push(cur.trim());

    const parsedRows = rows.map((row) => {
      const inner = row.replace(/^\(/, '').replace(/\)$/,'');
      const values = [];
      let token = '';
      let inString = false;
      let escapeNext = false;
      for (let i = 0; i < inner.length; i++) {
        const c = inner[i];
        if (inString) {
          if (escapeNext) { token += c; escapeNext = false; }
          else if (c === '\\') { escapeNext = true; }
          else if (c === "'") { inString = false; }
          else { token += c; }
        } else {
          if (c === "'") inString = true;
          else if (c === ',') { values.push(token.trim()); token = ''; }
          else token += c;
        }
      }
      values.push(token.trim());
      const obj = {};
      columns.forEach((col, idx) => { obj[col] = values[idx] ?? null; });
      return obj;
    });
    entries.push(...parsedRows);
  }
  return entries;
}

function mapSqlRowToInscripto(row, defaultYear) {
  // fechaInscripcion
  let fechaInscripcion = null;
  if (row.hora) {
    const parsed = new Date(String(row.hora).replace(' ', 'T') + 'Z');
    if (!isNaN(parsed.getTime())) fechaInscripcion = parsed;
  }
  if (!fechaInscripcion) {
    const y = !isNaN(defaultYear) ? defaultYear : new Date().getUTCFullYear();
    fechaInscripcion = new Date(Date.UTC(y, 5, 30, 12, 0, 0));
  }

  const mapped = {
    numeroInscripcion: row.numero && !isNaN(parseInt(row.numero)) ? parseInt(row.numero) : undefined,
    nombre1: toStringOrEmpty(row.nombre1),
    nombre2: toStringOrEmpty(row.nombre2),
    apellido1: toStringOrEmpty(row.apellido1),
    apellido2: toStringOrEmpty(row.apellido2),
    fechaNacimiento: toStringOrEmpty(row.fechaNacimiento),
    sexo: toStringOrEmpty(row.sexo),
    ci: toStringOrEmpty(row.cedula),
    domicilio: toStringOrEmpty(row.domicilio),
    barrio: toStringOrEmpty(row.barrio),
    barrioAclarar: toStringOrEmpty(row.barrioOtro),
    telFijo: toStringOrEmpty(row.telefono),
    cel1: toStringOrEmpty(row.celularReferencia),
    cel2: toStringOrEmpty(row.celularEstudiante),
    cel3: toStringOrEmpty(row.celularOtro),
    inscriptor: toStringOrEmpty(row.nombreCompletoInscriptor),
    parentesco: toStringOrEmpty(row.parentesco),
    escuelaAnioActual: toStringOrEmpty(row.escuelaAnioActual),
    escuelaAnioActualExtendido: toStringOrEmpty(row.escuelaAnioActualExtendido),
    escuelaUltimo: toStringOrEmpty(row.escuelaUltimo),
    ultimoCentro: toStringOrEmpty(row.ultimoCentro),
    necesidadesEducativas: toStringOrEmpty(row.necesidadesEducativas),
    necesidadesEducativasAclarar: toStringOrEmpty(row.necesidadesEducativasAclarar),
    caif: toBoolean(row.Caif),
    clubNinos: toBoolean(row.ClubNinios),
    clubDeportivo: toBoolean(row.ClubDeportivo),
    centroEducativoRecreativo: toBoolean(row.centroEducativoRecreativo),
    caifInicio: toStringOrEmpty(row.caifInicio),
    caifFin: toStringOrEmpty(row.caifFin),
    clubNinosInicio: toStringOrEmpty(row.clubNinosInicio),
    clubNinosFin: toStringOrEmpty(row.clubNinosFin),
    clubDeportivoInicio: toStringOrEmpty(row.clubDeportivoInicio),
    clubDeportivoFin: toStringOrEmpty(row.clubDeportivoFin),
    centroEducativoRecreativoInicio: toStringOrEmpty(row.centroEducativoRecreativoInicio),
    centroEducativoRecreativoFin: toStringOrEmpty(row.centroEducativoRecreativoFin),
    monoparental: toStringOrEmpty(row.IntHogarMonoparental),
    madre: toBoolean(row.IntHogarMadre),
    padre: toBoolean(row.IntHogarPadre),
    madrastra: toBoolean(row.IntHogarMadrastra),
    padrastro: toBoolean(row.IntHogarPadrastro),
    cantAbuelos: toStringOrEmpty(row.IntHogarAbuelo),
    cantAbuelas: toStringOrEmpty(row.IntHogarAbuela),
    cantHermanas: toStringOrEmpty(row.Hermanas),
    cantHermanos: toStringOrEmpty(row.Hermanos),
    cantOtrosAdultos: toStringOrEmpty(row.OtrosAdultos),
    otrosAdultosAclarar: toStringOrEmpty(row.OtrosAdultosAclarar),
    discapacidad: toStringOrEmpty(row.discapacidad),
    cantMenores: toStringOrEmpty(row.menores),
    totalIntegrantesHogar: toStringOrEmpty(row.totalIntegrantesHogar),
    ingresos: toStringOrEmpty(row.ingresos),
    ingresosAclarar: toStringOrEmpty(row.ingresosAclarar),
    planEquidad: toBoolean(row.recibeEquidadAsignacion),
    asignacionFamiliar: toBoolean(row.recibeEquidadAsignacion),
    tarjetaUruguaySocial: toBoolean(row.recibeTarjetaMides),
    trabajo: toStringOrEmpty(row.tipoTrabajo),
    vivienda: toStringOrEmpty(row.viviendaSituacion),
    viviendaAclarar: toStringOrEmpty(row.viviendaOtro),
    vehiculo: toStringOrEmpty(row.vehiculoSituacion),
    vehiculoOtroAclarar: toStringOrEmpty(row.vehiculoOtro),
    vehiculoMarca: toStringOrEmpty(row.marcaAuto),
    vehiculoAclaraciones: toStringOrEmpty(row.marcaAutoOtroAclarar),
    vehiculoModelo: toStringOrEmpty(row.modeloAuto),
    vehiculoAnio: toStringOrEmpty(row.anioAuto),
    nivelEducativoMadre: toStringOrEmpty(row.madreMaxNivel),
    nivelEducativoPadre: toStringOrEmpty(row.padreMaxNivel),
    otroResponsableNivel: toStringOrEmpty(row.otroMaxNivel),
    otroResponsableQuien: toStringOrEmpty(row.estudiosOtroQuien),
    trabajoFuturo: toStringOrEmpty(row.CuandoSeaGrande),
    trabajoFuturoTipoOtro: toStringOrEmpty(row.CuandoSeaGrandeAclarar),
    cantidadHermanosInscriben: toStringOrEmpty(row.cantidadHermanosPreinscriben),
    funcionario: toStringOrEmpty(row.docente),
    observaciones: [row.observacionesDocente, row.observacionesMias, row.texto].filter(Boolean).join(' | '),
    tieneHermanosPrimaria: toBoolean(row.hermanoEnCentro),
    hermanoCentroPrimariaNombre: toStringOrEmpty(row.hermanoEnCentroAclararNombre),
    hermanoCentroPrimariaApellido: toStringOrEmpty(row.hermanoEnCentroAclararApellido),
    hermanoCentroPrimariaNivel: toStringOrEmpty(row.hermanoEnCentroAclararNivel),
    hermanoCentroPrimariaGrupo: toStringOrEmpty(row.hermanoEnCentroAclararGrupo),
    fechaInscripcion,
    estado: 'pendiente'
  };

  // Normalizar CI vacía
  if (mapped.ci !== undefined && String(mapped.ci).trim() === '') delete mapped.ci;

  // Normalizar enums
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
  const sql = fs.readFileSync(path.resolve(filePath), 'utf8');
  const rows = parseSqlInserts(sql);
  const totalRows = rows.length;
  const processCount = !isNaN(limitOpt) ? Math.min(limitOpt, totalRows) : totalRows;

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  const createdByUser = await User.findOne({ role: 'administrador', activo: true }).select('_id');
  if (!createdByUser) {
    console.error('No admin user found to set createdBy');
    process.exit(1);
  }

  let ok = 0; let skipped = 0; let errors = 0;
  const errorSamples = [];
  const dryRunSamples = [];

  for (let i = 0; i < processCount; i++) {
    const row = rows[i];
    try {
      const data = mapSqlRowToInscripto(row, yearOpt);
      data.createdBy = createdByUser._id;

      // Filtro por rango y manejo de numeros inválidos
      const n = data.numeroInscripcion;
      if (isNaN(n) || n === undefined || n === null) { data.estado = 'inconsistente'; }
      if (!isNaN(n) && n <= 0) { data.estado = 'inconsistente'; }
      if (!isNaN(fromNumero) && n < fromNumero) { skipped++; continue; }
      if (!isNaN(toNumero) && n > toNumero) { skipped++; continue; }

      if (isDryRun) {
        ok++;
        if (dryRunSamples.length < 3) dryRunSamples.push({ index: i, mapped: data });
        if ((i + 1) % 1000 === 0) console.log(`Dry-run progreso: ${i + 1}/${processCount}`);
        continue;
      }

      const y = data.fechaInscripcion;
      const yStart = new Date(Date.UTC(y.getUTCFullYear(), 0, 1, 0, 0, 0));
      const yEnd = new Date(Date.UTC(y.getUTCFullYear(), 11, 31, 23, 59, 59, 999));

      if (skipExisting && !isNaN(n)) {
        const exists = await Inscripto.exists({ numeroInscripcion: n, fechaInscripcion: { $gte: yStart, $lte: yEnd } });
        if (exists) { skipped++; continue; }
      }

      // Upsert idempotente por (año, numeroInscripcion)
      const existing = !isNaN(n) ? await Inscripto.findOne({ numeroInscripcion: n, fechaInscripcion: { $gte: yStart, $lte: yEnd } }) : null;
      if (existing) {
        Object.assign(existing, data);
        existing.calculateEstratoYCondicionalidad();
        await existing.save();
      } else {
        const doc = new Inscripto(data);
        doc.calculateEstratoYCondicionalidad();
        await doc.save();
      }
      ok++;
    } catch (e) {
      errors++;
      if (errorSamples.length < 10) errorSamples.push({ index: i, error: e.message });
    }
  }

  console.log(JSON.stringify({ file: filePath, year: yearOpt || null, dryRun: isDryRun, totalRows, processed: processCount, ok, skipped, errors, sampleMapped: dryRunSamples, errorSamples }, null, 2));
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


