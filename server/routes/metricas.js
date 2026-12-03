const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { getInscriptoModel } = require('../utils/inscriptoYearModel');
const { getConfig } = require('../utils/configCache');
const { ingresoDesdeEtiqueta, contarPorIngreso } = require('../utils/ingresoHermano');

// Middleware de autenticación
const { authorize } = require('../middleware/auth');

// Zona horaria del proyecto. Las fechas que manda el front (YYYY-MM-DD) son
// dias locales de Uruguay, no UTC: si se interpretan como UTC, todo lo que se
// carga despues de las 21:00 cae en el dia siguiente y se escapa del rango.
const TZ = 'America/Montevideo';
const TZ_OFFSET = '-03:00';

// Resuelve que coleccion (anio) usar para esta request. Mismo criterio que
// routes/inscriptos.js: por defecto el anio activo del panel de Admin, y un
// administrador puede pedir un anio archivado con ?anio=2026.
//
// IMPORTANTE: desde la migracion a colecciones por anio (inscriptos_<anio>)
// NO se puede usar models/Inscripto directo, porque apunta a la coleccion
// legacy 'inscriptos', que quedo vacia despues del rename.
async function resolveInscriptoModel(req) {
  const config = await getConfig();
  const anioActivo = config.anioActivo;
  let anio = anioActivo;

  if (req.query.anio !== undefined && req.user?.role === 'administrador') {
    const anioSolicitado = parseInt(req.query.anio, 10);
    if (!Number.isNaN(anioSolicitado)) {
      anio = anioSolicitado;
    }
  }

  return { Inscripto: getInscriptoModel(anio), anio, anioActivo };
}

// Filtro de fechas comun a todos los endpoints, anclado a la zona horaria
// local en vez de UTC.
function buildDateFilter({ fechaInicio, fechaFin }) {
  if (!fechaInicio || !fechaFin) {
    return {};
  }

  return {
    fechaInscripcion: {
      $gte: new Date(`${fechaInicio}T00:00:00.000${TZ_OFFSET}`),
      $lte: new Date(`${fechaFin}T23:59:59.999${TZ_OFFSET}`)
    }
  };
}

