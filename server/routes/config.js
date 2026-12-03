const express = require('express');
const SystemConfig = require('../models/SystemConfig');
const { authorize } = require('../middleware/auth');
const { getConfig, invalidateConfig } = require('../utils/configCache');
const { getInscriptoModel } = require('../utils/inscriptoYearModel');

const router = express.Router();

// Recalcula estrato socioeconómico y condicionalidad de TODAS las
// inscripciones del año activo, usando los límites nuevos. Los años
// archivados (inscriptos_<anioAnterior>) nunca se tocan: quedan como
// quedaron clasificadas en su momento, con los límites vigentes en ese
// entonces. Solo se guardan los documentos cuya clasificación realmente
// cambió, para no pisar updatedAt de todo el mundo sin necesidad.
async function recalcularEstratoAnioActivo(anioActivo, estratoLimits) {
  const Inscripto = getInscriptoModel(anioActivo);
  const inscriptos = await Inscripto.find({});

  let modificados = 0;
  for (const inscripto of inscriptos) {
    const estratoAnterior = inscripto.estratoSocioeconomico;
    const condicionalAnterior = inscripto.estadoCondicional;

    inscripto.calculateEstratoYCondicionalidad(estratoLimits);

    const cambio = estratoAnterior !== inscripto.estratoSocioeconomico ||
                   condicionalAnterior !== inscripto.estadoCondicional;

    if (cambio) {
      await inscripto.save();
      modificados++;
    }
  }

  return { anio: anioActivo, total: inscriptos.length, modificados };
}

// Campos editables por sección, y su tipo esperado (para validar antes de guardar)
const EDITABLE_FIELDS = {
  estratoLimits: ['1', '2', '3', '4', '5', '6'],
  sorteoConfig: [
    'maxSorteadosPrincipales',
    'maxVaronesPrincipales',
    'maxNenasPrincipales',
    'maxSuplentesVarones',
    'maxSuplentesNenas'
  ],
  edadConfig: ['edadMinima', 'edadMaxima']
};

// Obtener la configuración vigente (cualquier usuario autenticado: el
// formulario de inscripción y la pantalla de sorteo la necesitan para
// mostrar límites/edades correctos, no solo el admin)
router.get('/', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const config = await getConfig();
    res.json({ success: true, config });
  } catch (error) {
    console.error('Error getting system config:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo configuración' });
  }
});

// Obtener el historial de cambios de configuración (solo admin)
router.get('/historial', authorize(['administrador']), async (req, res) => {
  try {
    const doc = await SystemConfig.getSingleton();
    const historial = [...doc.historial].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    res.json({ success: true, historial });
  } catch (error) {
    console.error('Error getting config historial:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo historial de configuración' });
  }
});

