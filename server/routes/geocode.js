const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { expandirAbreviaturas, incluyePortal, claveDireccion, partirEsquina, partirEntre, recortes, distanciaMetros, variantes, quitarPortal, filtrarPorNombre } = require('../utils/direcciones');

const router = express.Router();

// Servicio nacional de direcciones (IDEuy / SUDG). Se consulta desde el
// backend y no desde el navegador: las direcciones de las familias no se
// exponen a terceros desde cada cliente y se pueden cachear los resultados.
const IDE_BASE = 'https://direcciones.ide.uy/api/v1/geocode';
// OpenStreetMap se usa para contrastar: el servicio nacional a veces ubica un portal
// en otra parte de la calle (Bv. Aparicio Saravía 3835 caía ~400 m al este, del otro
// lado de Av. Gral. San Martín).
const OSM_BASE = 'https://nominatim.openstreetmap.org/search';
const OSM_TIMEOUT_MS = 4000;
const TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 500;
const MAX_RESULTADOS = 6;
const MAX_CALLES_POR_LADO = 3;
// Un portal "aproximado" más lejos que esto del número pedido es otra parte
// de la ciudad (o una calle que no llega a ese número), no una coincidencia.
const MAX_DIFERENCIA_PORTAL = 500;

const cache = new Map();

const cacheGet = (key) => {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.t > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.v;
};

const cacheSet = (key, value) => {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { t: Date.now(), v: value });
};

