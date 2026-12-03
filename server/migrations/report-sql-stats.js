/*
  Analiza inscriptosc.sql y reporta:
  - Cantidad de INSERT INTO inscriptosc
  - Total de filas (tuplas VALUES)
  - Conteo de numeros válidos (>0), inválidos (<=0/NaN)
  - Mínimo/máximo y muestra de faltantes secuenciales

  Uso:
    node server/migrations/report-sql-stats.js --file "C:\\Users\\Admin\\Downloads\\inscriptosc.sql"
*/
const fs = require('fs');
const path = require('path');

function getArg(flag, def) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) return process.argv[idx + 1];
  return def;
}

function parse(sqlText) {
  const insertRegex = /INSERT\s+INTO\s+`?inscriptosc`?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);/ig;
  let match;
  let blocks = 0;
  const numeros = [];
  const invalids = [];
  while ((match = insertRegex.exec(sqlText)) !== null) {
    blocks++;
    const cols = match[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    const idxNum = cols.indexOf('numero');
    if (idxNum < 0) continue;
    const valuesBlock = match[2].trim();
    const rows = [];
    let cur = ''; let depth = 0;
    for (let i = 0; i < valuesBlock.length; i++) {
      const ch = valuesBlock[i];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { if (cur.trim()) rows.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) rows.push(cur.trim());
    for (const row of rows) {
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
      const raw = vals[idxNum];
      const n = parseInt(raw);
      if (!isNaN(n) && n > 0) numeros.push(n); else invalids.push(raw);
    }
  }
  numeros.sort((a,b)=>a-b);
  const totalRows = numeros.length + invalids.length;
  // Detectar gaps pequeños
  const gaps = [];
  for (let i = 1; i < numeros.length; i++) {
    const prev = numeros[i-1];
    const curN = numeros[i];
    if (curN > prev + 1) gaps.push({ from: prev+1, to: curN-1 });
    if (gaps.length >= 10) break;
  }
  return { blocks, totalRows, validCount: numeros.length, invalidCount: invalids.length, min: numeros[0] || null, max: numeros[numeros.length-1] || null, sampleGaps: gaps.slice(0,10) };
}

function main() {
  const filePath = getArg('--file');
  if (!filePath) {
    console.error('Uso: --file <path>');
    process.exit(1);
  }
  const sql = fs.readFileSync(path.resolve(filePath), 'utf8');
  const stats = parse(sql);
  console.log(JSON.stringify(stats, null, 2));
}

main();


