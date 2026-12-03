// Enlace a Google Maps para el domicilio de una inscripción.
//
// Con coordenadas guardadas (elegidas en el mapa del formulario) el enlace es exacto.
// Sin ellas se busca por el texto: solo la primera línea del domicilio, porque el resto
// suele ser apartamento o referencias que confunden a la búsqueda.

// Campos del formulario que guardan el punto elegido en el mapa
export const CAMPOS_UBICACION = ['domicilioLat', 'domicilioLng', 'domicilioUbicacion'];

const BASE = 'https://www.google.com/maps/search/?api=1&query=';
const SUFIJO_CIUDAD = 'Montevideo, Uruguay';

const comoNumero = (valor) => (valor === null || valor === undefined || valor === '' ? NaN : Number(valor));

export const coordenadasValidas = (lat, lng) => {
  const la = comoNumero(lat);
  const ln = comoNumero(lng);
  return Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 && !(la === 0 && ln === 0);
};

// Enlaces de Google Maps (completos, cortos o sin esquema), como los que se pegaban a mano
// en el domicilio. Cualquier otro enlace se deja como está.
const ENLACE_MAPA = /(?:https?:\/\/)?(?:(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*/gi;
// Rótulo que quedó colgando al final de la línea ("Link:", "Ubicación -", "Maps:"…)
const ROTULO_COLGANTE = /\b(?:link|enlace|maps|google maps|ubicaci[oó]n|mapa)\s*[:\-–]?\s*$/i;

const tieneEnlaceMapa = (texto) => new RegExp(ENLACE_MAPA.source, 'i').test(texto);

/**
 * Borra los enlaces de Google Maps del domicilio y deja el resto (dirección, apartamento,
 * referencias) como estaba. Una línea que era solo el enlace desaparece.
 * Sin enlaces devuelve el texto idéntico, sin tocar espacios (se usa mientras se escribe).
 */
export const quitarEnlacesMapa = (texto) => {
  if (typeof texto !== 'string' || !tieneEnlaceMapa(texto)) return texto;
  return texto
    .split('\n')
    .map((linea) => (tieneEnlaceMapa(linea) ? linea.replace(ENLACE_MAPA, '').replace(ROTULO_COLGANTE, '') : linea))
    .map((linea) => linea.replace(/[ \t]{2,}/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
};

// La dirección es la primera línea que no es un enlace
export const primeraLineaDomicilio = (texto) =>
  String(quitarEnlacesMapa(String(texto || '')))
    .split('\n')
    .map((linea) => linea.trim())
    .find(Boolean) || '';

/**
 * Pone el enlace del punto elegido justo debajo de la dirección, reemplazando el que hubiera
 * (a mano o de una ubicación anterior). La descripción del domicilio no se toca.
 * Con `url` null solo se quita el enlace.
 */
export const conEnlaceMapa = (domicilio, url) => {
  const limpio = quitarEnlacesMapa(String(domicilio || '')).trim();
  if (!url) return limpio;
  if (!limpio) return url;
  const [direccion, ...resto] = limpio.split('\n');
  return [direccion, url, ...resto].join('\n');
};

/**
 * @param {{ domicilio?: string, domicilioLat?: number|string, domicilioLng?: number|string }} inscripto
 * @returns {string|null} URL, o null si no hay de dónde sacar una ubicación
 */
export const urlGoogleMaps = (inscripto) => {
  if (!inscripto) return null;

  if (coordenadasValidas(inscripto.domicilioLat, inscripto.domicilioLng)) {
    return `${BASE}${Number(inscripto.domicilioLat)},${Number(inscripto.domicilioLng)}`;
  }

  const linea = primeraLineaDomicilio(inscripto.domicilio);
  if (!linea) return null;
  return `${BASE}${encodeURIComponent(`${linea}, ${SUFIJO_CIUDAD}`)}`;
};

// Para el tooltip: aclara si el enlace sale de un punto marcado o de buscar el texto
export const tieneUbicacionExacta = (inscripto) =>
  Boolean(inscripto) && coordenadasValidas(inscripto.domicilioLat, inscripto.domicilioLng);
