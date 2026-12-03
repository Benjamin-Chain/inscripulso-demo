const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const os = require('os');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const XLSX = require('xlsx');

const { authorize } = require('../middleware/auth');
const { generateInscriptoPDF } = require('../utils/pdfGenerator');
const { generateInscriptosExcel } = require('../utils/excelGenerator');
const { generateInscriptosSQL } = require('../utils/sqlGenerator');
const { getNextSequence, setSequenceValue } = require('../models/Counter');
const { getConfig } = require('../utils/configCache');
const { getInscriptoModel, getCounterName } = require('../utils/inscriptoYearModel');
const { createFullInscriptosBackup } = require('../utils/backupHelper');
const { etiquetaDeIngreso, ingresoDesdeEtiqueta } = require('../utils/ingresoHermano');
// Solo se usa para leer constantes estáticas (INGRESOS_RELEVANT_FIELDS), que
// son las mismas sin importar el año/colección. NUNCA usar este import
// directamente para leer/guardar datos: usar siempre el modelo que devuelve
// resolveInscriptoModel()/getInscriptoModel(), que apunta a la colección
// del año correcto.
const InscriptoConstants = require('../models/Inscripto');
const { validarIngresosHogar } = require('../utils/ingresos');

const router = express.Router();

// ---------------------------------------------------------------------------
// Traducción de nombres entre el formulario y el modelo.
//
// El formulario y el schema no usan exactamente los mismos nombres para todos
// los campos. Cuando un campo llega con un nombre que el schema no declara,
// Mongoose lo descarta EN SILENCIO: no hay error, la respuesta es 200 y el
// dato simplemente no se guarda. Estas dos funciones son el único lugar donde
// se resuelve esa diferencia.
//
// Hay dos tipos de caso:
//
//  1. Renombres puros: el formulario manda un nombre y el modelo guarda otro,
//     y el formulario no vuelve a leer el nombre original. Se renombra y listo.
//
//  2. Campos espejados: el formulario carga y relee con un nombre, pero los
//     generadores de Excel/PDF/SQL (y los datos ya guardados) usan otro. Se
//     guardan los dos nombres sincronizados: al escribir se copia del nombre
//     del formulario al del export, y al leer se completa el del formulario a
//     partir del del export si viniera vacío (registros viejos).
// ---------------------------------------------------------------------------

const RENOMBRES = {
  barrioOtro: 'barrioAclarar',
  tel: 'telFijo',
  viviendaOtroAclarar: 'viviendaAclarar',
  centroOtroAclarar: 'ultimoCentroAclarar'
};

// nombre que usa el formulario -> nombre que usan los exports
const ESPEJOS = {
  marcaAuto: 'vehiculoMarca',
  modeloAuto: 'vehiculoModelo',
  anioAuto: 'vehiculoAnio',
  marcaMoto: 'motoMarca',
  modeloMoto: 'motoModelo',
  anioMoto: 'motoAnio',
  // La pensión se guardaba como planEquidad: se sigue escribiendo ahí también
  pension: 'planEquidad'
};

const tieneValor = (v) => v !== undefined && v !== null && v !== '';

// Los calcula siempre el servidor (calculateEstratoYCondicionalidad). El
// formulario guarda por secciones y en cada guardado reenvía el valor que tenía
// al cargarse, que para una inscripción recién creada es el "bajo / no
// condicional" inicial: aceptarlo pisaba el cálculo y la inscripción quedaba
// mal clasificada aunque tuviera ingresos altos o estuviera en zona de tolerancia.
const CAMPOS_CALCULADOS = ['estratoSocioeconomico', 'estadoCondicional', 'razonesCondicional'];

function normalizarCamposDelFormulario(body) {
  const data = { ...body };

  CAMPOS_CALCULADOS.forEach((campo) => delete data[campo]);

  for (const [origen, destino] of Object.entries(RENOMBRES)) {
    if (data[origen] !== undefined) {
      data[destino] = data[origen];
      delete data[origen];
    }
  }

  for (const [campoForm, campoExport] of Object.entries(ESPEJOS)) {
    if (data[campoForm] !== undefined) {
      data[campoExport] = data[campoForm];
    }
  }

  // Hermanos en el centro: el formulario usa un booleano + un array; los exports
  // leen hermanoCentroPrimaria y los cuatro campos sueltos del primer hermano.
  if (data.tieneHermanosPrimaria !== undefined) {
    data.hermanoCentroPrimaria = data.tieneHermanosPrimaria ? 'Sí' : 'No';
  }
  if (Array.isArray(data.hermanosPrimaria)) {
    const primero = data.hermanosPrimaria[0] || {};
    data.hermanoCentroPrimariaNombre = primero.nombre || '';
    data.hermanoCentroPrimariaApellido = primero.apellido || '';
    data.hermanoCentroPrimariaNivel = primero.nivel || '';
    data.hermanoCentroPrimariaGrupo = primero.grupo || '';
    data.hermanoCentroPrimariaIngreso = etiquetaDeIngreso(primero.ingreso);
  }

  return data;
}

// Completa los nombres que espera el formulario a partir de los nombres viejos,
// para que una inscripción creada antes de este cambio se pueda retomar sin
// que el formulario muestre las secciones vacías.
function normalizarCamposHaciaElFormulario(obj) {
  if (!obj) return obj;

  for (const [campoForm, campoExport] of Object.entries(ESPEJOS)) {
    if (!tieneValor(obj[campoForm]) && tieneValor(obj[campoExport])) {
      obj[campoForm] = obj[campoExport];
    }
  }

  if (obj.tieneHermanosPrimaria === undefined && tieneValor(obj.hermanoCentroPrimaria)) {
    obj.tieneHermanosPrimaria = obj.hermanoCentroPrimaria === 'Sí';
  }
  if (!Array.isArray(obj.hermanosPrimaria) || obj.hermanosPrimaria.length === 0) {
    if (tieneValor(obj.hermanoCentroPrimariaNombre)) {
      obj.hermanosPrimaria = [{
        nombre: obj.hermanoCentroPrimariaNombre || '',
        apellido: obj.hermanoCentroPrimariaApellido || '',
        nivel: obj.hermanoCentroPrimariaNivel || '',
        grupo: obj.hermanoCentroPrimariaGrupo || '',
        ingreso: ingresoDesdeEtiqueta(obj.hermanoCentroPrimariaIngreso)
      }];
    }
  }

  return obj;
}

