#!/usr/bin/env node
// Crea (o elimina) las inscripciones de demostración: registros finalizados y
// coherentes que cubren los casos posibles del formulario (ver
// scripts/demo/inscripcionDemo.js para el detalle de cada caso).
//
// Uso, desde server:
//   node scripts/crear-inscripcion-demo.js --dry-run            Arma y valida los registros, sin tocar la base
//   node scripts/crear-inscripcion-demo.js                      Inserta en el año activo los casos que falten
//   node scripts/crear-inscripcion-demo.js --caso 3             Inserta solo ese caso
//   node scripts/crear-inscripcion-demo.js --usuario <username> Usa ese usuario como creador y funcionario
//   node scripts/crear-inscripcion-demo.js --eliminar           Borra las inscripciones demo del año activo
//
// Cada inscripción queda marcada con "[DEMO] Caso N" al inicio de las
// observaciones. Recibe el siguiente número de inscripción del año y cuenta en
// métricas y sorteo hasta que se elimine con --eliminar (el contador no retrocede).

const path = require('path');

const args = process.argv.slice(2);
const flag = (nombre) => args.includes(`--${nombre}`);
const valorDe = (nombre) => {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const { crearCasosDemo, MARCA_DEMO } = require('./demo/inscripcionDemo');

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const casosElegidos = () => {
  const casos = crearCasosDemo();
  const numero = valorDe('caso');
  if (numero === undefined) return casos;
  const elegido = casos.filter((c) => String(c.numero) === numero);
  if (elegido.length === 0) throw new Error(`No existe el caso ${numero} (hay del 1 al ${casos.length})`);
  return elegido;
};

const resumen = (caso, doc) => ({
  caso: caso.numero,
  titulo: caso.titulo,
  alumno: `${[doc.nombre1, doc.nombre2, doc.apellido1, doc.apellido2].filter(Boolean).join(' ')}`,
  ci: doc.ci,
  integrantes: doc.totalIntegrantesHogar,
  ingresos: doc.ingresosAclarar,
  limite: doc.getIncomeLimit(),
  estrato: doc.estratoSocioeconomico,
  condicional: doc.estadoCondicional,
  estado: doc.estado
});

async function dryRun() {
  const mongoose = require('mongoose');
  const Inscripto = require('../models/Inscripto');
  const Modelo = mongoose.model('InscriptoDemoDryRun', Inscripto.schema, 'inscriptos_demo_dry_run');

  let fallos = 0;
  for (const caso of casosElegidos()) {
    const doc = new Modelo({ ...caso.datos, funcionario: 'demo', numeroInscripcion: 0, createdBy: new mongoose.Types.ObjectId() });
    doc.calculateEstratoYCondicionalidad();

    const errores = [];
    const error = doc.validateSync();
    if (error) errores.push(`schema: ${error.message}`);
    const desconocidos = Object.keys(caso.datos).filter((k) => !Inscripto.schema.path(k));
    if (desconocidos.length > 0) errores.push(`campos que el schema descartaría: ${desconocidos.join(', ')}`);
    if (doc.estratoSocioeconomico !== caso.estrato || doc.estadoCondicional !== caso.condicional) {
      errores.push(`se esperaba estrato "${caso.estrato}" y condicional=${caso.condicional}, dio "${doc.estratoSocioeconomico}" y ${doc.estadoCondicional}`);
    }

    if (errores.length > 0) {
      fallos += 1;
      console.error(`Caso ${caso.numero} inválido:\n  - ${errores.join('\n  - ')}`);
    } else {
      console.log(JSON.stringify(resumen(caso, doc)));
    }
  }

  if (fallos > 0) process.exit(1);
  console.log('Registros válidos (no se escribió nada en la base).');
}

async function conectar() {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const mongoose = require('mongoose');
  if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI en server/.env');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  return mongoose;
}

async function eliminar() {
  const mongoose = await conectar();
  const { getConfig } = require('../utils/configCache');
  const { getInscriptoModel } = require('../utils/inscriptoYearModel');

  try {
    const { anioActivo } = await getConfig();
    const Inscripto = getInscriptoModel(anioActivo);

    const demos = await Inscripto.find({ observaciones: { $regex: `^${escaparRegex(MARCA_DEMO)}` } }, 'numeroInscripcion nombre1 apellido1');
    if (demos.length === 0) {
      console.log(`No hay inscripciones demo en inscriptos_${anioActivo}.`);
      return;
    }
    await Inscripto.deleteMany({ _id: { $in: demos.map((d) => d._id) } });
    console.log(`Eliminadas de inscriptos_${anioActivo}: ${demos.map((d) => `N° ${d.numeroInscripcion} (${d.nombre1} ${d.apellido1})`).join(', ')}`);
  } finally {
    await mongoose.disconnect();
  }
}

async function crear() {
  const casos = casosElegidos();
  const mongoose = await conectar();
  const User = require('../models/User');
  const { getConfig } = require('../utils/configCache');
  const { getInscriptoModel, getCounterName } = require('../utils/inscriptoYearModel');
  const { getNextSequence } = require('../models/Counter');

  try {
    const config = await getConfig();
    const Inscripto = getInscriptoModel(config.anioActivo);

    const username = valorDe('usuario');
    const usuario = username
      ? await User.findOne({ username })
      : await User.findOne({ role: 'administrador', activo: { $ne: false } }).sort({ createdAt: 1 });
    if (!usuario) throw new Error(username ? `No existe el usuario "${username}"` : 'No hay ningún usuario administrador');

    for (const caso of casos) {
      const marca = `${MARCA_DEMO} Caso ${caso.numero}:`;
      const existente = await Inscripto.findOne({ observaciones: { $regex: `^${escaparRegex(marca)}` } }, 'numeroInscripcion');
      if (existente) {
        console.log(`Caso ${caso.numero}: ya existe (N° ${existente.numeroInscripcion}), se omite. Usá --eliminar para borrar las demo.`);
        continue;
      }

      const numeroInscripcion = await getNextSequence(getCounterName(config.anioActivo));
      const inscripto = new Inscripto({
        ...caso.datos,
        funcionario: usuario.username,
        numeroInscripcion,
        createdBy: usuario._id
      });
      inscripto.calculateEstratoYCondicionalidad(config.estratoLimits);
      await inscripto.save();

      console.log(`Caso ${caso.numero} creado: N° ${numeroInscripcion} en inscriptos_${config.anioActivo} (creada por ${usuario.username}).`);
      console.log(JSON.stringify(resumen(caso, inscripto)));
    }
  } finally {
    await mongoose.disconnect();
  }
}

(async () => {
  if (flag('dry-run')) return dryRun();
  if (flag('eliminar')) return eliminar();
  return crear();
})().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
