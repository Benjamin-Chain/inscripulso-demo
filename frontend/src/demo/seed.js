// Datos iniciales de la demo. Todo es ficticio: parte de los cinco casos de
// demostración del servidor (casos.js) y genera variantes con nombres, fechas,
// ingresos y voluntarios distintos para que el listado, las métricas y el
// sorteo tengan volumen.

import { crearCasosDemo, formatearCi } from './casos';
import { calcularEstratoYCondicionalidad } from './estrato';

export const DEFAULT_ESTRATO_LIMITS = { 1: 19706, 2: 35696, 3: 50623, 4: 65550, 5: 80477, 6: 95404 };
export const DEFAULT_SORTEO_CONFIG = {
  maxSorteadosPrincipales: 24,
  maxVaronesPrincipales: 12,
  maxNenasPrincipales: 12,
  maxSuplentesVarones: 4,
  maxSuplentesNenas: 4,
};
export const DEFAULT_EDAD_CONFIG = { edadMinima: 4, edadMaxima: 8 };

export const DEMO_PASSWORD = 'demo1234';

const NENAS = ['Sofía', 'Valentina', 'Martina', 'Emma', 'Catalina', 'Julieta', 'Isabella', 'Renata', 'Mía', 'Lola', 'Abril', 'Agustina', 'Victoria', 'Florencia', 'Camila', 'Paulina'];
const VARONES = ['Mateo', 'Thiago', 'Joaquín', 'Santiago', 'Lucas', 'Benicio', 'Bruno', 'Felipe', 'Lautaro', 'Tomás', 'Facundo', 'Gael', 'Ignacio', 'Franco', 'Valentino', 'Juan Cruz'];
const ADULTOS = ['Andrea', 'Carolina', 'Paola', 'Natalia', 'Verónica', 'Silvana', 'Lorena', 'Mariana', 'Fernando', 'Diego', 'Gonzalo', 'Pablo'];
const APELLIDOS = ['Acosta', 'Benítez', 'Cabrera', 'Duarte', 'Ferreira', 'Garrido', 'Ibarra', 'Larrañaga', 'Medina', 'Núñez', 'Olivera', 'Pereyra', 'Quiroga', 'Rivero', 'Sosa', 'Techera', 'Vázquez', 'Zabala', 'Correa', 'Machado'];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexId = (rand) => Array.from({ length: 24 }, () => Math.floor(rand() * 16).toString(16)).join('');

function crearUsuarios(rand) {
  const ahora = new Date().toISOString();
  const base = [
    { username: 'admin', nombre: 'Administración Demo', role: 'administrador', email: 'admin@ejemplo.edu.uy' },
    { username: 'voluntario', nombre: 'Lucía Martínez', role: 'voluntario', email: 'lucia@ejemplo.edu.uy' },
    { username: 'martin.silva', nombre: 'Martín Silva', role: 'voluntario', email: 'martin@ejemplo.edu.uy' },
    { username: 'ana.correa', nombre: 'Ana Correa', role: 'voluntario', email: 'ana@ejemplo.edu.uy' },
    { username: 'visitante', nombre: 'Visita Demo', role: 'visitado', email: 'visita@ejemplo.edu.uy' },
  ];
  return base.map((u) => ({ _id: hexId(rand), ...u, password: DEMO_PASSWORD, activo: true, createdAt: ahora, updatedAt: ahora }));
}