// Aviso temprano: si el payload trae campos que el schema no conoce, Mongoose
// los tira sin decir nada. Se loguean para que no se pierda un dato en
// silencio como pasó con zonaTolerancia y los campos de vehículo.
function avisarCamposDesconocidos(data, Modelo, contexto) {
  const internos = new Set(['id', '_id', '__v', 'createdAt', 'updatedAt', 'createdBy', 'anio']);
  const desconocidos = Object.keys(data).filter(
    (k) => !internos.has(k) && !Modelo.schema.path(k)
  );
  if (desconocidos.length > 0) {
    console.warn(
      `[inscriptos] ${contexto}: el formulario mandó campos que el modelo no tiene y se van a descartar: ${desconocidos.join(', ')}`
    );
  }
}


// Campos de la marca "fuera de sorteo": solo los ve y los modifica un
// administrador. Se quitan de lo que llega por POST/PUT (solo escribe el
// endpoint dedicado, así una edición del formulario con datos viejos no pisa
// la marca) y de lo que se devuelve a cualquier otro rol.
const CAMPOS_FUERA_DE_SORTEO = ['fueraDeSorteo', 'fueraDeSorteoMotivo', 'fueraDeSorteoNota'];
const MOTIVOS_FUERA_DE_SORTEO = ['edad', 'sin_interes', 'otro'];

function quitarCamposFueraDeSorteo(obj) {
  CAMPOS_FUERA_DE_SORTEO.forEach((campo) => delete obj[campo]);
  return obj;
}

function ocultarCamposSoloAdmin(obj, req) {
  return req.user?.role === 'administrador' ? obj : quitarCamposFueraDeSorteo(obj);
}


// Resuelve qué colección (año) usar para esta request.
// - Por defecto: el año activo configurado en el panel de Admin.
// - Un administrador puede pedir un año archivado con ?anio=2026.
// - Voluntarios/visitado siempre ven el año activo, aunque manden ?anio=.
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

// Lista los años de inscripción disponibles (colecciones inscriptos_<anio>
// existentes), para que el panel de Admin pueda ofrecer un selector de
// años archivados. Es de solo lectura (listCollections), no toca datos.
router.get('/anios', authorize(['administrador']), async (req, res) => {
  try {
    const config = await getConfig();
    const collections = await mongoose.connection.db.listCollections().toArray();

    const anios = collections
      .map(c => c.name)
      .filter(name => /^inscriptos_\d{4}$/.test(name))
      .map(name => parseInt(name.replace('inscriptos_', ''), 10))
      .sort((a, b) => b - a);

    res.json({ success: true, anios, anioActivo: config.anioActivo });
  } catch (error) {
    console.error('Error listando años de inscripción:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo años disponibles' });
  }
});

// Borra TODAS las inscripciones del año ACTIVO y reinicia su contador a 0
// (la próxima inscripción vuelve a ser la N° 1). Pensado únicamente para el
// período de pruebas antes de que arranquen las inscripciones reales de un
// año — nunca toca años archivados.
//
// Seguridad:
// - Solo administradores.
// - Requiere el body { confirmar: 'BORRAR_TODO_PRUEBAS' } (la UI ya hace su
//   propia doble confirmación antes de llegar acá; esto evita que un
//   request suelto o mal armado borre algo por error).
// - Si se manda cantidadEsperada, se valida que no haya cambiado desde que
//   el admin vio el número en pantalla (por si alguien cargó algo justo en
//   el medio).
// - Se hace un backup completo (Excel + JSON) antes de borrar, igual que
//   cualquier otra migración destructiva del proyecto.
router.delete('/pruebas/reset', authorize(['administrador']), async (req, res) => {
  try {
    const { confirmar, cantidadEsperada } = req.body || {};

    if (confirmar !== 'BORRAR_TODO_PRUEBAS') {
      return res.status(400).json({ success: false, message: 'Falta confirmación explícita' });
    }

    const config = await getConfig();
    const anioActivo = config.anioActivo;
    const Inscripto = getInscriptoModel(anioActivo);

    const total = await Inscripto.countDocuments({});

    if (cantidadEsperada !== undefined && Number(cantidadEsperada) !== total) {
      return res.status(409).json({
        success: false,
        message: `La cantidad cambió: ahora hay ${total} inscripciones (se esperaban ${cantidadEsperada}). Volvé a intentar para ver el número actualizado antes de confirmar.`,
        total
      });
    }

    if (total === 0) {
      return res.json({
        success: true,
        message: `No había inscripciones para borrar en el año ${anioActivo}.`,
        deleted: 0,
        anio: anioActivo
      });
    }

    // Backup de seguridad antes de borrar
    await createFullInscriptosBackup(Inscripto);

    await Inscripto.deleteMany({});
    await setSequenceValue(getCounterName(anioActivo), 0);

    res.json({
      success: true,
      message: `Se borraron ${total} inscripciones del año ${anioActivo} y se reinició el contador (la próxima inscripción será la N° 1).`,
      deleted: total,
      anio: anioActivo
    });
  } catch (error) {
    console.error('Error reseteando inscripciones de prueba:', error);
    res.status(500).json({ success: false, message: 'Error reseteando inscripciones de prueba' });
  }
});