// Actualizar la configuración (solo admin). Body esperado:
// { estratoLimits: {...}, sorteoConfig: {...}, edadConfig: {...}, fechaSorteo: ISO|null }
// No hace falta mandar las tres secciones; solo se actualizan las que vienen.
router.put('/', authorize(['administrador']), async (req, res) => {
  try {
    const doc = await SystemConfig.getSingleton();
    const cambios = [];
    const secciones = ['estratoLimits', 'sorteoConfig', 'edadConfig'];

    // anioActivo es un campo simple (no una sección de objeto), se maneja
    // aparte. Cambiarlo hace que las inscripciones nuevas y el listado por
    // defecto pasen a usar la colección inscriptos_<anioNuevo>; el año
    // anterior queda archivado (accesible con ?anio=YYYY para admins).
    if (req.body.anioActivo !== undefined) {
      const anioNuevo = Number(req.body.anioActivo);
      if (!Number.isInteger(anioNuevo) || anioNuevo < 2000 || anioNuevo > 2999) {
        return res.status(400).json({
          success: false,
          message: 'anioActivo inválido: debe ser un año entero razonable'
        });
      }

      if (Number(doc.anioActivo) !== anioNuevo) {
        cambios.push({
          seccion: 'anioActivo',
          campo: 'anioActivo',
          valorAnterior: doc.anioActivo ?? null,
          valorNuevo: anioNuevo,
          modificadoPor: {
            userId: req.user.id,
            username: req.user.username
          },
          fecha: new Date()
        });
        doc.anioActivo = anioNuevo;
      }
    }

    // fechaSorteo: fecha y hora del sorteo (ISO). null/'' la deja sin definir.
    if (req.body.fechaSorteo !== undefined) {
      const crudo = req.body.fechaSorteo;
      let fechaNueva = null;
      if (crudo !== null && crudo !== '') {
        fechaNueva = new Date(crudo);
        if (Number.isNaN(fechaNueva.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'fechaSorteo inválida: debe ser una fecha y hora válidas'
          });
        }
      }

      const anteriorMs = doc.fechaSorteo ? new Date(doc.fechaSorteo).getTime() : null;
      const nuevaMs = fechaNueva ? fechaNueva.getTime() : null;
      if (anteriorMs !== nuevaMs) {
        cambios.push({
          seccion: 'fechaSorteo',
          campo: 'fechaSorteo',
          valorAnterior: doc.fechaSorteo ? new Date(doc.fechaSorteo).toISOString() : null,
          valorNuevo: fechaNueva ? fechaNueva.toISOString() : null,
          modificadoPor: {
            userId: req.user.id,
            username: req.user.username
          },
          fecha: new Date()
        });
        doc.fechaSorteo = fechaNueva;
      }
    }

    for (const seccion of secciones) {
      const nuevaSeccion = req.body[seccion];
      if (!nuevaSeccion || typeof nuevaSeccion !== 'object') continue;

      const camposPermitidos = EDITABLE_FIELDS[seccion];
      const actual = { ...(doc[seccion] || {}) };

      for (const campo of camposPermitidos) {
        if (!Object.prototype.hasOwnProperty.call(nuevaSeccion, campo)) continue;

        const valorNuevo = Number(nuevaSeccion[campo]);
        if (Number.isNaN(valorNuevo) || valorNuevo < 0) {
          return res.status(400).json({
            success: false,
            message: `Valor inválido para ${seccion}.${campo}: debe ser un número mayor o igual a 0`
          });
        }

        const valorAnterior = actual[campo];
        if (Number(valorAnterior) !== valorNuevo) {
          cambios.push({
            seccion,
            campo,
            valorAnterior: valorAnterior ?? null,
            valorNuevo,
            modificadoPor: {
              userId: req.user.id,
              username: req.user.username
            },
            fecha: new Date()
          });
        }

        actual[campo] = valorNuevo;
      }

      doc[seccion] = actual;
    }

    if (cambios.length === 0) {
      return res.json({
        success: true,
        message: 'No hubo cambios para guardar',
        config: {
          estratoLimits: doc.estratoLimits,
          sorteoConfig: doc.sorteoConfig,
          edadConfig: doc.edadConfig,
          anioActivo: doc.anioActivo,
          fechaSorteo: doc.fechaSorteo || null
        }
      });
    }

    // Validar coherencia mínima antes de guardar: edad mínima <= edad máxima
    const edad = doc.edadConfig || {};
    if (Number(edad.edadMinima) > Number(edad.edadMaxima)) {
      return res.status(400).json({
        success: false,
        message: 'La edad mínima no puede ser mayor que la edad máxima'
      });
    }

    doc.historial.push(...cambios);
    await doc.save();

    // Invalidar cache para que la próxima lectura traiga los valores nuevos
    invalidateConfig();

    // Si cambió algo de estratoLimits, recalcular estrato/condicionalidad
    // de las inscripciones YA guardadas, pero SOLO en el año activo. Los
    // años archivados quedan con la clasificación que tenían.
    let recalculo = null;
    const cambioEstrato = cambios.some(c => c.seccion === 'estratoLimits');
    if (cambioEstrato) {
      recalculo = await recalcularEstratoAnioActivo(doc.anioActivo, doc.estratoLimits);
    }

    res.json({
      success: true,
      message: `Configuración actualizada (${cambios.length} cambio(s))` +
        (recalculo ? ` — ${recalculo.modificados} de ${recalculo.total} inscripciones del año ${recalculo.anio} recalculadas` : ''),
      config: {
        estratoLimits: doc.estratoLimits,
        sorteoConfig: doc.sorteoConfig,
        edadConfig: doc.edadConfig,
        anioActivo: doc.anioActivo,
        fechaSorteo: doc.fechaSorteo || null
      },
      cambios,
      recalculo
    });
  } catch (error) {
    console.error('Error updating system config:', error);
    res.status(500).json({ success: false, message: 'Error actualizando configuración' });
  }
});

module.exports = router;
