import zonaGeoJson from '../data/zonaCentro.json';

// Polígonos dibujados en Google My Maps (KML "Inscripciones Centro"), convertidos
// a GeoJSON en src/data/zonaCentro.json. Las coordenadas van como [lng, lat].
// Si se redibuja la zona, hay que volver a exportar el KML y regenerar ese archivo.
const features = zonaGeoJson.features;

export const POLIGONOS = features.filter((f) => f.geometry.type === 'Polygon');

const escuela = features.find((f) => f.properties.tipo === 'escuela');
export const ESCUELA = { nombre: escuela.properties.name, lng: escuela.geometry.coordinates[0], lat: escuela.geometry.coordinates[1] };

// [[sur, oeste], [norte, este]] de la zona principal, para encuadrar el mapa
const anilloZona = POLIGONOS.find((f) => f.properties.tipo === 'zona').geometry.coordinates[0];
export const LIMITES_ZONA = [
  [Math.min(...anilloZona.map(([, lat]) => lat)), Math.min(...anilloZona.map(([lng]) => lng))],
  [Math.max(...anilloZona.map(([, lat]) => lat)), Math.max(...anilloZona.map(([lng]) => lng))]
];

// Ray casting
const puntoEnAnillo = (lat, lng, anillo) => {
  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    const cruzaLatitud = (yi > lat) !== (yj > lat);
    if (cruzaLatitud && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
};

const poligonoQueContiene = (lat, lng, tipo) =>
  POLIGONOS.find((p) => p.properties.tipo === tipo && puntoEnAnillo(lat, lng, p.geometry.coordinates[0]));

// 'zona' | 'tolerancia' | 'fuera' (con el nombre del polígono cuando aplica).
// La zona tiene prioridad: los bordes de las áreas de tolerancia se solapan con ella
// en franjas mínimas, y ahí manda la zona.
export const clasificarUbicacion = (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const zona = poligonoQueContiene(lat, lng, 'zona');
  if (zona) return { tipo: 'zona', nombre: zona.properties.name };

  const tolerancia = poligonoQueContiene(lat, lng, 'tolerancia');
  if (tolerancia) return { tipo: 'tolerancia', nombre: tolerancia.properties.name };

  return { tipo: 'fuera', nombre: null };
};

// Valor para el select "¿Está en zona de tolerancia?". Fuera de zona no tiene
// valor propio en el select, por eso se deja vacío para que lo resuelva la persona.
export const zonaToleranciaDesde = (clasificacion) => {
  if (!clasificacion) return '';
  if (clasificacion.tipo === 'zona') return 'No';
  if (clasificacion.tipo === 'tolerancia') return 'Sí';
  return '';
};
