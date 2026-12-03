// Interpretación del texto de una dirección escrita a mano, para filtrar lo que
// devuelve el servicio de direcciones (IDEuy) sin descartar variantes de ortografía.

// Separador de esquina: "esq.", "esquina", "y", "e", "&"
const SEPARADOR_ESQUINA = /\s+(?:esq\.?|esquina|y|e|&)\s+/i;

// Referencias que el servicio confunde con número de puerta ("apto 3" -> portal 3).
// Van en el campo de texto del domicilio, no en la búsqueda.
const REFERENCIAS = /\s+(?:apto?\.?|apartamento|piso|bloque?|torre|esc(?:alera)?\.?)\s.*$/i;

const limpiar = (q) => String(q).replace(REFERENCIAS, '').replace(/\s+/g, ' ').trim();

const PALABRAS_GENERICAS = new Set([
  'calle', 'avenida', 'av', 'avda', 'camino', 'cno', 'bulevar', 'bv', 'bvar', 'pasaje', 'psje',
  'rambla', 'ruta', 'gral', 'general', 'cnel', 'coronel', 'dr', 'doctor', 'de', 'del', 'la', 'las',
  'los', 'el', 'y', 'e', 'esq', 'esquina', 'montevideo'
]);

const tokens = (texto) =>
  String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Los números cuentan: "21 de Setiembre" y "20 de Setiembre" son calles distintas
const significativos = (texto) => tokens(texto).filter((t) => !PALABRAS_GENERICAS.has(t));

// [calleA, calleB] si el texto es una esquina; null si es una sola calle. Un número de
// puerta al final del lado derecho ("Batlle y Ordóñez 4567", "Calle E 4000") indica que
// la "y" o la "e" es parte del nombre de la calle.
const partirEsquina = (texto) => {
  const partes = texto.split(SEPARADOR_ESQUINA);
  if (partes.length !== 2) return null;
  const derecho = partes[1].trim();
  if (/^\d+$/.test(derecho) || /\s\d{3,}$/.test(derecho)) return null;
  return partes;
};

// Textos a probar, en orden. Los domicilios guardados a mano suelen traer referencias
// después de una coma ("Instrucciones 1200, casa verde"), que el servicio no entiende.
const variantes = (texto) => {
  const completo = limpiar(texto);
  const antesDeComa = completo.split(',')[0].trim();
  return antesDeComa && antesDeComa !== completo ? [completo, antesDeComa] : [completo];
};

// El número de puerta va al final ("21 de Setiembre 3000"). Si lo que queda no tiene
// ninguna palabra con sentido ("Calle 5"), el número era parte del nombre y se deja.
const quitarPortal = (texto) => {
  const sinNumero = String(texto).replace(/\s+\d+\s*$/, '');
  return significativos(sinNumero).length > 0 ? sinNumero : String(texto);
};

// a y b difieren en a lo sumo una letra (sustitución, inserción o borrado)
const dentroDeUnaEdicion = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  const [corto, largo] = a.length < b.length ? [a, b] : [b, a];
  return corto.slice(i) === largo.slice(i + 1);
};

// 1: misma palabra (o una es el comienzo de la otra); 0.5: una letra de diferencia
// en palabras largas ("septiembre"/"setiembre", "Sarabia"/"Saravia"); 0: distintas
const similitud = (a, b) => {
  if (a === b || (a.length >= 4 && b.startsWith(a)) || (b.length >= 4 && a.startsWith(b))) return 1;
  if (a.length >= 5 && b.length >= 5 && dentroDeUnaEdicion(a, b)) return 0.5;
  return 0;
};

const puntaje = (consulta, nombreCalle) => {
  const nombre = significativos(nombreCalle);
  return consulta.reduce((suma, t) => suma + Math.max(0, ...nombre.map((n) => similitud(t, n))), 0);
};

// El servicio devuelve candidatos aunque el nombre no tenga nada que ver con lo
// escrito (ej. "Calle Inexistente Zzz 99" -> "Calle Este 3550"). Se conservan solo
// los de mejor coincidencia de nombre; si nada coincide, no hay resultados.
const filtrarPorNombre = (candidatos, texto, nombreDe) => {
  const consulta = significativos(texto);
  if (consulta.length === 0) return candidatos;
  const conPuntaje = candidatos.map((c) => ({ c, p: puntaje(consulta, nombreDe(c)) }));
  const mejor = Math.max(0, ...conPuntaje.map((x) => x.p));
  if (mejor === 0) return [];
  return conPuntaje.filter((x) => x.p === mejor).map((x) => x.c);
};