// Configure multer for file uploads
const upload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.originalname.endsWith('.xlsx') ||
        file.originalname.endsWith('.xls')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls)'), false);
    }
  }
});

// Obtener todos los inscriptos (filtrado según rol)
router.get('/', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { Inscripto, anio, anioActivo } = await resolveInscriptoModel(req);
    let query = {};

    // NOTE: All users (admin, voluntario, visitado) can see all inscriptos
    // The frontend will handle the "Mis inscripciones" filter with the toggle
    // and will disable edit/delete buttons based on permissions

    // Headers informativos (no rompen nada si el frontend los ignora): le
    // permiten a la UI mostrar "estás viendo el año X" y saber cuál es el
    // año activo real, para armar el selector de años archivados.
    res.set('X-Anio-Consultado', String(anio));
    res.set('X-Anio-Activo', String(anioActivo));

    const inscriptos = await Inscripto.find(query)
      .populate('createdBy', 'nombre username')
      .sort({ numeroInscripcion: 1 }); // Sort by numeroInscripcion ascending (menor a mayor)

    // Add id field for frontend compatibility
    const inscriptosWithId = inscriptos.map(inscripto => {
      const obj = ocultarCamposSoloAdmin(normalizarCamposHaciaElFormulario(inscripto.toObject()), req);
      obj.id = inscripto._id.toString();
      return obj;
    });

    res.json(inscriptosWithId);
  } catch (error) {
    console.error('Error getting inscriptos:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo inscriptos' });
  }
});

// Crear un nuevo inscripto
router.post('/', authorize(['administrador', 'voluntario']), async (req, res) => {
  try {
    // Las inscripciones nuevas SIEMPRE van al año activo, sin importar qué
    // ?anio= venga en la query (eso solo aplica para consultar archivados).
    const config = await getConfig();
    const anioActivo = config.anioActivo;
    const Inscripto = getInscriptoModel(anioActivo);

    const mappedData = normalizarCamposDelFormulario(req.body);
    avisarCamposDesconocidos(mappedData, Inscripto, 'crear inscripción');
    quitarCamposFueraDeSorteo(mappedData);

    const ingresos = validarIngresosHogar(mappedData.ingresosAclarar);
    if (!ingresos.isValid) {
      return res.status(400).json({ success: false, message: ingresos.message });
    }

    // Get the next auto-incremental number atómicamente (evita duplicados
    // si dos inscripciones se crean al mismo tiempo). El contador es propio
    // de cada año, así que arranca en 1 cada vez que cambia el año activo.
    const nextNumero = await getNextSequence(getCounterName(anioActivo));

    const inscriptoData = {
      ...mappedData,
      numeroInscripcion: nextNumero,
      createdBy: req.user.id,
      estado: mappedData.estado || 'pendiente'
    };

    const inscripto = new Inscripto(inscriptoData);

    // Calculate estrato and condicionalidad automatically, usando los
    // límites de ingreso configurados actualmente (panel de Admin)
    inscripto.calculateEstratoYCondicionalidad(config.estratoLimits);

    await inscripto.save();

    // Populate para devolver datos completos
    await inscripto.populate('createdBy', 'nombre username');
    
    // Add id field for frontend compatibility
    const inscriptoWithId = ocultarCamposSoloAdmin(normalizarCamposHaciaElFormulario(inscripto.toObject()), req);
    inscriptoWithId.id = inscripto._id.toString();
    
    res.status(201).json(inscriptoWithId);

  } catch (error) {
    console.error('Error creating inscripto:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos de inscripción inválidos',
        errors: error.errors 
      });
    }
    res.status(500).json({ success: false, message: 'Error creando inscripción' });
  }
});

// Obtener un inscripto por ID (puede ser _id de MongoDB o numeroInscripcion)
router.get('/:id', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { id } = req.params;
    const { Inscripto } = await resolveInscriptoModel(req);

    let query;

    // Check if id is a valid MongoDB ObjectId (24 hex characters)
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: id };
    } else {
      // Otherwise, treat it as numeroInscripcion
      query = { numeroInscripcion: parseInt(id) };
    }

    // NOTE: All users can view any inscripto
    // The frontend will handle edit/delete permissions based on role and ownership

    const inscripto = await Inscripto.findOne(query).populate('createdBy', 'nombre username');
    
    if (!inscripto) {
      return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
    }
    
    // Add id field for frontend compatibility
    const inscriptoWithId = ocultarCamposSoloAdmin(normalizarCamposHaciaElFormulario(inscripto.toObject()), req);
    inscriptoWithId.id = inscripto._id.toString();
    
    res.json(inscriptoWithId);
  } catch (error) {
    console.error('Error getting inscripto:', error);
    res.status(500).json({ success: false, message: 'Error obteniendo inscripto' });
  }
});