// Reemplaza apellidos y nombres del caso base para crear una familia nueva.
function variante(caso, i, rand, pick) {
  const d = JSON.parse(JSON.stringify(caso.datos));
  const sexo = rand() < 0.5 ? 'F' : 'M';
  const [ap1, ap2] = [pick(APELLIDOS), pick(APELLIDOS)];
  const reemplazar = (texto) =>
    String(texto || '')
      .split(caso.datos.apellido1).join(ap1)
      .split(caso.datos.apellido2 || '§').join(ap2);

  d.sexo = sexo;
  d.nombre1 = pick(sexo === 'F' ? NENAS : VARONES);
  d.nombre2 = rand() < 0.4 ? pick(sexo === 'F' ? NENAS : VARONES) : '';
  d.apellido1 = ap1;
  d.apellido2 = ap2;
  d.ci = formatearCi(5200000 + Math.floor(rand() * 900000));
  d.inscriptor = `${pick(ADULTOS)} ${ap2}`;
  const anio = 2018 + Math.floor(rand() * 4);
  const mes = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
  const dia = String(1 + Math.floor(rand() * 28)).padStart(2, '0');
  d.fechaNacimiento = `${anio}-${mes}-${dia}`;

  const ingresosBase = Number(d.ingresosAclarar) || 30000;
  const ingresos = Math.round((ingresosBase * (0.6 + rand() * 0.8)) / 500) * 500;
  d.ingresosAclarar = String(ingresos);
  d.ingresos = String(ingresos);

  if (Array.isArray(d.hermanosInscriben)) {
    d.hermanosInscriben = d.hermanosInscriben.map((h) => ({
      ...h,
      nombre: reemplazar(h.nombre),
      ci: formatearCi(5200000 + Math.floor(rand() * 900000)),
    }));
  }
  if (Array.isArray(d.hermanosPrimaria)) {
    d.hermanosPrimaria = d.hermanosPrimaria.map((h) => ({ ...h, nombre: reemplazar(h.nombre) }));
    d.hermanoCentroPrimariaNombre = reemplazar(d.hermanoCentroPrimariaNombre);
  }
  // Para que los volúmenes sean realistas, la mayoría de las familias nuevas no tiene hermanos.
  if (rand() < 0.65) {
    Object.assign(d, {
      tieneHermanosPrimaria: false,
      hermanosPrimaria: [],
      hermanoCentroPrimaria: 'No',
      hermanoCentroPrimariaNombre: '',
      hermanoCentroPrimariaApellido: '',
      hermanoCentroPrimariaNivel: '',
      hermanoCentroPrimariaGrupo: '',
      hermanoCentroPrimariaIngreso: '',
    });
  }
  if (rand() < 0.75) {
    d.hermanosInscriben = [];
    d.cantidadHermanosInscriben = '0';
  }
  d.observaciones = '';
  return d;
}

function crearInscripciones({ anio, cantidad, usuarios, rand, limits, diasAtras }) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const casos = crearCasosDemo();
  const voluntarios = usuarios.filter((u) => u.role !== 'visitado');
  const ahora = Date.now();

  return Array.from({ length: cantidad }, (_, i) => {
    const caso = casos[i % casos.length];
    const datos = i < casos.length ? JSON.parse(JSON.stringify(caso.datos)) : variante(caso, i, rand, pick);
    const autor = voluntarios[i % voluntarios.length];
    const fecha = new Date(ahora - Math.floor(rand() * diasAtras * 86_400_000) - (cantidad - i) * 600_000).toISOString();
    const pendiente = i >= casos.length && rand() < 0.12;
    const fuera = !pendiente && i >= casos.length && rand() < 0.05;
    const calculo = calcularEstratoYCondicionalidad(datos, limits);
    return {
      ...datos,
      _id: hexId(rand),
      numeroInscripcion: i + 1,
      estado: pendiente ? 'pendiente' : 'finalizado',
      funcionario: autor.username,
      createdBy: autor._id,
      fechaInscripcion: fecha,
      createdAt: fecha,
      updatedAt: fecha,
      fueraDeSorteo: fuera,
      fueraDeSorteoMotivo: fuera ? 'sin_interes' : '',
      fueraDeSorteoNota: fuera ? 'La familia avisó que no va a continuar (dato ficticio).' : '',
      ...calculo,
    };
  }).sort((a, b) => a.fechaInscripcion.localeCompare(b.fechaInscripcion))
    .map((doc, i) => ({ ...doc, numeroInscripcion: i + 1 }));
}

export function crearDatosIniciales() {
  const rand = mulberry32(2027);
  const anioActivo = new Date().getFullYear() + 1;
  const usuarios = crearUsuarios(rand);
  const fechaSorteo = new Date();
  fechaSorteo.setDate(fechaSorteo.getDate() + 20);

  const activas = crearInscripciones({ anio: anioActivo, cantidad: 64, usuarios, rand, limits: DEFAULT_ESTRATO_LIMITS, diasAtras: 21 });
  const archivadas = crearInscripciones({ anio: anioActivo - 1, cantidad: 18, usuarios, rand, limits: DEFAULT_ESTRATO_LIMITS, diasAtras: 400 });

  return {
    version: 1,
    users: usuarios,
    config: {
      estratoLimits: { ...DEFAULT_ESTRATO_LIMITS },
      sorteoConfig: { ...DEFAULT_SORTEO_CONFIG },
      edadConfig: { ...DEFAULT_EDAD_CONFIG },
      anioActivo,
      fechaSorteo: fechaSorteo.toISOString(),
      historial: [],
    },
    inscriptos: { [anioActivo]: activas, [anioActivo - 1]: archivadas },
    counters: {
      [`numeroInscripcion_${anioActivo}`]: activas.length,
      [`numeroInscripcion_${anioActivo - 1}`]: archivadas.length,
    },
    sorteoState: null,
    sorteoHistory: [],
  };
}