const ideGet = async (endpoint, params) => {
  const url = new URL(`${IDE_BASE}/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, {
    headers: { 'User-Agent': 'inscripciones-centro' },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`IDEuy ${endpoint} respondió ${response.status}`);
  return response.json();
};

const osmGet = async (params) => {
  const url = new URL(OSM_BASE);
  Object.entries({ format: 'jsonv2', addressdetails: 1, countrycodes: 'uy', limit: 5, ...params }).forEach(([k, v]) =>
    url.searchParams.set(k, v)
  );
  const response = await fetch(url, {
    headers: { 'User-Agent': 'inscripciones-centro' },
    signal: AbortSignal.timeout(OSM_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`OSM respondió ${response.status}`);
  return response.json();
};

const unicosPor = (lista, keyDe) => {
  const vistos = new Set();
  return lista.filter((item) => {
    const key = keyDe(item);
    if (vistos.has(key)) return false;
    vistos.add(key);
    return true;
  });
};

const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y']);

const formatearDireccion = (address) =>
  String(address)
    .replace(/,.*$/, '')
    .toLowerCase()
    .split(' ')
    .map((p, i) => (i > 0 && MINUSCULAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ')
    .replace(/\bEsq\b/g, 'esq.');

const esCoordenadaValida = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

const conMontevideo = (texto) => `${texto}, Montevideo`;

// ---- Portal: "Calle 1234" ----------------------------------------------

const resolverPortal = async (candidato) => {
  const encontrados = await ideGet('find', {
    type: candidato.type,
    idcalle: candidato.idCalle,
    portal: candidato.portalNumber,
    departamento: candidato.departamento,
    localidad: candidato.localidad
  });
  const punto = encontrados.find((r) => esCoordenadaValida(r.lat, r.lng));
  if (!punto) return null;
  return {
    id: `portal:${candidato.idCalle}:${candidato.portalNumber}`,
    tipo: 'portal',
    direccion: formatearDireccion(punto.address),
    lat: punto.lat,
    lng: punto.lng,
    // El portal pedido puede no existir y el servicio devuelve el más cercano
    aproximado: /aproxim/i.test(punto.stateMsg || ''),
    portal: punto.portalNumber
  };
};

// Portales que OpenStreetMap tiene mapeados con exactamente ese número y calle.
// Si el servicio falla, se sigue solo con IDEuy.
const buscarPortalOSM = async (texto, numeroPedido) => {
  if (!numeroPedido) return [];
  try {
    const nombreCalle = expandirAbreviaturas(quitarPortal(texto));
    const encontrados = await osmGet({ street: `${numeroPedido} ${nombreCalle}`, city: 'Montevideo' });
    const exactos = encontrados.filter(
      (r) => r.address?.road && incluyePortal(r.address.house_number, numeroPedido) && esCoordenadaValida(Number(r.lat), Number(r.lon))
    );
    return filtrarPorNombre(exactos, nombreCalle, (r) => r.address.road)
      .slice(0, MAX_RESULTADOS)
      .map((r) => ({
        id: `osm:${r.osm_type}:${r.osm_id}`,
        tipo: 'portal',
        direccion: `${formatearDireccion(r.address.road)} ${numeroPedido}`,
        lat: Number(r.lat),
        lng: Number(r.lon),
        aproximado: false,
        portal: numeroPedido
      }));
  } catch (error) {
    console.error('OpenStreetMap no respondió:', error.message);
    return [];
  }
};

const buscarPortal = async (texto) => {
  const numeroPedido = Number((texto.match(/(\d+)\s*$/) || [])[1]);
  const [ide, osm] = await Promise.all([buscarPortalIDE(texto, numeroPedido), buscarPortalOSM(texto, numeroPedido)]);
  // Misma dirección en las dos fuentes: gana OpenStreetMap, que es un punto mapeado en el
  // lugar y no una interpolación por numeración.
  const propias = new Set(osm.map((r) => claveDireccion(r.direccion)));
  return [...osm, ...ide.filter((r) => !propias.has(claveDireccion(r.direccion)))];
};

const buscarPortalIDE = async (texto, numeroPedido) => {
  const candidatos = await ideGet('candidates', { q: conMontevideo(texto), limit: 10 });

  const portales = unicosPor(
    candidatos.filter((c) => c.type === 'CALLEyPORTAL'),
    (c) => `${c.idCalle}:${c.portalNumber}`
  );
  const relevantes = filtrarPorNombre(portales, quitarPortal(texto), (c) => c.nomVia).slice(0, MAX_RESULTADOS);

  const resueltos = await Promise.allSettled(relevantes.map(resolverPortal));
  return resueltos
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value)
    .filter((r) => !r.aproximado || !numeroPedido || Math.abs(r.portal - numeroPedido) <= MAX_DIFERENCIA_PORTAL)
    .sort((a, b) => {
      if (!numeroPedido) return 0;
      return Math.abs(a.portal - numeroPedido) - Math.abs(b.portal - numeroPedido);
    });
};

// ---- Esquina: "Calle A esq. Calle B" -------------------------------------

// Buscar la esquina por texto en el servicio tarda entre 6 y 30 s (y a veces da 504);
// resolver cada calle por separado y pedir el cruce por id tarda menos de un segundo.
const callesPorNombre = async (nombre) => {
  const candidatos = await ideGet('candidates', { q: conMontevideo(nombre), limit: 8 });
  const calles = unicosPor(
    candidatos.filter((c) => c.idCalle),
    (c) => c.idCalle
  );
  return filtrarPorNombre(calles, nombre, (c) => c.nomVia).slice(0, MAX_CALLES_POR_LADO);
};

const buscarEsquina = async (ladoA, ladoB) => {
  // El número de puerta de la primera calle no cambia la esquina
  const nombreA = quitarPortal(ladoA).trim();
  const nombreB = ladoB.trim();
  if (!nombreA || !nombreB) return [];

  const [callesA, callesB] = await Promise.all([callesPorNombre(nombreA), callesPorNombre(nombreB)]);

  const pares = [];
  callesA.forEach((a) =>
    callesB.forEach((b) => {
      if (a.idCalle !== b.idCalle) pares.push([a, b]);
    })
  );

  const cruces = await Promise.allSettled(
    pares.map(async ([a, b]) => {
      const encontrados = await ideGet('find', {
        type: 'ESQUINA',
        idcalle: a.idCalle,
        idcalleEsq: b.idCalle,
        departamento: 'MONTEVIDEO',
        localidad: 'MONTEVIDEO'
      });
      const punto = encontrados.find((r) => esCoordenadaValida(r.lat, r.lng));
      if (!punto) return null;
      return {
        id: `esquina:${a.idCalle}:${b.idCalle}`,
        tipo: 'esquina',
        direccion: formatearDireccion(punto.address),
        lat: punto.lat,
        lng: punto.lng,
        aproximado: false
      };
    })
  );

  return cruces
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value)
    .slice(0, MAX_RESULTADOS);
};

// ---- Entre calles: "Calle A 1234 entre Calle B y Calle C" ---------------------

// Las dos esquinas más cercanas entre sí: si alguna de las calles se llama igual en otro
// barrio, el par que de verdad está a una cuadra es el que se quiere.
const ESQUINAS_MAX_DISTANCIA = 1500;

const parDeEsquinas = (conB, conC) => {
  let mejor = null;
  conB.forEach((b) =>
    conC.forEach((c) => {
      const distancia = distanciaMetros(b, c);
      if (distancia <= ESQUINAS_MAX_DISTANCIA && (!mejor || distancia < mejor.distancia)) mejor = { b, c, distancia };
    })
  );
  return mejor;
};

// Esquinas de `calle` con `lado`; si el nombre completo no da cruce, prueba nombres más cortos
const esquinasConRecortes = async (calle, lado) => {
  for (const nombre of recortes(lado)) {
    const esquinas = await buscarEsquina(calle, nombre);
    if (esquinas.length > 0) return esquinas;
  }
  return [];
};

// Prueba cada forma de partir "B y C" (hay calles con " y " en el nombre) hasta que las dos
// esquinas resuelvan.
const esquinasEntre = async (calle, lados) => {
  for (const [ladoB, ladoC] of lados) {
    const [conB, conC] = await Promise.all([esquinasConRecortes(calle, ladoB), esquinasConRecortes(calle, ladoC)]);
    const par = parDeEsquinas(conB, conC);
    if (par) return { ...par, ladoB, ladoC };
  }
  return null;
};

const buscarEntre = async ({ calle, lados }) => {
  const nombreCalle = quitarPortal(calle).trim();
  const tienePortal = nombreCalle !== calle.trim();

  const [portales, esquinas] = await Promise.all([
    tienePortal ? buscarPortal(calle) : [],
    esquinasEntre(calle, lados)
  ]);

  // Sin cruces que verifiquen, el portal es lo mejor que hay: lo escrito después de "entre"
  // queda en el domicilio pero no se pudo comprobar.
  if (!esquinas) return portales;

  const { b, c, distancia, ladoB, ladoC } = esquinas;
  const entre = `entre ${ladoB} y ${ladoC}`;
  const medio = { lat: (b.lat + c.lat) / 2, lng: (b.lng + c.lng) / 2 };

  // El portal tiene que caer en esa cuadra: descarta la misma calle (o numeración) de otro barrio
  const enLaCuadra = portales
    .map((p) => ({ p, d: distanciaMetros(p, medio) }))
    .filter(({ d }) => d <= Math.max(150, distancia))
    .sort((x, y) => x.d - y.d)
    .map(({ p }) => ({ ...p, id: `entre:${p.id}`, direccion: `${p.direccion} ${entre}` }));
  if (enLaCuadra.length > 0) return enLaCuadra;

  // Sin portal en esa cuadra (o sin número): el punto medio entre las dos esquinas
  return [
    {
      id: `entre:${b.id}:${c.id}`,
      tipo: 'entre',
      direccion: `${tienePortal ? calle.trim() : nombreCalle} ${entre}`,
      lat: medio.lat,
      lng: medio.lng,
      aproximado: true
    }
  ];
};

// Esquina primero y, si no da nada, portal: hay calles con " y " en el nombre
// ("Bulevar José Batlle y Ordóñez 4567") que parecen una esquina y no lo son.
const buscarDirecciones = async (q) => {
  for (const texto of variantes(q)) {
    // "A 1234 entre B y C" también parece una esquina por el " y ": se mira primero
    const entre = partirEntre(texto);
    if (entre) {
      const resultados = await buscarEntre(entre);
      if (resultados.length > 0) return resultados;
      continue;
    }

    const partes = partirEsquina(texto);
    if (partes) {
      const esquinas = await buscarEsquina(partes[0], partes[1]);
      if (esquinas.length > 0) return esquinas;
    }
    const portales = await buscarPortal(texto);
    if (portales.length > 0) return portales;
  }
  return [];
};

// GET /api/geocode/buscar?q=Gral Flores 4500   |   q=Instrucciones esq Aparicio Saravia
router.get('/buscar', authenticateToken, async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 4 || q.length > 120) {
    return res.status(400).json({ success: false, message: 'Ingrese calle y número, dos calles que hagan esquina, o calle entre dos calles' });
  }

  const key = q.toLowerCase().replace(/\s+/g, ' ');
  try {
    let resultados = cacheGet(key);
    if (!resultados) {
      resultados = await buscarDirecciones(q);
      cacheSet(key, resultados);
    }
    res.json({ success: true, resultados });
  } catch (error) {
    console.error('Error consultando el servicio de direcciones:', error.message);
    res.status(502).json({
      success: false,
      message: 'El servicio de direcciones no está disponible. Puede ubicar el punto manualmente en el mapa.'
    });
  }
});

module.exports = router;