// Editar un inscripto existente
router.put('/:id', authorize(['administrador', 'voluntario']), async (req, res) => {
  try {
    const { id } = req.params;
    const { Inscripto } = await resolveInscriptoModel(req);

    let query;

    // Check if id is a valid MongoDB ObjectId (24 hex characters)
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: id };
    } else {
      // Otherwise, treat it as numeroInscripcion
      query = { numeroInscripcion: parseInt(id) };
    }

    // Buscar el inscripto
    const inscripto = await Inscripto.findOne(query);
    if (!inscripto) {
      return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
    }
    
    // Verificar permisos: voluntarios solo pueden editar sus propias inscripciones,
    // las que crearon o las que tienen asignadas como "Voluntario/a que inscribe"
    // (misma regla que canEdit en el frontend, ver AuthContext)
    const esCreador = inscripto.createdBy?.toString() === req.user.id;
    const esFuncionario = !!inscripto.funcionario && inscripto.funcionario === req.user.username;
    if (req.user.role === 'voluntario' && !esCreador && !esFuncionario) {
      return res.status(403).json({ 
        success: false, 
        message: 'No tienes permisos para editar esta inscripción' 
      });
    }
    
    const mappedData = normalizarCamposDelFormulario(req.body);
    avisarCamposDesconocidos(mappedData, Inscripto, `editar inscripción ${id}`);
    quitarCamposFueraDeSorteo(mappedData);

    // Solo se valida si el monto cambió: así una inscripción vieja con un valor
    // mal cargado ("35.000") puede seguir editándose por otros motivos hasta
    // que alguien lo corrija.
    if (String(mappedData.ingresosAclarar ?? '') !== String(inscripto.ingresosAclarar ?? '')) {
      const ingresos = validarIngresosHogar(mappedData.ingresosAclarar);
      if (!ingresos.isValid) {
        return res.status(400).json({ success: false, message: ingresos.message });
      }
    }

    // Don't allow updating numeroInscripcion
    delete mappedData.numeroInscripcion;

    // El formulario reenvía el documento entero tal cual lo recibió del GET,
    // incluidos los campos internos de Mongo. Eso es un problema con `__v`:
    // al copiarlo con Object.assign, el save() arma su filtro de versión con
    // el __v que el formulario tenía cargado, no con el real de la base.
    // Como el documento tiene campos array (razonesCondicional), cada save
    // incrementa __v del lado del servidor; a partir de la segunda edición de
    // la misma pantalla el filtro deja de matchear y Mongoose tira
    // VersionError ("No matching document found ... version 0"). Ni __v ni el
    // resto de estos campos se editan nunca desde el formulario, así que se
    // descartan antes de tocar el documento.
    ['_id', 'id', '__v', 'createdAt', 'updatedAt', 'createdBy', 'anio'].forEach(
      (campo) => delete mappedData[campo]
    );

    // Detectar si esta edición realmente toca campos que afectan el
    // estrato/condicionalidad. Esto es aparte del recálculo masivo que se
    // dispara desde routes/config.js cuando el admin cambia los límites de
    // ingresos (ver recalcularEstratoAnioActivo): acá solo evitamos que
    // editar, por ejemplo, un teléfono, reclasifique de paso la inscripción
    // con los límites vigentes en este momento sin que nadie lo haya pedido.
    const camposRelevantesEstrato = InscriptoConstants.INGRESOS_RELEVANT_FIELDS;
    const cambioAlgoRelevante = camposRelevantesEstrato.some(field => {
      if (!Object.prototype.hasOwnProperty.call(mappedData, field)) return false;
      const valorAnterior = inscripto[field];
      const valorNuevo = mappedData[field];
      // Comparación simple (suficiente para strings/booleans de estos campos)
      return String(valorAnterior ?? '') !== String(valorNuevo ?? '');
    });

    // Update inscripto fields first
    Object.assign(inscripto, mappedData);

    if (cambioAlgoRelevante) {
      // Recalcular con los límites vigentes AHORA (no los que regían cuando
      // se creó la inscripción), porque el usuario está editando esos
      // campos en el presente.
      const config = await getConfig();
      inscripto.calculateEstratoYCondicionalidad(config.estratoLimits);
    }

    // Save and populate
    await inscripto.save();
    const updatedInscripto = await Inscripto.findById(inscripto._id)
      .populate('createdBy', 'nombre username');
    
    // Add id field for frontend compatibility
    const inscriptoWithId = ocultarCamposSoloAdmin(normalizarCamposHaciaElFormulario(updatedInscripto.toObject()), req);
    inscriptoWithId.id = updatedInscripto._id.toString();
    
    res.json(inscriptoWithId);

  } catch (error) {
    console.error('Error updating inscripto:', error);
    if (error.name === 'VersionError') {
      // Alguien (u otra pestaña) guardó el mismo inscripto en el medio.
      return res.status(409).json({
        success: false,
        message: 'La inscripción fue modificada por otra persona mientras la editabas. Recargá la ficha y volvé a aplicar los cambios.'
      });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos de inscripción inválidos',
        errors: error.errors 
      });
    }
    res.status(500).json({ success: false, message: 'Error actualizando inscripción' });
  }
});

// Marcar / desmarcar una inscripción como "fuera de sorteo" (solo admin).
// Body: { fueraDeSorteo: boolean, motivo?: 'edad' | 'sin_interes' | 'otro', nota?: string }
// Respeta ?anio= (admin) como el resto de las rutas. Una inscripción marcada
// no entra al sorteo (ver routes/sorteo.js); no se borra ni cambia de estado.
router.patch('/:id/fuera-de-sorteo', authorize(['administrador']), async (req, res) => {
  try {
    const { id } = req.params;
    const { fueraDeSorteo, motivo, nota } = req.body || {};
    const { Inscripto } = await resolveInscriptoModel(req);

    if (typeof fueraDeSorteo !== 'boolean') {
      return res.status(400).json({ success: false, message: 'fueraDeSorteo debe ser true o false' });
    }
    if (fueraDeSorteo && !MOTIVOS_FUERA_DE_SORTEO.includes(motivo)) {
      return res.status(400).json({ success: false, message: 'Indicá el motivo (edad, sin interés u otro)' });
    }

    const query = /^[0-9a-fA-F]{24}$/.test(id) ? { _id: id } : { numeroInscripcion: parseInt(id, 10) };
    const inscripto = await Inscripto.findOne(query);
    if (!inscripto) {
      return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
    }

    inscripto.fueraDeSorteo = fueraDeSorteo;
    inscripto.fueraDeSorteoMotivo = fueraDeSorteo ? motivo : '';
    inscripto.fueraDeSorteoNota = fueraDeSorteo && typeof nota === 'string' ? nota.trim().slice(0, 300) : '';
    await inscripto.save();

    res.json({
      success: true,
      id: inscripto._id.toString(),
      fueraDeSorteo: inscripto.fueraDeSorteo,
      fueraDeSorteoMotivo: inscripto.fueraDeSorteoMotivo,
      fueraDeSorteoNota: inscripto.fueraDeSorteoNota
    });
  } catch (error) {
    console.error('Error marcando fuera de sorteo:', error);
    res.status(500).json({ success: false, message: 'Error actualizando la inscripción' });
  }
});

