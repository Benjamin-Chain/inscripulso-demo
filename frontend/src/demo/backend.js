// Backend simulado para la demo pública en GitHub Pages.
//
// Intercepta los fetch a /api/* y los resuelve en el navegador con las mismas
// rutas y respuestas que el servidor Express: autenticación por roles, CRUD de
// inscripciones con cálculo de estrato, configuración con historial, usuarios,
// métricas y sorteo (este último es una copia de la ruta del servidor).
// Lo que depende de servicios externos o genera archivos en el servidor
// (exportes PDF/Excel/ZIP/SQL, importación de Excel, búsqueda de direcciones)
// responde con un aviso en vez de fallar.

import { createRouter, dispatch } from './router';
import { clone, coleccion, getConfig, getDb, newId, nextSequence, persist, setSequence } from './store';
import { calcularEstratoYCondicionalidad } from './estrato';
import { validarIngresosHogar } from './ingresos';
import { contarPorIngreso, etiquetaDeIngreso, ingresoDesdeEtiqueta } from './ingresoHermano';
import sorteoRouter from './sorteoRoutes';

export const DEMO_NOTICE_EVENT = 'demo-notice';
const LATENCY_MS = 120;

// ── Tokens y autorización (equivale a middleware/auth.js) ──────────────────
const encode = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
const decode = (str) => JSON.parse(decodeURIComponent(escape(atob(str))));
const crearToken = (user) => `demo.${encode({ userId: user._id, username: user.username, role: user.role, iat: Date.now() })}.firma`;

const authorize = (roles = []) => (req, res, next) => {
  const header = req.headers.authorization || req.headers.Authorization;
  if (!header) return res.status(401).json({ success: false, message: 'Token requerido' });
  let payload;
  try {
    payload = decode(String(header).replace('Bearer ', '').split('.')[1]);
  } catch {
    return res.status(401).json({ success: false, message: 'Token inválido' });
  }
  const user = getDb().users.find((u) => u._id === payload.userId);
  if (!user || !user.activo) return res.status(401).json({ success: false, message: 'Usuario no encontrado o inactivo' });
  if (roles.length > 0 && !roles.includes(user.role)) return res.status(403).json({ success: false, message: 'Permisos insuficientes' });
  req.user = { id: user._id, username: user.username, role: user.role, nombre: user.nombre, email: user.email };
  return next();
};

const safeUser = (u) => {
  const { password, ...rest } = clone(u);
  return { ...rest, id: u._id };
};

// ── Auth ───────────────────────────────────────────────────────────────────
const auth = createRouter();
auth.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ success: false, message: 'Username y password son requeridos' });
  const user = getDb().users.find((u) => u.username === username && u.activo);
  if (!user || user.password !== password) return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
  return res.json({ success: true, token: crearToken(user), user: safeUser(user), message: 'Login exitoso' });
});
auth.post('/refresh', authorize(), (req, res) => {
  const user = getDb().users.find((u) => u._id === req.user.id);
  return res.json({ success: true, token: crearToken(user) });
});

