/*
  Restore first 20 records of 2025 from a SQL dump.
  Usage:
    node server/migrations/restore-2025-first20-from-sql.js "C:\\Users\\Admin\\Downloads\\migracion_inscriptos_2025-10-30.sql"
*/
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Inscripto = require('../models/Inscripto');
const User = require('../models/User');

function parseInsertSQL(sql) {
  const insertRegex = /INSERT\s+INTO\s+`?inscriptosc`?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);/ig;
  const objects = [];
  let match;
  while ((match = insertRegex.exec(sql)) !== null) {
    const columns = match[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    const valuesBlock = match[2].trim();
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
    objects.push(...parsedRows);
  }
  return objects;
}

function toBoolean(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim().toLowerCase();
  return ['1', 'si', 'sí', 'true', 'tr', 'x'].includes(s);
}

function toStringOrEmpty(val) {
  if (val === null || val === undefined) return '';
  return String(val);
}

function mapRow(row) {
  // Prefer provided hora; else default to mid-2025
  let fechaInscripcion = null;
  if (row.hora) {
    const parsed = new Date(row.hora.replace(' ', 'T') + 'Z');
    if (!isNaN(parsed.getTime())) fechaInscripcion = parsed;
  }
  if (!fechaInscripcion) fechaInscripcion = new Date('2025-06-30T12:00:00Z');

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

  if (mapped.ci !== undefined && String(mapped.ci).trim() === '') {
    delete mapped.ci;
  }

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
  const sqlPath = process.argv[2];
  if (!sqlPath) {
    console.error('Missing SQL path');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  const adminUser = await User.findOne({ role: 'administrador', activo: true }).select('_id');
  if (!adminUser) {
    console.error('No admin user found to set createdBy');
    process.exit(1);
  }

  const sql = fs.readFileSync(path.resolve(sqlPath), 'utf8');
  const rows = parseInsertSQL(sql);

  // Filter first 20 by numero 1..20
  const target = rows.filter((r) => {
    const n = parseInt(r.numero);
    return !isNaN(n) && n >= 1 && n <= 20;
  });

  let restored = 0;
  for (const row of target) {
    const data = mapRow(row);
    data.createdBy = adminUser._id;

    // Ensure fechaInscripcion is 2025
    if (data.fechaInscripcion.getUTCFullYear() !== 2025) {
      data.fechaInscripcion = new Date('2025-06-30T12:00:00Z');
    }

    try {
      // Upsert by numeroInscripcion within 2025 range
      const yStart = new Date(Date.UTC(2025, 0, 1, 0, 0, 0));
      const yEnd = new Date(Date.UTC(2025, 11, 31, 23, 59, 59, 999));
      const existing = await Inscripto.findOne({
        numeroInscripcion: data.numeroInscripcion,
        fechaInscripcion: { $gte: yStart, $lte: yEnd }
      });
      if (existing) {
        Object.assign(existing, data);
        existing.calculateEstratoYCondicionalidad();
        await existing.save();
      } else {
        const doc = new Inscripto(data);
        doc.calculateEstratoYCondicionalidad();
        await doc.save();
      }
      restored++;
    } catch (e) {
      console.error('Restore failed for numero', data.numeroInscripcion, e.message);
    }
  }

  console.log(`Restored ${restored} records (1..20, year 2025).`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