// Eliminar un inscripto
router.delete('/:id', authorize(['administrador']), async (req, res) => {
  try {
    const { id } = req.params;
    const { Inscripto } = await resolveInscriptoModel(req);

    let query;
    
    // Check if id is a valid MongoDB ObjectId (24 hex characters)
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: id };
    } else {
      // Otherwise, treat it as numeroInscripcion
      query = { numeroInscripcion: parseInt(id) };
    }
    
    // Buscar el inscripto
    const inscripto = await Inscripto.findOne(query);
    if (!inscripto) {
      return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
    }
    
    // NOTE: Only administrators can delete inscriptos
    // This is enforced by the authorize(['administrador']) middleware above
    
    // Eliminar inscripto
    await Inscripto.findByIdAndDelete(inscripto._id);
    res.json(inscripto);

  } catch (error) {
    console.error('Error deleting inscripto:', error);
    res.status(500).json({ success: false, message: 'Error eliminando inscripción' });
  }
});

// Export routes
router.get('/export/pdf', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { id } = req.query;
    const { Inscripto } = await resolveInscriptoModel(req);

    if (id) {
      // Export single inscripto
      let query;
      
      // Check if id is a valid MongoDB ObjectId
      if (/^[0-9a-fA-F]{24}$/.test(id)) {
        query = { _id: id };
      } else {
        query = { numeroInscripcion: parseInt(id) };
      }
      
      // Voluntarios solo pueden exportar sus propias inscripciones
      if (req.user.role === 'voluntario') {
        query.createdBy = req.user.id;
      }
      
      const inscripto = await Inscripto.findOne(query);
      
      if (!inscripto) {
        return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
      }
      
      // Generate PDF
      const fileName = `inscripcion_${inscripto.numeroInscripcion || inscripto._id}.pdf`;
      const outputPath = path.join(os.tmpdir(), fileName);
      
      await generateInscriptoPDF(inscripto, outputPath);
      
      // Send file
      res.download(outputPath, fileName, (err) => {
        if (err) {
          console.error('Error sending PDF:', err);
        }
        // Clean up temp file
        fs.unlink(outputPath, (unlinkErr) => {
          if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
        });
      });
      
    } else {
      // Export all inscriptos (combine multiple PDFs or create a summary)
      // For now, return error asking for specific ID
      return res.status(400).json({ 
        success: false, 
        message: 'Por favor especifica un ID de inscripto en el query parameter "id"' 
      });
    }
    
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    res.status(500).json({ success: false, message: 'Error generando PDF' });
  }
});

// Export all inscriptos to Excel
router.get('/export/excel', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    let query = {};

    // Voluntarios solo pueden exportar sus propias inscripciones
    if (req.user.role === 'voluntario') {
      query.createdBy = req.user.id;
    }
    
    // Get all inscriptos
    const inscriptos = await Inscripto.find(query).populate('createdBy', 'nombre username').sort({ numeroInscripcion: 1 });
    
    if (inscriptos.length === 0) {
      return res.status(404).json({ success: false, message: 'No hay inscriptos para exportar' });
    }
    
    // Generate Excel
    const fileName = `inscriptos_${new Date().toISOString().split('T')[0]}.xlsx`;
    const outputPath = path.join(os.tmpdir(), fileName);
    
    await generateInscriptosExcel(inscriptos, outputPath);
    
    // Send file
    res.download(outputPath, fileName, (err) => {
      if (err) {
        console.error('Error sending Excel:', err);
      }
      // Clean up temp file
      fs.unlink(outputPath, (unlinkErr) => {
        if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
      });
    });
    
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    res.status(500).json({ success: false, message: 'Error generando Excel' });
  }
});

// Export all inscriptos as individual PDFs in a ZIP file
router.get('/export/pdf-zip', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    let query = {};

    // Voluntarios solo pueden exportar sus propias inscripciones
    if (req.user.role === 'voluntario') {
      query.createdBy = req.user.id;
    }
    
    // Get all inscriptos
    const inscriptos = await Inscripto.find(query).populate('createdBy', 'nombre username').sort({ numeroInscripcion: 1 });
    
    if (inscriptos.length === 0) {
      return res.status(404).json({ success: false, message: 'No hay inscriptos para exportar' });
    }
    
    // Create ZIP archive
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });
    
    const zipFileName = `inscripciones_${new Date().toISOString().split('T')[0]}.zip`;
    
    // Set response headers
    res.attachment(zipFileName);
    res.setHeader('Content-Type', 'application/zip');
    
    // Pipe archive data to response
    archive.pipe(res);
    
    // Track temp files to clean up
    const tempFiles = [];
    
    // Generate PDF for each inscripto and add to ZIP
    for (const inscripto of inscriptos) {
      const fileName = `inscripcion_${inscripto.numeroInscripcion || inscripto._id}.pdf`;
      const outputPath = path.join(os.tmpdir(), `${Date.now()}_${fileName}`);
      tempFiles.push(outputPath);
      
      await generateInscriptoPDF(inscripto, outputPath);
      archive.file(outputPath, { name: fileName });
    }
    
    // Finalize archive
    await archive.finalize();
    
    // Clean up temp files after sending
    res.on('finish', () => {
      tempFiles.forEach(file => {
        fs.unlink(file, (err) => {
          if (err) console.error('Error deleting temp file:', err);
        });
      });
    });
    
  } catch (error) {
    console.error('Error exporting to PDF ZIP:', error);
    res.status(500).json({ success: false, message: 'Error generando ZIP de PDFs' });
  }
});

