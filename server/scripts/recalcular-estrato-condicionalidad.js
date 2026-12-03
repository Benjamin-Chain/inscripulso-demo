#!/usr/bin/env node
// Reclasifica estrato socioeconómico, condicionalidad y razones de las
// inscripciones del año ACTIVO con la regla vigente (utils/estrato.js) y los
// límites de ingresos configurados en el panel de Admin. Sirve para corregir
// las inscripciones que quedaron en "bajo / no condicional" por error: antes de
// este arreglo el formulario pisaba el valor calculado con el del primer
// guardado y la zona de tolerancia no se evaluaba.
//
// Uso, desde server:
//   node scripts/recalcular-estrato-condicionalidad.js             Muestra qué cambiaría; NO escribe nada
//   node scripts/recalcular-estrato-condicionalidad.js --execute   Aplica los cambios (antes guarda un respaldo en backups/)
//
// Solo toca esos tres campos y no modifica updatedAt. Los años archivados no se
// tocan nunca (igual que el recálculo del panel de Admin).

const path = require('path');
const fs = require('fs');

const CAMPOS = [
  'numeroInscripcion', 'totalIntegrantesHogar', 'ingresosAclarar', 'tarjetaUruguaySocial',
  'zonaTolerancia', 'estratoSocioeconomico', 'estadoCondicional', 'razonesCondicional'
];

const mismasRazones = (a, b) => {
  const x = Array.isArray(a) ? a : [];
  const y = Array.isArray(b) ? b : [];
  return x.length === y.length && x.every((r, i) => r === y[i]);
};

const describir = (estrato, condicional, razones) =>
  `${estrato || 'sin estrato'} / ${condicional ? 'condicional' : 'no condicional'}${razones && razones.length ? ` (${razones.join(', ')})` : ''}`;

// Devuelve, para cada inscripción cuya clasificación guardada difiere de la que
// da la regla vigente, el valor anterior y el nuevo.
function planearCambios(inscriptos, limits, calcular) {
  const cambios = [];
  for (const doc of inscriptos) {
    const nuevo = calcular(doc, limits);
    const igual = doc.estratoSocioeconomico === nuevo.estratoSocioeconomico &&
      Boolean(doc.estadoCondicional) === nuevo.estadoCondicional &&
      mismasRazones(doc.razonesCondicional, nuevo.razonesCondicional);
    if (!igual) {
      cambios.push({
        _id: doc._id,
        numeroInscripcion: doc.numeroInscripcion,
        antes: {
          estratoSocioeconomico: doc.estratoSocioeconomico ?? null,
          estadoCondicional: Boolean(doc.estadoCondicional),
          razonesCondicional: Array.isArray(doc.razonesCondicional) ? doc.razonesCondicional : []
        },
        despues: nuevo
      });
    }
  }
  return cambios;
}

async function main() {
  const ejecutar = process.argv.includes('--execute');

  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI en server/.env');
  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });

  try {
    const { getConfig } = require('../utils/configCache');
    const { getInscriptoModel } = require('../utils/inscriptoYearModel');
    const { calcularEstratoYCondicionalidad } = require('../utils/estrato');

    const config = await getConfig();
    const anio = config.anioActivo;
    const Inscripto = getInscriptoModel(anio);

    const inscriptos = await Inscripto.find({}).select(CAMPOS.join(' ')).sort({ numeroInscripcion: 1 }).lean();
    const cambios = planearCambios(inscriptos, config.estratoLimits, calcularEstratoYCondicionalidad);

    console.log(`Año activo: ${anio} | inscripciones: ${inscriptos.length} | cambian: ${cambios.length} | sin cambios: ${inscriptos.length - cambios.length}`);
    console.log(`Límites de ingresos vigentes: ${JSON.stringify(config.estratoLimits)}`);
    cambios.slice(0, 60).forEach((c) => {
      console.log(`  #${c.numeroInscripcion}: ${describir(c.antes.estratoSocioeconomico, c.antes.estadoCondicional, c.antes.razonesCondicional)}  ->  ${describir(c.despues.estratoSocioeconomico, c.despues.estadoCondicional, c.despues.razonesCondicional)}`);
    });
    if (cambios.length > 60) console.log(`  ... y ${cambios.length - 60} más`);

    if (cambios.length === 0) return;
    if (!ejecutar) {
      console.log('\nNo se escribió nada. Para aplicar estos cambios: node scripts/recalcular-estrato-condicionalidad.js --execute');
      return;
    }

    const carpeta = path.join(__dirname, '..', 'backups');
    fs.mkdirSync(carpeta, { recursive: true });
    const archivo = path.join(carpeta, `pre-recalculo-estrato-${anio}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(archivo, JSON.stringify(cambios.map((c) => ({ _id: c._id, numeroInscripcion: c.numeroInscripcion, ...c.antes })), null, 2));
    console.log(`\nRespaldo de los valores anteriores: ${archivo}`);

    for (const c of cambios) {
      await Inscripto.updateOne({ _id: c._id }, { $set: c.despues }, { timestamps: false });
    }
    console.log(`Listo: ${cambios.length} inscripciones reclasificadas.`);
  } finally {
    await mongoose.disconnect();
  }
}

module.exports = { planearCambios };

if (require.main === module) {
  main().catch((error) => {
    console.error('Error:', error.message);
    process.exit(1);
  });
}
