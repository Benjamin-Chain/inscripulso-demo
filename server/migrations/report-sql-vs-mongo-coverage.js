/*
  Reporte de cobertura: compara inscriptosc.sql con Mongo (por año)
  Uso:
    node server/migrations/report-sql-vs-mongo-coverage.js --file "C:\\Users\\Admin\\Downloads\\inscriptosc.sql" --year 2024 --sample 20
*/
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();
const Inscripto = require('../models/Inscripto');

function getArg(flag, def) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) return process.argv[idx + 1];
  return def;
}

function parseSqlInserts(sqlText) {
  const insertRegex = /INSERT\s+INTO\s+`?inscriptosc`?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);/ig;
  const numeros = [];
  let match;
  while ((match = insertRegex.exec(sqlText)) !== null) {
    const columns = match[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    const valuesBlock = match[2].trim();
    const idxNumero = columns.indexOf('numero');
    if (idxNumero < 0) continue;
    let cur = '';
    let depth = 0;
    const rows = [];
    for (let i = 0; i < valuesBlock.length; i++) {
      const ch = valuesBlock[i];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { if (cur.trim()) rows.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) rows.push(cur.trim());
    rows.forEach((row) => {
      const inner = row.replace(/^\(/, '').replace(/\)$/,'');
      const vals = [];
      let token = ''; let inString = false; let esc = false;
      for (let i = 0; i < inner.length; i++) {
        const c = inner[i];
        if (inString) {
          if (esc) { token += c; esc = false; }
          else if (c === '\\') esc = true;
          else if (c === "'") inString = false;
          else token += c;
        } else {
          if (c === "'") inString = true;
          else if (c === ',') { vals.push(token.trim()); token=''; }
          else token += c;
        }
      }
      vals.push(token.trim());
      const numeroRaw = vals[idxNumero];
      const n = parseInt(numeroRaw);
      if (!isNaN(n) && n > 0) numeros.push(n);
    });
  }
  return numeros;
}

async function main() {
  const filePath = getArg('--file');
  const year = parseInt(getArg('--year'));
  const sampleSize = parseInt(getArg('--sample', '10'));
  if (!filePath || isNaN(year)) {
    console.error('Uso: --file <path> --year <YYYY> [--sample N]');
    process.exit(1);
  }
  const sql = fs.readFileSync(path.resolve(filePath), 'utf8');
  const numeros = parseSqlInserts(sql);
  const uniqueNumeros = Array.from(new Set(numeros));

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const yStart = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
  const yEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

  const missing = [];
  for (const n of uniqueNumeros) {
    const exists = await Inscripto.exists({ numeroInscripcion: n, fechaInscripcion: { $gte: yStart, $lte: yEnd } });
    if (!exists) missing.push(n);
  }

  const sample = missing.slice(0, isNaN(sampleSize) ? 10 : sampleSize);
  console.log(JSON.stringify({
    file: filePath,
    year,
    totalInSQL: uniqueNumeros.length,
    missingCount: missing.length,
    missingSample: sample
  }, null, 2));

  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