// Export all inscriptos in a single PDF file
router.get('/export/pdf-all', authorize(['administrador', 'voluntario', 'visitado']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);
    let query = {};

    // Voluntarios solo pueden exportar sus propias inscripciones
    if (req.user.role === 'voluntario') {
      query.createdBy = req.user.id;
    }
    
    // Get all inscriptos
    const inscriptos = await Inscripto.find(query).populate('createdBy', 'nombre username').sort({ numeroInscripcion: 1 });
    
    if (inscriptos.length === 0) {
      return res.status(404).json({ success: false, message: 'No hay inscriptos para exportar' });
    }
    
    const { PDFDocument: PDFLibDocument } = require('pdf-lib');
    const fileName = `todas_las_inscripciones_${new Date().toISOString().split('T')[0]}.pdf`;
    const outputPath = path.join(os.tmpdir(), fileName);
    
    // Create a new combined PDF document
    const combinedPdf = await PDFLibDocument.create();
    
    // Add cover page using pdfkit
    const PDFDocument = require('pdfkit');
    const coverPath = path.join(os.tmpdir(), `cover_${Date.now()}.pdf`);
    const logoPath = path.join(__dirname, '..', 'assets', 'logo.png');
    
    const coverDoc = new PDFDocument({ size: 'A4', margin: 50 });
    const coverStream = fs.createWriteStream(coverPath);
    coverDoc.pipe(coverStream);
    
    if (fs.existsSync(logoPath)) {
      coverDoc.image(logoPath, 50, 50, { width: 100 });
    }
    coverDoc.fontSize(24).font('Helvetica-Bold').text('Centro Educativo Demo', 50, 170);
    coverDoc.fontSize(18).font('Helvetica').text('Listado de Inscripciones', 50, 200);
    coverDoc.fontSize(12).text(`Total de inscripciones: ${inscriptos.length}`, 50, 230);
    coverDoc.fontSize(10).text(`Generado: ${new Date().toLocaleString('es-UY')}`, 50, 250);
    coverDoc.end();
    
    await new Promise((resolve, reject) => {
      coverStream.on('finish', resolve);
      coverStream.on('error', reject);
    });
    
    // Add cover page to combined PDF
    const coverPdfBytes = fs.readFileSync(coverPath);
    const coverPdfDoc = await PDFLibDocument.load(coverPdfBytes);
    const [coverPage] = await combinedPdf.copyPages(coverPdfDoc, [0]);
    combinedPdf.addPage(coverPage);
    fs.unlinkSync(coverPath);
    
    // Array to store temp file paths for cleanup
    const tempFiles = [];
    
    // Generate and add each inscripto's PDF
    for (let i = 0; i < inscriptos.length; i++) {
      const inscripto = inscriptos[i];
      
      // Generate individual PDF for this inscripto
      const tempPDFPath = path.join(os.tmpdir(), `temp_inscripto_${Date.now()}_${i}.pdf`);
      await generateInscriptoPDF(inscripto, tempPDFPath);
      tempFiles.push(tempPDFPath);
      
      // Load the individual PDF
      const pdfBytes = fs.readFileSync(tempPDFPath);
      const pdf = await PDFLibDocument.load(pdfBytes);
      
      // Copy all pages from the individual PDF to the combined PDF
      const pageCount = pdf.getPageCount();
      const pages = await combinedPdf.copyPages(pdf, Array.from({ length: pageCount }, (_, idx) => idx));
      
      pages.forEach(page => {
        combinedPdf.addPage(page);
      });
    }
    
    // Save the combined PDF
    const pdfBytes = await combinedPdf.save();
    fs.writeFileSync(outputPath, pdfBytes);
    
    // Clean up all temp files
    tempFiles.forEach(tempFile => {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }
    });
    
    // Send file
    res.download(outputPath, fileName, (err) => {
      if (err) {
        console.error('Error sending combined PDF:', err);
      }
      // Clean up temp file
      fs.unlink(outputPath, (unlinkErr) => {
        if (unlinkErr) console.error('Error deleting temp file:', unlinkErr);
      });
    });
    
  } catch (error) {
    console.error('Error exporting to combined PDF:', error);
    res.status(500).json({ success: false, message: 'Error generando PDF combinado' });
  }
});

// Export all inscriptos to SQL file (Administrators only)
router.get('/export/sql', authorize(['administrador']), async (req, res) => {
  try {
    const { Inscripto } = await resolveInscriptoModel(req);

    // Get all inscriptos
    const inscriptos = await Inscripto.find({}).populate('createdBy', 'nombre username').sort({ numeroInscripcion: 1 });
    
    if (inscriptos.length === 0) {
      return res.status(404).json({ success: false, message: 'No hay inscriptos para exportar' });
    }
    
    // Generate SQL content
    const sqlContent = generateInscriptosSQL(inscriptos);
    
    // Create filename with timestamp
    const fileName = `inscriptos_backup_${new Date().toISOString().split('T')[0]}.sql`;
    
    // Set response headers for file download
    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    
    // Send SQL content
    res.send(sqlContent);
    
  } catch (error) {
    console.error('Error exporting to SQL:', error);
    res.status(500).json({ success: false, message: 'Error generando archivo SQL' });
  }
});