// ── Usuarios ───────────────────────────────────────────────────────────────
const users = createRouter();
users.get('/', authorize(['administrador']), (req, res) => res.json(getDb().users.map(safeUser)));
users.post('/', authorize(['administrador']), (req, res) => {
  const { username, password, role, nombre, email } = req.body || {};
  if (!username || !password || !role || !nombre || !email) return res.status(400).json({ success: false, message: 'Todos los campos son requeridos' });
  if (getDb().users.some((u) => u.username === username)) return res.status(400).json({ success: false, message: 'El nombre de usuario ya existe' });
  const ahora = new Date().toISOString();
  const user = { _id: newId(), username, password, role, nombre, email, activo: true, createdAt: ahora, updatedAt: ahora };
  getDb().users.push(user);
  return res.status(201).json(safeUser(user));
});
users.put('/:id', authorize(['administrador']), (req, res) => {
  const user = getDb().users.find((u) => u._id === req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
  for (const key of ['username', 'password', 'role', 'nombre', 'email', 'activo']) {
    if (!Object.prototype.hasOwnProperty.call(req.body || {}, key)) continue;
    if (key === 'password' && !req.body.password) continue;
    user[key] = req.body[key];
  }
  user.updatedAt = new Date().toISOString();
  return res.json(safeUser(user));
});
users.delete('/:id', authorize(['administrador']), (req, res) => {
  const db = getDb();
  const user = db.users.find((u) => u._id === req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
  db.users = db.users.filter((u) => u._id !== req.params.id);
  return res.json(safeUser(user));
});

// ── Configuración (equivale a routes/config.js) ───────────────────────────
const EDITABLE_FIELDS = {
  estratoLimits: ['1', '2', '3', '4', '5', '6'],
  sorteoConfig: ['maxSorteadosPrincipales', 'maxVaronesPrincipales', 'maxNenasPrincipales', 'maxSuplentesVarones', 'maxSuplentesNenas'],
  edadConfig: ['edadMinima', 'edadMaxima'],
};

const config = createRouter();
config.get('/', authorize(['administrador', 'voluntario', 'visitado']), (req, res) => res.json({ success: true, config: getConfig() }));
config.get('/historial', authorize(['administrador']), (req, res) => {
  const historial = [...getDb().config.historial].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  return res.json({ success: true, historial });
});
config.put('/', authorize(['administrador']), (req, res) => {
  const doc = getDb().config;
  const body = req.body || {};
  const cambios = [];
  const registrar = (seccion, campo, valorAnterior, valorNuevo) =>
    cambios.push({ seccion, campo, valorAnterior, valorNuevo, modificadoPor: { userId: req.user.id, username: req.user.username }, fecha: new Date().toISOString() });

  if (body.anioActivo !== undefined) {
    const anio = Number(body.anioActivo);
    if (!Number.isInteger(anio) || anio < 2000 || anio > 2999) return res.status(400).json({ success: false, message: 'anioActivo inválido: debe ser un año entero razonable' });
    if (Number(doc.anioActivo) !== anio) {
      registrar('anioActivo', 'anioActivo', doc.anioActivo, anio);
      doc.anioActivo = anio;
    }
  }
  if (body.fechaSorteo !== undefined) {
    const nueva = body.fechaSorteo ? new Date(body.fechaSorteo) : null;
    if (nueva && Number.isNaN(nueva.getTime())) return res.status(400).json({ success: false, message: 'fechaSorteo inválida: debe ser una fecha y hora válidas' });
    const anterior = doc.fechaSorteo ? new Date(doc.fechaSorteo).getTime() : null;
    if (anterior !== (nueva ? nueva.getTime() : null)) {
      registrar('fechaSorteo', 'fechaSorteo', doc.fechaSorteo, nueva ? nueva.toISOString() : null);
      doc.fechaSorteo = nueva ? nueva.toISOString() : null;
    }
  }
  for (const seccion of Object.keys(EDITABLE_FIELDS)) {
    const nueva = body[seccion];
    if (!nueva || typeof nueva !== 'object') continue;
    const actual = { ...(doc[seccion] || {}) };
    for (const campo of EDITABLE_FIELDS[seccion]) {
      if (!Object.prototype.hasOwnProperty.call(nueva, campo)) continue;
      const valor = Number(nueva[campo]);
      if (Number.isNaN(valor) || valor < 0) return res.status(400).json({ success: false, message: `Valor inválido para ${seccion}.${campo}: debe ser un número mayor o igual a 0` });
      if (Number(actual[campo]) !== valor) registrar(seccion, campo, actual[campo] ?? null, valor);
      actual[campo] = valor;
    }
    doc[seccion] = actual;
  }
  const resumen = () => ({ estratoLimits: doc.estratoLimits, sorteoConfig: doc.sorteoConfig, edadConfig: doc.edadConfig, anioActivo: doc.anioActivo, fechaSorteo: doc.fechaSorteo || null });
  if (cambios.length === 0) return res.json({ success: true, message: 'No hubo cambios para guardar', config: resumen() });
  if (Number(doc.edadConfig.edadMinima) > Number(doc.edadConfig.edadMaxima)) return res.status(400).json({ success: false, message: 'La edad mínima no puede ser mayor que la edad máxima' });
  doc.historial.push(...cambios);

  let recalculo = null;
  if (cambios.some((c) => c.seccion === 'estratoLimits')) {
    const lista = coleccion(doc.anioActivo);
    let modificados = 0;
    lista.forEach((ins) => {
      const r = calcularEstratoYCondicionalidad(ins, doc.estratoLimits);
      if (r.estratoSocioeconomico !== ins.estratoSocioeconomico || r.estadoCondicional !== ins.estadoCondicional) modificados += 1;
      Object.assign(ins, r);
    });
    recalculo = { anio: doc.anioActivo, total: lista.length, modificados };
  }
  return res.json({
    success: true,
    message: `Configuración actualizada (${cambios.length} cambio(s))` + (recalculo ? ` — ${recalculo.modificados} de ${recalculo.total} inscripciones del año ${recalculo.anio} recalculadas` : ''),
    config: resumen(),
    cambios,
    recalculo,
  });
});

// ── Inscripciones (equivale a routes/inscriptos.js) ───────────────────────
const RENOMBRES = { barrioOtro: 'barrioAclarar', tel: 'telFijo', viviendaOtroAclarar: 'viviendaAclarar', centroOtroAclarar: 'ultimoCentroAclarar' };
const ESPEJOS = { marcaAuto: 'vehiculoMarca', modeloAuto: 'vehiculoModelo', anioAuto: 'vehiculoAnio', marcaMoto: 'motoMarca', modeloMoto: 'motoModelo', anioMoto: 'motoAnio', pension: 'planEquidad' };
const CAMPOS_CALCULADOS = ['estratoSocioeconomico', 'estadoCondicional', 'razonesCondicional'];
const CAMPOS_FUERA_DE_SORTEO = ['fueraDeSorteo', 'fueraDeSorteoMotivo', 'fueraDeSorteoNota'];
const MOTIVOS_FUERA_DE_SORTEO = ['edad', 'sin_interes', 'otro'];
const INGRESOS_RELEVANT_FIELDS = ['totalIntegrantesHogar', 'ingresosAclarar', 'pension', 'planEquidad', 'tarjetaUruguaySocial', 'zonaTolerancia'];
const tieneValor = (v) => v !== undefined && v !== null && v !== '';

function normalizarCamposDelFormulario(body) {
  const data = { ...body };
  CAMPOS_CALCULADOS.forEach((c) => delete data[c]);
  for (const [origen, destino] of Object.entries(RENOMBRES)) {
    if (data[origen] !== undefined) {
      data[destino] = data[origen];
      delete data[origen];
    }
  }
  for (const [form, exp] of Object.entries(ESPEJOS)) if (data[form] !== undefined) data[exp] = data[form];
  if (data.tieneHermanosPrimaria !== undefined) data.hermanoCentroPrimaria = data.tieneHermanosPrimaria ? 'Sí' : 'No';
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

function normalizarCamposHaciaElFormulario(obj) {
  for (const [form, exp] of Object.entries(ESPEJOS)) if (!tieneValor(obj[form]) && tieneValor(obj[exp])) obj[form] = obj[exp];
  if (obj.tieneHermanosPrimaria === undefined && tieneValor(obj.hermanoCentroPrimaria)) obj.tieneHermanosPrimaria = obj.hermanoCentroPrimaria === 'Sí';
  if ((!Array.isArray(obj.hermanosPrimaria) || obj.hermanosPrimaria.length === 0) && tieneValor(obj.hermanoCentroPrimariaNombre)) {
    obj.hermanosPrimaria = [{
      nombre: obj.hermanoCentroPrimariaNombre || '',
      apellido: obj.hermanoCentroPrimariaApellido || '',
      nivel: obj.hermanoCentroPrimariaNivel || '',
      grupo: obj.hermanoCentroPrimariaGrupo || '',
      ingreso: ingresoDesdeEtiqueta(obj.hermanoCentroPrimariaIngreso),
    }];
  }
  return obj;
}

const quitarCamposFueraDeSorteo = (obj) => {
  CAMPOS_FUERA_DE_SORTEO.forEach((c) => delete obj[c]);
  return obj;
};

function aRespuesta(doc, req) {
  const obj = normalizarCamposHaciaElFormulario(clone(doc));
  const autor = getDb().users.find((u) => u._id === doc.createdBy);
  obj.createdBy = autor ? { _id: autor._id, nombre: autor.nombre, username: autor.username } : null;
  obj.id = doc._id;
  return req.user?.role === 'administrador' ? obj : quitarCamposFueraDeSorteo(obj);
}

function resolverAnio(req) {
  const anioActivo = getConfig().anioActivo;
  let anio = anioActivo;
  if (req.query.anio !== undefined && req.user?.role === 'administrador') {
    const pedido = parseInt(req.query.anio, 10);
    if (!Number.isNaN(pedido)) anio = pedido;
  }
  return { anio, anioActivo };
}

const buscar = (lista, id) => (/^[0-9a-fA-F]{24}$/.test(id) ? lista.find((d) => d._id === id) : lista.find((d) => d.numeroInscripcion === parseInt(id, 10)));

const noDisponible = (que) => (req, res) => {
  window.dispatchEvent(new CustomEvent(DEMO_NOTICE_EVENT, {
    detail: `${que} genera archivos en el servidor, así que no está disponible en esta demo. Podés probarlo corriendo la versión completa (ver el README del repositorio).`,
  }));
  return res.status(501).json({ success: false, message: `${que} no está disponible en la demo` });
};

const inscriptos = createRouter();
inscriptos.get('/anios', authorize(['administrador']), (req, res) => {
  const anios = Object.keys(getDb().inscriptos).map(Number).sort((a, b) => b - a);
  return res.json({ success: true, anios, anioActivo: getConfig().anioActivo });
});
inscriptos.delete('/pruebas/reset', authorize(['administrador']), (req, res) => {
  const { confirmar, cantidadEsperada } = req.body || {};
  if (confirmar !== 'BORRAR_TODO_PRUEBAS') return res.status(400).json({ success: false, message: 'Falta confirmación explícita' });
  const anio = getConfig().anioActivo;
  const total = coleccion(anio).length;
  if (cantidadEsperada !== undefined && Number(cantidadEsperada) !== total) {
    return res.status(409).json({ success: false, message: `La cantidad cambió: ahora hay ${total} inscripciones (se esperaban ${cantidadEsperada}).`, total });
  }
  getDb().inscriptos[anio] = [];
  setSequence(anio, 0);
  return res.json({ success: true, message: `Se borraron ${total} inscripciones del año ${anio} y se reinició el contador (la próxima inscripción será la N° 1).`, deleted: total, anio });
});
inscriptos.get('/export/:tipo', authorize(['administrador', 'voluntario', 'visitado']), noDisponible('La exportación'));
inscriptos.post('/import/excel', authorize(['administrador']), noDisponible('La importación de Excel'));

inscriptos.get('/', authorize(['administrador', 'voluntario', 'visitado']), (req, res) => {
  const { anio, anioActivo } = resolverAnio(req);
  res.set('X-Anio-Consultado', String(anio));
  res.set('X-Anio-Activo', String(anioActivo));
  const lista = [...coleccion(anio)].sort((a, b) => a.numeroInscripcion - b.numeroInscripcion);
  return res.json(lista.map((d) => aRespuesta(d, req)));
});

inscriptos.post('/', authorize(['administrador', 'voluntario']), (req, res) => {
  const cfg = getConfig();
  const datos = quitarCamposFueraDeSorteo(normalizarCamposDelFormulario(req.body || {}));
  const ingresos = validarIngresosHogar(datos.ingresosAclarar);
  if (!ingresos.isValid) return res.status(400).json({ success: false, message: ingresos.message });
  ['_id', 'id', '__v', 'createdBy', 'anio'].forEach((c) => delete datos[c]);
  const ahora = new Date().toISOString();
  const doc = {
    ...datos,
    _id: newId(),
    numeroInscripcion: nextSequence(cfg.anioActivo),
    createdBy: req.user.id,
    estado: datos.estado || 'pendiente',
    fechaInscripcion: ahora,
    createdAt: ahora,
    updatedAt: ahora,
    ...calcularEstratoYCondicionalidad(datos, cfg.estratoLimits),
  };
  coleccion(cfg.anioActivo).push(doc);
  return res.status(201).json(aRespuesta(doc, req));
});

inscriptos.get('/:id', authorize(['administrador', 'voluntario', 'visitado']), (req, res) => {
  const { anio } = resolverAnio(req);
  const doc = buscar(coleccion(anio), req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
  return res.json(aRespuesta(doc, req));
});

inscriptos.put('/:id', authorize(['administrador', 'voluntario']), (req, res) => {
  const { anio } = resolverAnio(req);
  const doc = buscar(coleccion(anio), req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
  const esCreador = doc.createdBy === req.user.id;
  const esFuncionario = !!doc.funcionario && doc.funcionario === req.user.username;
  if (req.user.role === 'voluntario' && !esCreador && !esFuncionario) {
    return res.status(403).json({ success: false, message: 'No tienes permisos para editar esta inscripción' });
  }
  const datos = quitarCamposFueraDeSorteo(normalizarCamposDelFormulario(req.body || {}));
  if (String(datos.ingresosAclarar ?? '') !== String(doc.ingresosAclarar ?? '')) {
    const ingresos = validarIngresosHogar(datos.ingresosAclarar);
    if (!ingresos.isValid) return res.status(400).json({ success: false, message: ingresos.message });
  }
  ['numeroInscripcion', '_id', 'id', '__v', 'createdAt', 'updatedAt', 'createdBy', 'anio', 'fechaInscripcion'].forEach((c) => delete datos[c]);
  const cambioRelevante = INGRESOS_RELEVANT_FIELDS.some(
    (f) => Object.prototype.hasOwnProperty.call(datos, f) && String(doc[f] ?? '') !== String(datos[f] ?? '')
  );
  Object.assign(doc, datos, { updatedAt: new Date().toISOString() });
  if (cambioRelevante) Object.assign(doc, calcularEstratoYCondicionalidad(doc, getConfig().estratoLimits));
  return res.json(aRespuesta(doc, req));
});

inscriptos.patch('/:id/fuera-de-sorteo', authorize(['administrador']), (req, res) => {
  const { fueraDeSorteo, motivo, nota } = req.body || {};
  if (typeof fueraDeSorteo !== 'boolean') return res.status(400).json({ success: false, message: 'fueraDeSorteo debe ser true o false' });
  if (fueraDeSorteo && !MOTIVOS_FUERA_DE_SORTEO.includes(motivo)) return res.status(400).json({ success: false, message: 'Indicá el motivo (edad, sin interés u otro)' });
  const { anio } = resolverAnio(req);
  const doc = buscar(coleccion(anio), req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
  doc.fueraDeSorteo = fueraDeSorteo;
  doc.fueraDeSorteoMotivo = fueraDeSorteo ? motivo : '';
  doc.fueraDeSorteoNota = fueraDeSorteo && typeof nota === 'string' ? nota.trim().slice(0, 300) : '';
  return res.json({ success: true, id: doc._id, fueraDeSorteo: doc.fueraDeSorteo, fueraDeSorteoMotivo: doc.fueraDeSorteoMotivo, fueraDeSorteoNota: doc.fueraDeSorteoNota });
});

inscriptos.delete('/:id', authorize(['administrador']), (req, res) => {
  const { anio } = resolverAnio(req);
  const lista = coleccion(anio);
  const doc = buscar(lista, req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Inscripto no encontrado' });
  getDb().inscriptos[anio] = lista.filter((d) => d !== doc);
  return res.json(clone(doc));
});

// ── Métricas (equivale a routes/metricas.js) ──────────────────────────────
const dia = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Montevideo' });
const nombreCompleto = (d) => [d.nombre1, d.nombre2, d.apellido1, d.apellido2].filter(Boolean).join(' ').trim();
const cantidadHermanosInscriben = (d) => (Array.isArray(d.hermanosInscriben) ? d.hermanosInscriben.length : 0);

function filtrarPorFecha(req) {
  const { anio } = resolverAnio(req);
  const { fechaInicio, fechaFin } = req.query;
  return coleccion(anio).filter((d) => {
    if (!fechaInicio || !fechaFin) return true;
    const f = dia(d.fechaInscripcion || d.createdAt);
    return f >= fechaInicio && f <= fechaFin;
  });
}

const metricas = createRouter();
metricas.get('/voluntarios', authorize(['administrador']), (req, res) => {
  const porUsuario = new Map();
  for (const d of filtrarPorFecha(req)) {
    const m = porUsuario.get(d.createdBy) || { total: 0, fechas: new Set(), primera: d.fechaInscripcion, ultima: d.fechaInscripcion };
    m.total += 1 + cantidadHermanosInscriben(d);
    m.fechas.add(dia(d.fechaInscripcion));
    if (d.fechaInscripcion < m.primera) m.primera = d.fechaInscripcion;
    if (d.fechaInscripcion > m.ultima) m.ultima = d.fechaInscripcion;
    porUsuario.set(d.createdBy, m);
  }
  const resultado = [...porUsuario.entries()]
    .map(([id, m]) => {
      const u = getDb().users.find((x) => x._id === id);
      if (!u || !u.activo) return null;
      return { _id: id, nombre: u.nombre, username: u.username, role: u.role, totalInscripciones: m.total, diasActivos: m.fechas.size, primerInscripcion: m.primera, ultimaInscripcion: m.ultima };
    })
    .filter(Boolean)
    .sort((a, b) => b.totalInscripciones - a.totalInscripciones);
  return res.json(resultado);
});
metricas.get('/inscripciones-por-dia', authorize(['administrador']), (req, res) => {
  const conteo = new Map();
  for (const d of filtrarPorFecha(req)) {
    const f = dia(d.fechaInscripcion || d.createdAt);
    conteo.set(f, (conteo.get(f) || 0) + 1 + cantidadHermanosInscriben(d));
  }
  return res.json([...conteo.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, cantidad]) => ({ fecha, cantidad })));
});
metricas.get('/inscripciones-adicionales', authorize(['administrador']), (req, res) => {
  const lista = filtrarPorFecha(req).sort((a, b) => b.fechaInscripcion.localeCompare(a.fechaInscripcion));
  const detalles = lista
    .filter((d) => cantidadHermanosInscriben(d) > 0)
    .map((d) => ({ _id: d._id, numeroInscripcion: d.numeroInscripcion, nombreCompleto: nombreCompleto(d), hermanosInscriben: d.hermanosInscriben, cantidadHermanos: cantidadHermanosInscriben(d), fechaInscripcion: d.fechaInscripcion, nivel: d.nivel, createdBy: d.createdBy }));
  const conHermanosCentro = lista
    .filter((d) => (d.tieneHermanosPrimaria && Array.isArray(d.hermanosPrimaria) && d.hermanosPrimaria.length > 0) || d.hermanoCentroPrimaria === 'Sí')
    .map((d) => {
      const hermanos = (d.hermanosPrimaria || [])
        .filter((h) => h && h.nombre && h.nombre.trim() !== '')
        .map((h) => ({ nombre: h.nombre.trim(), nivel: h.nivel || '', ci: h.ci || '', sexo: h.sexo || '', grupo: h.grupo || '', ingreso: h.ingreso || '' }));
      return { _id: d._id, numeroInscripcion: d.numeroInscripcion, nombreCompleto: nombreCompleto(d), nivel: d.nivel, fechaInscripcion: d.fechaInscripcion, createdBy: d.createdBy, hermanosInscriben: hermanos, cantidadHermanos: hermanos.length };
    });
  return res.json({
    totalAdicionales: detalles.reduce((t, d) => t + d.cantidadHermanos, 0),
    detalles,
    conHermanosCentro,
    conHermanosCentroCount: lista.filter((d) => d.hermanoCentroPrimaria === 'Sí').length,
    hermanosCentroPorIngreso: contarPorIngreso(conHermanosCentro.flatMap((i) => i.hermanosInscriben)),
  });
});

// ── Direcciones ───────────────────────────────────────────────────────────
const geocode = createRouter();
geocode.get('/buscar', authorize(), (req, res) =>
  res.json({ success: false, message: 'En la demo no se consulta el servicio de direcciones: ubicá el punto haciendo clic en el mapa.' })
);

const MOUNTS = [
  ['/api/auth', auth],
  ['/api/users', users],
  ['/api/inscriptos', inscriptos],
  ['/api/sorteo', sorteoRouter],
  ['/api/config', config],
  ['/api/metricas', metricas],
  ['/api/geocode', geocode],
];

// ── Instalación: reemplaza fetch para /api/* ─────────────────────────────
export function installDemoBackend() {
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, window.location.origin);
    const isApi = url.origin === window.location.origin && url.pathname.includes('/api/');
    if (!isApi) return realFetch(input, init);

    const path = url.pathname.slice(url.pathname.indexOf('/api/'));
    const headers = {};
    new Headers(init.headers || {}).forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });
    let body;
    if (typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = init.body;
      }
    }
    const req = { method: (init.method || 'GET').toUpperCase(), path, query: Object.fromEntries(url.searchParams), headers, body, params: {} };

    await new Promise((r) => setTimeout(r, LATENCY_MS));
    const res = await dispatch(MOUNTS, req);
    persist();

    if (!res) return new Response(JSON.stringify({ success: false, message: 'Ruta no encontrada' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    return new Response(JSON.stringify(res.body ?? null), {
      status: res.statusCode,
      headers: { 'Content-Type': 'application/json', ...res.headers },
    });
  };
}