// Métricas de voluntarios con más inscripciones
router.get('/voluntarios', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    const dateFilter = buildDateFilter(req.query);

    // Agregación para obtener métricas de voluntarios
    const voluntariosMetricas = await Inscripto.aggregate([
      // Filtro por fechas si se proporcionan
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
      
      // Agrupar por voluntario (createdBy)
      {
        $group: {
          _id: '$createdBy',
          totalInscripciones: { 
            $sum: {
              $add: [
                1, // Contar la inscripción principal
                { // Sumar hermanos del array hermanosInscriben
                  $cond: {
                    if: { $gt: [{ $size: { $ifNull: ['$hermanosInscriben', []] } }, 0] },
                    then: { $size: { $ifNull: ['$hermanosInscriben', []] } },
                    else: 0
                  }
                }
              ]
            }
          },
          primerInscripcion: { $min: '$fechaInscripcion' },
          ultimaInscripcion: { $max: '$fechaInscripcion' },
          fechasUnicas: {
            $addToSet: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$fechaInscripcion',
                timezone: TZ
              }
            }
          }
        }
      },
      
      // Calcular días activos
      {
        $addFields: {
          diasActivos: { $size: '$fechasUnicas' }
        }
      },
      
      // Lookup para obtener información del usuario
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'usuario'
        }
      },
      
      // Descomponer el array de usuario
      {
        $unwind: '$usuario'
      },
      
      // Se incluye a cualquier usuario activo que haya cargado inscripciones,
      // no solo los de rol 'voluntario': los administradores tambien cargan
      // (importaciones, altas manuales) y antes quedaban fuera del tablero.
      {
        $match: {
          'usuario.activo': true
        }
      },
      
      // Proyectar campos necesarios
      {
        $project: {
          _id: 1,
          nombre: '$usuario.nombre',
          username: '$usuario.username',
          role: '$usuario.role',
          totalInscripciones: 1,
          diasActivos: 1,
          primerInscripcion: 1,
          ultimaInscripcion: 1
        }
      },
      
      // Ordenar por total de inscripciones descendente
      {
        $sort: { totalInscripciones: -1 }
      }
    ]);

    res.json(voluntariosMetricas);
  } catch (error) {
    console.error('Error al obtener métricas de voluntarios:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Métricas de inscripciones por día
router.get('/inscripciones-por-dia', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    const dateFilter = buildDateFilter(req.query);

  // Agregación para obtener inscripciones por día
  const inscripcionesPorDia = await Inscripto.aggregate([
    // Filtro por fechas si se proporcionan
    ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
    
    // Normalizar fecha: usar fechaInscripcion si es Date; si no, usar createdAt si es Date
    {
      $addFields: {
        effectiveFecha: {
          $cond: [
            { $eq: [ { $type: '$fechaInscripcion' }, 'date' ] },
            '$fechaInscripcion',
            {
              $cond: [
                { $eq: [ { $type: '$createdAt' }, 'date' ] },
                '$createdAt',
                null
              ]
            }
          ]
        }
      }
    },
    
    // Descartar documentos sin fecha válida
    { $match: { effectiveFecha: { $ne: null } } },
    
    // Agrupar por día (solo fecha, sin hora)
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$effectiveFecha',
            timezone: TZ
          }
        },
        cantidad: { 
          $sum: {
            $add: [
              1, // Contar la inscripción principal
              { // Sumar hermanos del array hermanosInscriben
                $cond: {
                  if: { $gt: [{ $size: { $ifNull: ['$hermanosInscriben', []] } }, 0] },
                  then: { $size: { $ifNull: ['$hermanosInscriben', []] } },
                  else: 0
                }
              }
            ]
          }
        }
      }
    },
    
    // Renombrar _id a fecha y ordenar
    {
      $project: {
        fecha: '$_id',
        cantidad: 1,
        _id: 0
      }
    },
    
    // Ordenar por fecha
    {
      $sort: { fecha: 1 }
    }
  ]);

    res.json(inscripcionesPorDia);
  } catch (error) {
    console.error('Error al obtener métricas de inscripciones por día:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Métricas generales del sistema
router.get('/generales', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    const dateFilter = buildDateFilter(req.query);

    // Obtener métricas generales
    const [
      totalInscripciones,
      inscripcionesPendientes,
      inscripcionesFinalizadas,
      totalVoluntarios,
      voluntariosActivos
    ] = await Promise.all([
      // Total de inscripciones
      Inscripto.countDocuments(dateFilter),
      
      // Inscripciones pendientes
      Inscripto.countDocuments({ ...dateFilter, estado: 'pendiente' }),
      
      // Inscripciones finalizadas
      Inscripto.countDocuments({ ...dateFilter, estado: 'finalizado' }),
      
      // Total de voluntarios
      User.countDocuments({ role: 'voluntario' }),
      
      // Voluntarios activos
      User.countDocuments({ role: 'voluntario', activo: true })
    ]);

    // Obtener estadísticas por estado
    const estadisticasPorEstado = await Inscripto.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
      {
        $group: {
          _id: '$estado',
          cantidad: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalInscripciones,
      inscripcionesPendientes,
      inscripcionesFinalizadas,
      totalVoluntarios,
      voluntariosActivos,
      estadisticasPorEstado
    });
  } catch (error) {
    console.error('Error al obtener métricas generales:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Métricas de eficiencia por voluntario (inscripciones por día de trabajo)
router.get('/eficiencia-voluntarios', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    const dateFilter = buildDateFilter(req.query);

    // Agregación para calcular eficiencia
    const eficienciaVoluntarios = await Inscripto.aggregate([
      // Filtro por fechas si se proporcionan
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
      
      // Agrupar por voluntario
      {
        $group: {
          _id: '$createdBy',
          totalInscripciones: { $sum: 1 },
          diasTrabajo: {
            $addToSet: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$fechaInscripcion',
                timezone: TZ
              }
            }
          },
          primerInscripcion: { $min: '$fechaInscripcion' },
          ultimaInscripcion: { $max: '$fechaInscripcion' }
        }
      },
      
      // Calcular días únicos de trabajo
      {
        $addFields: {
          diasUnicosTrabajo: { 
            $size: { 
              $ifNull: ['$diasTrabajo', []] 
            } 
          }
        }
      },
      
      // Calcular eficiencia (inscripciones por día)
      {
        $addFields: {
          eficiencia: {
            $cond: {
              if: { $gt: ['$diasUnicosTrabajo', 0] },
              then: { $divide: ['$totalInscripciones', '$diasUnicosTrabajo'] },
              else: 0
            }
          }
        }
      },
      
      // Lookup para obtener información del usuario
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'usuario'
        }
      },
      
      // Descomponer el array de usuario
      {
        $unwind: '$usuario'
      },
      
      // Idem /voluntarios: cualquier usuario activo que haya cargado.
      {
        $match: {
          'usuario.activo': true
        }
      },
      
      // Proyectar campos necesarios
      {
        $project: {
          _id: 1,
          nombre: '$usuario.nombre',
          username: '$usuario.username',
          totalInscripciones: 1,
          diasUnicosTrabajo: 1,
          eficiencia: 1,
          primerInscripcion: 1,
          ultimaInscripcion: 1
        }
      },
      
      // Ordenar por eficiencia descendente
      {
        $sort: { eficiencia: -1 }
      }
    ]);

    res.json(eficienciaVoluntarios);
  } catch (error) {
    console.error('Error al obtener métricas de eficiencia:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Métricas de inscripciones adicionales (con hermanos)
router.get('/inscripciones-adicionales', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    const dateFilter = buildDateFilter(req.query);

    // Agregación para obtener inscripciones con hermanos
    const inscripcionesConHermanos = await Inscripto.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
      
      // Filtrar solo las que tienen hermanos
      {
        $match: {
          $or: [
            { hermanosInscriben: { $exists: true, $not: { $size: 0 } } },
            { 
              $and: [
                { hermano1Nombre: { $exists: true, $ne: '' } },
                { hermano1Nombre: { $ne: null } }
              ]
            }
          ]
        }
      },
      
      // Agregar campo para contar hermanos
      {
        $addFields: {
          cantidadHermanos: {
            $cond: {
              if: { $gt: [{ $size: { $ifNull: ['$hermanosInscriben', []] } }, 0] },
              then: { $size: { $ifNull: ['$hermanosInscriben', []] } },
              else: {
                $add: [
                  { $cond: [{ $and: [{ $ne: ['$hermano1Nombre', null] }, { $ne: ['$hermano1Nombre', ''] }] }, 1, 0] },
                  { $cond: [{ $and: [{ $ne: ['$hermano2Nombre', null] }, { $ne: ['$hermano2Nombre', ''] }] }, 1, 0] },
                  { $cond: [{ $and: [{ $ne: ['$hermano3Nombre', null] }, { $ne: ['$hermano3Nombre', ''] }] }, 1, 0] }
                ]
              }
            }
          },
          // Calcular nombre completo (los virtuales no aplican en aggregation)
          nombreCompletoCalc: {
            $trim: {
              input: {
                $replaceAll: {
                  input: {
                    $concat: [
                      { $ifNull: ['$nombre1', ''] }, ' ',
                      { $ifNull: ['$nombre2', ''] }, ' ',
                      { $ifNull: ['$apellido1', ''] }, ' ',
                      { $ifNull: ['$apellido2', ''] }
                    ]
                  },
                  find: '  ',
                  replacement: ' '
                }
              }
            }
          }
        }
      },
      
      // Proyectar campos necesarios
      {
        $project: {
          numeroInscripcion: 1,
          nombreCompleto: '$nombreCompletoCalc',
          hermanosInscriben: 1,
          cantidadHermanos: 1,
          fechaInscripcion: 1,
          nivel: 1,
          createdBy: 1
        }
      },
      
      // Ordenar por fecha descendente
      {
        $sort: { fechaInscripcion: -1 }
      }
    ]);

    // Contar total de inscripciones adicionales
    const totalInscripcionesAdicionales = inscripcionesConHermanos.reduce((total, inscripcion) => {
      return total + inscripcion.cantidadHermanos;
    }, 0);

    // Separar las que tienen hermanos en el centro (Card 10)
    // Obtener todas las inscripciones que tienen hermanos en el centro
    const inscripcionesConHermanosCentro = await Inscripto.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: dateFilter }] : []),
      
      // Filtrar las que tienen hermanos en el centro (Card 10) por array nuevo o flag legacy
      {
        $match: {
          $or: [
            {
              $and: [
                { tieneHermanosPrimaria: true },
                { hermanosPrimaria: { $exists: true } },
                { hermanosPrimaria: { $ne: null } },
                { hermanosPrimaria: { $not: { $size: 0 } } }
              ]
            },
            { hermanoCentroPrimaria: 'Sí' }
          ]
        }
      },
      
      // Proyectar campos necesarios
      {
        $project: {
          numeroInscripcion: 1,
          // calcular nombre completo dentro del pipeline
          nombreCompleto: {
            $trim: {
              input: {
                $replaceAll: {
                  input: {
                    $concat: [
                      { $ifNull: ['$nombre1', ''] }, ' ',
                      { $ifNull: ['$nombre2', ''] }, ' ',
                      { $ifNull: ['$apellido1', ''] }, ' ',
                      { $ifNull: ['$apellido2', ''] }
                    ]
                  },
                  find: '  ',
                  replacement: ' '
                }
              }
            }
          },
          nivel: 1,
          fechaInscripcion: 1,
          createdBy: 1,
          tieneHermanosPrimaria: 1,
          hermanosPrimaria: 1,
          // legacy fields
          hermanoCentroPrimaria: 1,
          hermanoCentroPrimariaNombre: 1,
          hermanoCentroPrimariaApellido: 1,
          hermanoCentroPrimariaNivel: 1,
          hermanoCentroPrimariaGrupo: 1,
          hermanoCentroPrimariaIngreso: 1
        }
      },
      
      // Ordenar por fecha descendente
      {
        $sort: { fechaInscripcion: -1 }
      }
    ]);

    // Procesar las inscripciones con hermanos en el centro
    const conHermanosCentro = inscripcionesConHermanosCentro.map(i => {
      const hermanos = [];
      
      // Procesar cada hermano en el array hermanosPrimaria
      if (Array.isArray(i.hermanosPrimaria)) {
        i.hermanosPrimaria.forEach(hermano => {
          if (hermano && hermano.nombre && hermano.nombre.trim() !== '') {
            hermanos.push({
              nombre: hermano.nombre.trim(),
              nivel: hermano.nivel || '',
              ci: hermano.ci || '',
              sexo: hermano.sexo || '',
              grupo: hermano.grupo || '',
              ingreso: hermano.ingreso || ''
            });
          }
        });
      }

      // Fallback legacy: construir un registro si no hay array pero el flag antiguo está en "Sí"
      if (hermanos.length === 0 && i.hermanoCentroPrimaria === 'Sí') {
        const nombreLegacy = [i.hermanoCentroPrimariaNombre || '', i.hermanoCentroPrimariaApellido || '']
          .filter(Boolean)
          .join(' ')
          .trim();
        hermanos.push({
          nombre: nombreLegacy || 'Hermano/a',
          nivel: i.hermanoCentroPrimariaNivel || '',
          grupo: i.hermanoCentroPrimariaGrupo || '',
          ingreso: ingresoDesdeEtiqueta(i.hermanoCentroPrimariaIngreso)
        });
      }

      return {
        ...i,
        hermanosInscriben: hermanos,
        cantidadHermanos: hermanos.length
      };
    });

    // Nuevo: contar inscripciones con hermanos en el centro basadas en campo string legacy hermanoCentroPrimaria === "Sí"
    const matchByHermanoCentroPrimaria = {
      ...(Object.keys(dateFilter).length > 0 ? dateFilter : {}),
      hermanoCentroPrimaria: 'Sí'
    };

    const conHermanosCentroCount = await Inscripto.countDocuments(matchByHermanoCentroPrimaria);

    res.json({
      totalAdicionales: totalInscripcionesAdicionales,
      detalles: inscripcionesConHermanos,
      conHermanosCentro: conHermanosCentro,
      conHermanosCentroCount,
      hermanosCentroPorIngreso: contarPorIngreso(conHermanosCentro.flatMap((i) => i.hermanosInscriben))
    });
  } catch (error) {
    console.error('Error al obtener inscripciones adicionales:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