// Import inscriptos from Excel file
router.post('/import/excel', authorize(['administrador']), upload.single('excelFile'), (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        success: false, 
        message: 'El archivo es demasiado grande. Máximo 10MB.' 
      });
    }
  }
  if (error) {
    return res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
  next();
}, async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No se encontró archivo Excel'
      });
    }

    // Igual que en la creación manual: la importación siempre carga al año
    // activo, nunca a un año archivado.
    const importSystemConfigInicial = await getConfig();
    const Inscripto = getInscriptoModel(importSystemConfigInicial.anioActivo);

    const excelFile = req.file;
    
    // Validate file type
    if (!excelFile.originalname.endsWith('.xlsx') && !excelFile.originalname.endsWith('.xls')) {
      return res.status(400).json({ 
        success: false, 
        message: 'El archivo debe ser un Excel (.xlsx o .xls)' 
      });
    }

    // Parse Excel file
    const workbook = XLSX.readFile(excelFile.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (jsonData.length < 2) {
      return res.status(400).json({ 
        success: false, 
        message: 'El archivo Excel no contiene datos válidos' 
      });
    }

    // Get headers (first row)
    const headers = jsonData[0];
    const dataRows = jsonData.slice(1);

    // Map Excel columns to database fields
    const fieldMapping = {
      'Número Inscripción': 'numeroInscripcion',
      'Estado': 'estado',
      'Fecha Inscripción': 'fechaInscripcion',
      'Primer Nombre': 'nombre1',
      'Segundo Nombre': 'nombre2',
      'Primer Apellido': 'apellido1',
      'Segundo Apellido': 'apellido2',
      'Fecha Nacimiento': 'fechaNacimiento',
      'Sexo': 'sexo',
      'CI': 'ci',
      'Domicilio': 'domicilio',
      'Barrio': 'barrio',
      'Barrio Aclaración': 'barrioAclarar',
      'Fuera de Zona': 'fueraDeZona',
      'Tel. Fijo': 'telFijo',
      'Celular 1': 'cel1',
      'Celular 2': 'cel2',
      'Celular 3': 'cel3',
      'Persona que Inscribe': 'inscriptor',
      'Parentesco': 'parentesco',
      'Ed. Inicial 2024': 'escuelaAnioActual',
      'Centro Extendido': 'escuelaAnioActualExtendido',
      'Último que Cursó': 'escuelaUltimo',
      'Último Centro': 'ultimoCentro',
      'Último Centro Aclaración': 'ultimoCentroAclarar',
      'Tipo Centro (Público/Privado)': 'escuelaP',
      'Necesidades Educativas': 'necesidadesEducativas',
      'Necesidades Educativas Aclaración': 'necesidadesEducativasAclarar',
      'Centro CAIF': 'caif',
      'CAIF Inicio': 'caifInicio',
      'CAIF Fin': 'caifFin',
      'Club de Niños': 'clubNinos',
      'Club Niños Inicio': 'clubNinosInicio',
      'Club Niños Fin': 'clubNinosFin',
      'Club Deportivo': 'clubDeportivo',
      'Club Deportivo Inicio': 'clubDeportivoInicio',
      'Club Deportivo Fin': 'clubDeportivoFin',
      'Centro Educativo Recreativo': 'centroEducativoRecreativo',
      'Centro Educativo Recreativo Inicio': 'centroEducativoRecreativoInicio',
      'Centro Educativo Recreativo Fin': 'centroEducativoRecreativoFin',
      'Monoparental': 'monoparental',
      'Madre': 'madre',
      'Padre': 'padre',
      'Madrastra': 'madrastra',
      'Padrastro': 'padrastro',
      'Abuelo Materno': 'abueloMaterno',
      'Abuela Materna': 'abuelaMaterna',
      'Abuelo Paterno': 'abueloPaterno',
      'Abuela Paterna': 'abuelaPaterna',
      'Hermanos': 'hermanos',
      'Hermanas': 'hermanas',
      'Otros Adultos': 'otrosAdultos',
      'Otros Menores': 'otrosMenores',
      'Aclaraciones Hogar': 'aclaracionesHogar',
      'Tipo de Vivienda': 'tipoVivienda',
      'Vivienda Aclaración': 'viviendaAclarar',
      'Servicios Básicos': 'serviciosBasicos',
      'Servicios Básicos Aclaración': 'serviciosBasicosAclarar',
      'Ingresos del Hogar': 'ingresosHogar',
      'Ingresos del Hogar Aclaración': 'ingresosHogarAclarar',
      'Trabajo de la Madre': 'trabajoMadre',
      'Trabajo de la Madre Aclaración': 'trabajoMadreAclarar',
      'Trabajo del Padre': 'trabajoPadre',
      'Trabajo del Padre Aclaración': 'trabajoPadreAclarar',
      'Otro Responsable': 'otroResponsable',
      'Otro Responsable Aclaración': 'otroResponsableAclarar',
      'Otro Responsable Nivel': 'otroResponsableNivel',
      'Propuesta Educativa': 'propuestaEducativa',
      'Extensión Horaria': 'extensionHoraria',
      'Cercanía': 'cercania',
      'Seguridad': 'seguridad',
      'Otra Razón': 'otraRazon',
      'Otra Razón Aclarar': 'otraRazonAclarar',
      'Último Año Centro Estudios': 'ultimoAnioCentroEstudios',
      'Trabajo Futuro': 'trabajoFuturo',
      'Trabajo Futuro Tipo': 'trabajoFuturoTipo',
      'Cómo se sintió en el Jardín': 'sentimientoJardin',
      'Qué le gusta del Jardín': 'gustaDelJardin',
      'Cantidad Hermanos Inscriben': 'cantidadHermanosInscriben',
      'Hermano 1 Nombre': 'hermano1Nombre',
      'Hermano 1 Nivel': 'hermano1Nivel',
      'Hermano 1 Cédula': 'hermano1Cedula',
      'Hermano 2 Nombre': 'hermano2Nombre',
      'Hermano 2 Nivel': 'hermano2Nivel',
      'Hermano 2 Cédula': 'hermano2Cedula',
      'Hermano 3 Nombre': 'hermano3Nombre',
      'Hermano 3 Nivel': 'hermano3Nivel',
      'Hermano 3 Cédula': 'hermano3Cedula',
      'Hermano Centro Primaria': 'hermanoCentroPrimaria',
      'Hermano Centro Primaria Nombre': 'hermanoCentroPrimariaNombre',
      'Hermano Centro Primaria Apellido': 'hermanoCentroPrimariaApellido',
      'Hermano Centro Primaria Nivel': 'hermanoCentroPrimariaNivel',
      'Hermano Centro Primaria Grupo': 'hermanoCentroPrimariaGrupo',
      'Hermano Centro Primaria Ingreso': 'hermanoCentroPrimariaIngreso',
      'Funcionario': 'funcionario',
      'Observaciones': 'observaciones'
    };

    // Create column index mapping
    const columnIndexMap = {};
    headers.forEach((header, index) => {
      if (fieldMapping[header]) {
        columnIndexMap[fieldMapping[header]] = index;
      }
    });

    let imported = 0;
    let skipped = 0;
    const errors = [];

    // Process each row
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      
      try {
        // Skip empty rows
        if (!row || row.every(cell => !cell || cell.toString().trim() === '')) {
          continue;
        }

        // Build inscripto data
        const inscriptoData = {};
        
        // Map each field
        for (const fieldName of Object.keys(columnIndexMap)) {
          const columnIndex = columnIndexMap[fieldName];
          if (columnIndex < row.length && row[columnIndex] !== undefined && row[columnIndex] !== '') {
            let value = row[columnIndex];
            
            // Handle specific field types
            if (fieldName === 'numeroInscripcion') {
              value = parseInt(value);
              if (isNaN(value)) {
                throw new Error(`Número de inscripción inválido: ${value}`);
              }
            } else if (fieldName === 'fechaInscripcion') {
              // Handle date conversion
              if (typeof value === 'number') {
                // Excel date serial number
                const date = new Date((value - 25569) * 86400 * 1000);
                value = date.toISOString();
              } else if (typeof value === 'string') {
                // Try different date formats
                let parsedDate;
                if (value.includes('/')) {
                  // DD/MM/YYYY format
                  const parts = value.split('/');
                  if (parts.length === 3) {
                    parsedDate = new Date(parts[2], parts[1] - 1, parts[0]);
                  }
                } else {
                  parsedDate = new Date(value);
                }
                
                if (parsedDate && !isNaN(parsedDate.getTime())) {
                  value = parsedDate.toISOString();
                } else {
                  // If date parsing fails, use current date
                  value = new Date().toISOString();
                }
              }
            } else if (fieldName === 'fechaNacimiento') {
              // Handle date conversion
              if (typeof value === 'number') {
                const date = new Date((value - 25569) * 86400 * 1000);
                value = date.toISOString().split('T')[0];
              } else if (typeof value === 'string') {
                // Try different date formats
                let parsedDate;
                if (value.includes('/')) {
                  // DD/MM/YYYY format
                  const parts = value.split('/');
                  if (parts.length === 3) {
                    parsedDate = new Date(parts[2], parts[1] - 1, parts[0]);
                  }
                } else {
                  parsedDate = new Date(value);
                }
                
                if (parsedDate && !isNaN(parsedDate.getTime())) {
                  value = parsedDate.toISOString().split('T')[0];
                } else {
                  // If date parsing fails, skip this field
                  continue; // Skip this field mapping
                }
              }
            } else if (fieldName === 'caif' || fieldName === 'clubNinos' || fieldName === 'clubDeportivo' || 
                       fieldName === 'centroEducativoRecreativo' || fieldName === 'monoparental' || 
                       fieldName === 'hermanoCentroPrimaria') {
              // Handle boolean fields
              value = value === 'Sí' || value === 'SI' || value === 'sí' || value === 'si' || 
                      value === 'Yes' || value === 'yes' || value === 'TRUE' || value === 'true' || 
                      value === 1 || value === '1';
            }
            
            inscriptoData[fieldName] = value;
          }
        }

        // Validate required fields
        if (!inscriptoData.numeroInscripcion) {
          throw new Error('Número de inscripción es requerido');
        }

        if (!inscriptoData.ci) {
          throw new Error('Cédula de identidad es requerida');
        }

        if (!inscriptoData.nombre1) {
          throw new Error('Primer nombre es requerido');
        }

        if (!inscriptoData.apellido1) {
          throw new Error('Primer apellido es requerido');
        }

        // Check if numeroInscripcion already exists
        const existingInscripto = await Inscripto.findOne({ 
          numeroInscripcion: inscriptoData.numeroInscripcion 
        });

        if (existingInscripto) {
          skipped++;
          errors.push(`Fila ${i + 2}: Número de inscripción ${inscriptoData.numeroInscripcion} ya existe`);
          continue;
        }

        // Check if CI already exists
        const existingCI = await Inscripto.findOne({ ci: inscriptoData.ci });
        if (existingCI) {
          skipped++;
          errors.push(`Fila ${i + 2}: Cédula ${inscriptoData.ci} ya existe`);
          continue;
        }

        // Set default values
        inscriptoData.estado = inscriptoData.estado || 'pendiente';
        inscriptoData.fechaInscripcion = inscriptoData.fechaInscripcion || new Date();
        inscriptoData.createdBy = req.user.id;

        // Create inscripto
        const inscripto = new Inscripto(inscriptoData);

        // Calculate estrato and condicionalidad automatically
        const importConfig = await getConfig();
        inscripto.calculateEstratoYCondicionalidad(importConfig.estratoLimits);

        await inscripto.save();
        imported++;

      } catch (error) {
        skipped++;
        errors.push(`Fila ${i + 2}: ${error.message}`);
      }
    }

    // Clean up temp file
    fs.unlinkSync(excelFile.path);

    res.json({
      success: true,
      message: 'Importación completada',
      imported,
      skipped,
      errors: errors.slice(0, 10) // Limit errors to first 10
    });

  } catch (error) {
    console.error('Error importing Excel:', error);
    
    // Clean up temp file if it exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting temp file:', unlinkError);
      }
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Error procesando archivo Excel' 
    });
  }
});

module.exports = router;