// "Lutecia 3837 entre Bérgamo Luis Ponce de León y Tesino" (o "e/"): la calle con su número y
// las dos calles que la cruzan a cada lado. Una calle puede llevar " y " en el nombre
// ("Batlle y Ordóñez"), así que se devuelven todas las formas de partir el "A y B", en el
// orden en que aparecen, para probarlas hasta que alguna resuelva. Lo que sigue a una coma
// son referencias ("casa verde") y no se usa. null si el texto no tiene "entre".
const ENTRE = /^(.+?)\s+(?:entre|e\/)\s+(.+)$/i;
const SEPARADOR_ENTRE = /\s+(?:y|e|&)\s+/gi;

const partirEntre = (texto) => {
  const coincidencia = String(texto).match(ENTRE);
  if (!coincidencia) return null;

  const calle = coincidencia[1].trim();
  const resto = coincidencia[2].split(',')[0].trim();
  const lados = [];
  for (const separador of resto.matchAll(SEPARADOR_ENTRE)) {
    const izquierda = resto.slice(0, separador.index).trim();
    const derecha = resto.slice(separador.index + separador[0].length).trim();
    if (izquierda && derecha) lados.push([izquierda, derecha]);
  }
  return calle && lados.length > 0 ? { calle, lados } : null;
};

// Nombres a probar para una calle escrita de más ("Bérgamo Luis Ponce de León" es la calle
// Bérgamo): el completo primero y después cada comienzo más corto, sin terminar en una
// palabra suelta como "de".
const recortes = (nombre) => {
  const palabras = String(nombre).trim().split(/\s+/);
  const lista = [palabras.join(' ')];
  for (let n = palabras.length - 1; n >= 1; n--) {
    const parcial = palabras.slice(0, n);
    if (PALABRAS_GENERICAS.has(tokens(parcial[n - 1])[0]) || significativos(parcial.join(' ')).length === 0) continue;
    lista.push(parcial.join(' '));
  }
  return lista;
};

// OpenStreetMap busca por el nombre completo de la calle: "Bv. Aparicio Saravía" no
// encuentra "Bulevar Aparicio Saravia", aunque IDEuy sí entienda la abreviatura.
const ABREVIATURAS = {
  bv: 'Bulevar', bvar: 'Bulevar', bvr: 'Bulevar', av: 'Avenida', avda: 'Avenida', cno: 'Camino',
  psje: 'Pasaje', gral: 'General', cnel: 'Coronel', dr: 'Doctor', dra: 'Doctora', tte: 'Teniente',
  cap: 'Capitán', pdte: 'Presidente', ing: 'Ingeniero', gdor: 'Gobernador'
};

const expandirAbreviaturas = (texto) =>
  String(texto).replace(/(^|\s)([A-Za-zÁÉÍÓÚáéíóú]+)\.?(?=\s|$)/g, (todo, antes, palabra) => {
    const completa = ABREVIATURAS[palabra.toLowerCase()];
    return completa ? `${antes}${completa}` : todo;
  });

// OpenStreetMap junta los números de un mismo punto en una lista ("3835 A,3839 A,3827 B")
// y a veces con letra: true si alguno es exactamente `numero`.
const incluyePortal = (houseNumber, numero) =>
  Number.isFinite(numero) &&
  String(houseNumber || '')
    .split(/[;,]/)
    .some((parte) => Number((parte.trim().match(/^(\d+)/) || [])[1]) === numero);

// Misma dirección escrita distinto ("Bulevar Aparicio Saravía 3835" / "BULEVAR APARICIO SARAVIA 3835")
const claveDireccion = (texto) => tokens(texto).join(' ');

// Distancia en metros entre dos puntos (haversine)
const distanciaMetros = (a, b) => {
  const rad = (grados) => (grados * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};

module.exports = { expandirAbreviaturas, incluyePortal, claveDireccion, partirEsquina, partirEntre, recortes, distanciaMetros, limpiar, variantes, quitarPortal, significativos, filtrarPorNombre };
