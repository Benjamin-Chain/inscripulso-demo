// Copia de server/utils/estrato.js (ES module) para la demo en el navegador.
// Reglas de estrato socioeconómico y condicionalidad.
//
// Son funciones puras (no dependen de Mongoose) para poder probarlas y usarlas
// tanto desde el modelo como desde el script de reclasificación.
//
// - Estrato 'normal': los ingresos líquidos del hogar EXCEDEN el límite de
//   estrato bajo para su cantidad de integrantes. 'bajo' en cualquier otro caso
//   (dentro del límite, 7+ integrantes que no tienen límite, o con Tarjeta
//   Uruguay Social, que es estrato bajo por definición).
// - Condicional: ingresos que exceden el límite, o zona de tolerancia
//   ("¿Está en zona de tolerancia?" = Sí). Es la misma regla que le muestra el
//   formulario al usuario (ver IngresosBeneficiosCard.jsx). La zona de
//   tolerancia no cambia el estrato: ese depende solo de los ingresos.
// - La Asignación Familiar es informativa y no cambia nada.

const RAZON_INGRESOS = 'ingresos_superan_limite';
const RAZON_ZONA_TOLERANCIA = 'zona_tolerancia';

const ETIQUETAS_RAZONES = {
  [RAZON_INGRESOS]: 'Ingresos superan el límite de estrato bajo',
  [RAZON_ZONA_TOLERANCIA]: 'Zona de tolerancia'
};

// Límite de ingresos según la cantidad de integrantes. null = sin límite
// (7+ personas, "más de 7" o un dato inválido).
function limiteDeIngresos(totalIntegrantesHogar, limits) {
  const total = parseInt(totalIntegrantesHogar, 10) || 0;
  if (total >= 1 && total <= 6) {
    const limite = (limits || {})[total];
    return limite !== undefined && limite !== null ? Number(limite) : null;
  }
  return null;
}

// El formulario guarda 'Sí' / 'No'; se tolera sin tilde y en cualquier caja.
function estaEnZonaTolerancia(valor) {
  if (valor === undefined || valor === null) return false;
  const texto = String(valor).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  return texto === 'si';
}

function calcularEstratoYCondicionalidad(datos, limits) {
  const d = datos || {};
  const limite = limiteDeIngresos(d.totalIntegrantesHogar, limits);
  const ingresos = parseFloat(d.ingresosAclarar?.toString().replace(/[^\d.]/g, '')) || 0;
  const tieneBeneficios = !!d.tarjetaUruguaySocial;

  const superaLimite = !tieneBeneficios && limite !== null && ingresos > limite;

  const razonesCondicional = [];
  if (superaLimite) razonesCondicional.push(RAZON_INGRESOS);
  if (estaEnZonaTolerancia(d.zonaTolerancia)) razonesCondicional.push(RAZON_ZONA_TOLERANCIA);

  return {
    estratoSocioeconomico: superaLimite ? 'normal' : 'bajo',
    estadoCondicional: razonesCondicional.length > 0,
    razonesCondicional
  };
}

function etiquetaRazon(razon) {
  return ETIQUETAS_RAZONES[razon] || String(razon);
}

// Razones en texto legible para Excel/PDF; '' si no hay.
function textoRazones(razones) {
  if (!razones) return '';
  return Array.from(razones).map(etiquetaRazon).join(', ');
}

export {
  RAZON_INGRESOS,
  RAZON_ZONA_TOLERANCIA,
  limiteDeIngresos,
  estaEnZonaTolerancia,
  calcularEstratoYCondicionalidad,
  etiquetaRazon,
  textoRazones
};
