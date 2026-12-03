// Copia de server/scripts/demo/inscripcionDemo.js en formato ES module, para la demo en el navegador.
// Inscripciones de demostración: registros completos (todos finalizados) y
// coherentes entre sí, pensados para cubrir los casos posibles del formulario.
// Todos los datos son ficticios.
//
//   Caso 1  Registro "perfecto": todos los campos completos. Hogar de 6, bajo el límite.
//   Caso 2  Monoparental con beneficios: la abuela inscribe, Tarjeta Uruguay Social,
//           necesidad educativa especial, sin Inicial en 2026 y sin hermanos.
//   Caso 3  Condicional: zona de tolerancia e ingresos por encima del límite del hogar.
//   Caso 4  Hogar grande (7+), fuera de zona autorizado y edad autorizada por un
//           administrador, barrio "Otro", varios hermanos en el centro.
//   Caso 5  Mínimo: solo los campos obligatorios.
//
// Los nombres de campo son los del schema (models/Inscripto.js), con los campos
// espejados que leen los exports de Excel/PDF/SQL, igual que lo que arma el
// backend al guardar desde el formulario.

// Dígito verificador de la cédula uruguaya a partir de sus primeros 7 dígitos
const digitoVerificador = (base) => {
  const pesos = [2, 9, 8, 7, 6, 3, 4];
  const suma = String(base)
    .padStart(7, '0')
    .split('')
    .reduce((acc, d, i) => acc + ((Number(d) * pesos[i]) % 10), 0);
  return (10 - (suma % 10)) % 10;
};

// 6125347 -> "6.125.347-0"
const formatearCi = (base) => {
  const digitos = String(base).padStart(7, '0');
  return `${digitos[0]}.${digitos.slice(1, 4)}.${digitos.slice(4)}-${digitoVerificador(base)}`;
};

const MARCA_DEMO = '[DEMO]';

const INGRESO_ETIQUETA = { sorteo: 'Por sorteo', directo: 'Directamente' };

// Card 10: el formulario guarda un booleano y un array; los exports leen los
// campos sueltos del primer hermano (ver normalizarCamposDelFormulario).
const hermanosEnCentro = (hermanos) => {
  const primero = hermanos[0] || {};
  return {
    tieneHermanosPrimaria: hermanos.length > 0,
    hermanosPrimaria: hermanos,
    hermanoCentroPrimaria: hermanos.length > 0 ? 'Sí' : 'No',
    hermanoCentroPrimariaNombre: primero.nombre || '',
    hermanoCentroPrimariaApellido: '',
    hermanoCentroPrimariaNivel: primero.nivel || '',
    hermanoCentroPrimariaGrupo: primero.grupo || '',
    hermanoCentroPrimariaIngreso: INGRESO_ETIQUETA[primero.ingreso] || ''
  };
};

// Card 6: los datos de auto y moto se guardan con el nombre del formulario y
// con el que leen los exports.
const datosVehiculo = ({ auto, moto } = {}) => ({
  ...(auto && {
    marcaAuto: auto.marca,
    vehiculoMarca: auto.marca,
    modeloAuto: auto.modelo,
    vehiculoModelo: auto.modelo,
    anioAuto: auto.anio,
    vehiculoAnio: auto.anio,
    ...(auto.marcaOtro && { marcaAutoOtroAclarar: auto.marcaOtro })
  }),
  ...(moto && {
    marcaMoto: moto.marca,
    motoMarca: moto.marca,
    modeloMoto: moto.modelo,
    motoModelo: moto.modelo,
    anioMoto: moto.anio,
    motoAnio: moto.anio,
    ...(moto.marcaOtro && { marcaMotoOtroAclarar: moto.marcaOtro })
  })
});

// La pensión se guarda en `pension` y también en el nombre anterior, `planEquidad`
const pension = (valor) => ({ pension: valor, planEquidad: valor });

const observacion = (numero, descripcion) =>
  `${MARCA_DEMO} Caso ${numero}: ${descripcion}. Inscripción de demostración con datos ficticios.`;

// ---------------------------------------------------------------------------
// Caso 1: registro perfecto, todos los campos completos.
// Camila (nació en marzo de 2021) cursó Inicial 5 en 2026 y en 2027 entra a 1º.
// Vive con su madre (quien inscribe), su padre, su tío materno y sus dos
// hermanos: Santiago (3º en el centro, por sorteo) y Mateo (Inicial, se inscribe
// con ella). 6 personas: 3 adultos y 3 menores. Ingresos por debajo del límite.
// Se omiten los campos que se excluyen entre sí o que ya no se preguntan:
// "Otro" en barrio y centro, necesidad educativa especial y las preguntas
// discontinuadas (trabajo futuro y último año en el centro).
// ---------------------------------------------------------------------------
const caso1 = () => ({
  nombre1: 'Camila',
  nombre2: 'Valentina',
  apellido1: 'Ferreira',
  apellido2: 'Gómez',
  fechaNacimiento: '2021-03-12',
  condicionalEdadAutorizado: false,
  sexo: 'F',
  ci: formatearCi(6125347),

  domicilio: 'Instrucciones 1990 esq. Aparicio Saravia, casa 12 (portón verde)',
  barrio: 'Unidad Casavalle',
  zonaTolerancia: 'No',
  fueraDeZonaAutorizado: false,
  telFijo: '22000123',
  cel1: '099000123',
  cel2: '099000456',
  cel3: '099000789',
  inscriptor: 'Valeria Gómez',
  parentesco: 'Madre',

  escuelaAnioActual: 'SI',
  escuelaAnioActualExtendido: 'SI',
  ultimoCentro: 'Jardín 233',
  escuelaP: 'Publica',
  necesidadesEducativas: 'NO',
  caif: true,
  caifInicio: '2022',
  caifFin: '2023',
  clubNinos: true,
  clubNinosInicio: '2024',
  clubNinosFin: '2025',
  clubDeportivo: true,
  clubDeportivoInicio: '2025',
  clubDeportivoFin: '2026',
  centroEducativoRecreativo: true,
  centroEducativoRecreativoInicio: '2026',
  centroEducativoRecreativoFin: '2026',

  monoparental: 'NO',
  madre: true,
  padre: true,
  madrastra: false,
  padrastro: false,
  abuelos: '0',
  abuelas: '0',
  hermanos: '2',
  hermanas: '0',
  otrosAdultos: '1',
  otrosAdultosAclarar: 'Tío materno (Martín), vive en el hogar',
  otrosMenores: '0',
  discapacidad: 'Padre: hipoacusia leve (usa audífono)',
  menores: '3',
  totalIntegrantesHogar: '6',

  // Límite para 6 integrantes: $95.404
  ingresos: '72000',
  ingresosAclarar: '72000',
  ...pension(false),
  tarjetaUruguaySocial: false,
  asignacionFamiliar: true,

  trabajo: 'otro',
  trabajoOtroAclarar: 'Cuidadora domiciliaria con horario rotativo',
  vivienda: 'viviendaOtro',
  viviendaAclarar: 'Vivienda de cooperativa, en trámite de escrituración',
  vehiculo: 'autoymoto',
  ...datosVehiculo({
    auto: { marca: 'CHEVROLET', modelo: 'Corsa', anio: '2008' },
    moto: { marca: 'Otro', marcaOtro: 'Yumbo', modelo: 'Max 110', anio: '2016' }
  }),

  nivelEducativoMadre: 'secundariaCompleta',
  nivelEducativoPadre: 'utuCompleta',
  otroResponsable: 'Martín Gómez (tío materno)',
  otroResponsableNivel: 'universidadIncompleta',
  otroResponsableAclarar: 'Cursa la Tecnicatura en Administración (UTEC)',

  razonElegirInstitucion: ['propuestaEducativa', 'extensionHoraria', 'cercania', 'seguridad', 'otra'],
  razonElegirInstitucionOtra: 'Recomendación de familiares cuyos hijos ya asisten',
  sentimientoJardin: 'muyBien',
  gustaDelJardin: 'Jugar en el patio con sus amigas y las actividades de plástica',

  cantidadHermanosInscriben: '1',
  hermanosInscriben: [
    { nombre: 'Mateo Ferreira Gómez', nivel: 'Inicial', ci: formatearCi(6358120), sexo: 'M' }
  ],
  ...hermanosEnCentro([{ nombre: 'Santiago Ferreira Gómez', nivel: '3', grupo: 'B', ingreso: 'sorteo' }]),

  observaciones: observacion(1, 'todos los campos completos, hogar de 6 con ingresos bajo el límite')
});

// ---------------------------------------------------------------------------
// Caso 2: hogar monoparental con beneficios. Rosa (abuela) cría a Joaquín y a
// su hermana Abril, y recibe pensión. Sin hermanos en el centro ni que se
// inscriban, sin otros centros, sin teléfono fijo ni segundo celular. No
// concurrió a Inicial en 2026 (pasó por un CAIF) y tiene una necesidad
// educativa especial, así que se completa su aclaración. Las preguntas al niño
// quedan en blanco porque no asistió a la inscripción.
// ---------------------------------------------------------------------------
const caso2 = () => ({
  nombre1: 'Joaquín',
  apellido1: 'Pereira',
  apellido2: 'Silva',
  fechaNacimiento: '2020-07-02',
  condicionalEdadAutorizado: false,
  sexo: 'M',
  ci: formatearCi(6240915),

  domicilio: 'Cno. Casavalle 3320, apto. 4, bloque 7',
  barrio: 'Unidad Misiones',
  zonaTolerancia: 'No',
  fueraDeZonaAutorizado: false,
  cel1: '099000234',
  cel2: '099000567',
  inscriptor: 'Rosa Pereira',
  parentesco: 'Abuela',

  escuelaAnioActual: 'NO',
  escuelaAnioActualExtendido: 'NO',
  ultimoCentro: 'CAIF Los Aromos',
  escuelaP: 'Publica',
  necesidadesEducativas: 'SI',
  necesidadesEducativasAclarar: 'Retraso en el lenguaje, en seguimiento con fonoaudiología',
  caif: true,
  caifInicio: '2022',
  caifFin: '2024',

  monoparental: 'SI',
  madre: false,
  padre: false,
  madrastra: false,
  padrastro: false,
  abuelos: '0',
  abuelas: '1',
  hermanos: '0',
  hermanas: '1',
  otrosAdultos: '0',
  otrosMenores: '0',
  menores: '2',
  totalIntegrantesHogar: '3',

  // Límite para 3 integrantes: $50.623. Tarjeta Uruguay Social: estrato bajo.
  ingresos: '28000',
  ingresosAclarar: '28000',
  ...pension(true),
  tarjetaUruguaySocial: true,
  asignacionFamiliar: true,

  trabajo: 'pensionista',
  vivienda: 'cedida',
  vehiculo: 'no',

  nivelEducativoMadre: 'noAplica',
  nivelEducativoPadre: 'noAplica',
  otroResponsable: 'Rosa Pereira (abuela)',
  otroResponsableNivel: 'primariaIncompleta',

  razonElegirInstitucion: ['cercania', 'seguridad'],

  cantidadHermanosInscriben: '0',
  ...hermanosEnCentro([]),

  observaciones: observacion(2, 'hogar monoparental (abuela), pensión y Tarjeta Uruguay Social, necesidad educativa especial, sin Inicial 2026')
});

// ---------------------------------------------------------------------------
// Caso 3: inscripción condicional. Está en zona de tolerancia y sus ingresos
// superan el límite de 4 integrantes ($65.550), así que el estrato es "normal".
// Vive con su madre y su padrastro; su hermana Lucía ya está en 5º en el centro
// (ingresó directamente). Asiste a un colegio privado de tiempo no extendido.
// ---------------------------------------------------------------------------
const caso3 = () => ({
  nombre1: 'Martina',
  nombre2: 'Sofía',
  apellido1: 'Rodríguez',
  apellido2: 'Techera',
  fechaNacimiento: '2019-11-23',
  condicionalEdadAutorizado: false,
  sexo: 'F',
  ci: formatearCi(6318742),

  domicilio: 'Mendoza 2210 esq. Camino Maldonado, planta alta',
  barrio: 'Cerrito',
  zonaTolerancia: 'Sí',
  fueraDeZonaAutorizado: false,
  telFijo: '22000987',
  cel1: '099000345',
  inscriptor: 'Gabriela Techera',
  parentesco: 'Madre',

  escuelaAnioActual: 'SI',
  escuelaAnioActualExtendido: 'NO',
  ultimoCentro: 'Colegio Teresita de Lisieux',
  escuelaP: 'Privada',
  necesidadesEducativas: 'NO',
  clubDeportivo: true,
  clubDeportivoInicio: '2025',
  clubDeportivoFin: '2026',

  monoparental: 'NO',
  madre: true,
  padre: false,
  madrastra: false,
  padrastro: true,
  abuelos: '0',
  abuelas: '0',
  hermanos: '0',
  hermanas: '1',
  otrosAdultos: '0',
  otrosMenores: '0',
  menores: '2',
  totalIntegrantesHogar: '4',

  // Límite para 4 integrantes: $65.550. Supera el límite: estrato normal, condicional.
  ingresos: '82000',
  ingresosAclarar: '82000',
  ...pension(false),
  tarjetaUruguaySocial: false,
  asignacionFamiliar: false,

  trabajo: 'fijoMayor8',
  vivienda: 'viviendaTerreno',
  vehiculo: 'auto',
  ...datosVehiculo({ auto: { marca: 'TOYOTA', modelo: 'Hilux', anio: '2019' } }),

  nivelEducativoMadre: 'universidadCompleta',
  nivelEducativoPadre: 'secundariaIncompleta',

  razonElegirInstitucion: ['propuestaEducativa', 'extensionHoraria'],
  sentimientoJardin: 'bien',

  cantidadHermanosInscriben: '0',
  ...hermanosEnCentro([{ nombre: 'Lucía Rodríguez Techera', nivel: '5', grupo: 'A', ingreso: 'directo' }]),

  observaciones: observacion(3, 'condicional por zona de tolerancia e ingresos sobre el límite de 4 integrantes')
});

// ---------------------------------------------------------------------------
// Caso 4: hogar grande (más de 7, sin límite de ingresos) y situaciones que
// autoriza un administrador: vive fuera de zona (sin respuesta en "zona de
// tolerancia") y supera la edad reglamentaria. Barrio "Otro". Dos hermanos ya
// están en el centro (uno por sorteo y otro directamente) y otros dos se
// inscriben con él. Solo tiene celular 1. Nivel educativo bajo, trabajo
// ocasional y terreno ocupado.
// ---------------------------------------------------------------------------
const caso4 = () => ({
  nombre1: 'Thiago',
  apellido1: 'Núñez',
  apellido2: 'Acosta',
  fechaNacimiento: '2017-05-20',
  condicionalEdadAutorizado: true,
  sexo: 'M',
  ci: formatearCi(6052286),

  domicilio: 'Pasaje 3 s/n, a 200 m de la cancha, casa de bloques celeste',
  barrio: 'otro',
  barrioAclarar: 'Asentamiento Nuevo Amanecer',
  fueraDeZonaAutorizado: true,
  cel1: '099000678',
  inscriptor: 'Carolina Acosta',
  parentesco: 'Madre',

  escuelaAnioActual: 'NO',
  escuelaAnioActualExtendido: 'NO',
  ultimoCentro: 'Escuela 168 (3º año)',
  escuelaP: 'Publica',
  necesidadesEducativas: 'NO',

  monoparental: 'NO',
  madre: true,
  padre: true,
  madrastra: false,
  padrastro: false,
  abuelos: '1',
  abuelas: '1',
  hermanos: '2',
  hermanas: '2',
  otrosAdultos: '0',
  otrosMenores: '1',
  otrosMenoresAclarar: 'Primo, 5 años',
  menores: 'masde4',
  totalIntegrantesHogar: 'masde7',

  // Más de 7 integrantes: no hay límite de ingresos
  ingresos: '130000',
  ingresosAclarar: '130000',
  ...pension(false),
  tarjetaUruguaySocial: false,
  asignacionFamiliar: true,

  trabajo: 'ocasionales',
  vivienda: 'ocupaTerreno',
  vehiculo: 'moto',
  ...datosVehiculo({ moto: { marca: 'HONDA', modelo: 'Titan', anio: '2012' } }),

  nivelEducativoMadre: 'primariaCompleta',
  nivelEducativoPadre: 'primariaIncompleta',

  razonElegirInstitucion: ['propuestaEducativa', 'extensionHoraria'],
  sentimientoJardin: 'regular',

  cantidadHermanosInscriben: '2',
  hermanosInscriben: [
    { nombre: 'Julia Núñez Acosta', nivel: 'Inicial', ci: formatearCi(6410033), sexo: 'F' },
    { nombre: 'Tomás Núñez Acosta', nivel: 'Inicial', ci: formatearCi(6410041), sexo: 'M' }
  ],
  ...hermanosEnCentro([
    { nombre: 'Bruno Núñez Acosta', nivel: '6', grupo: 'C', ingreso: 'directo' },
    { nombre: 'Emma Núñez Acosta', nivel: '4', grupo: 'A', ingreso: 'sorteo' }
  ]),

  observaciones: observacion(4, 'hogar de más de 7, fuera de zona y edad autorizados por un administrador, barrio "Otro"')
});

// ---------------------------------------------------------------------------
// Caso 5: solo los campos obligatorios. Padre solo con su hija (monoparental),
// sin segundos nombres, teléfonos adicionales, otros centros ni hermanos.
// ---------------------------------------------------------------------------
const caso5 = () => ({
  nombre1: 'Valentina',
  apellido1: 'Álvarez',
  fechaNacimiento: '2019-09-30',
  sexo: 'F',
  ci: formatearCi(6287654),

  domicilio: 'Gral. Flores 4520, apto. 2',
  barrio: 'Bonomi',
  zonaTolerancia: 'No',
  cel1: '099000789',
  inscriptor: 'Diego Álvarez',
  parentesco: 'Padre',

  escuelaAnioActual: 'SI',
  escuelaAnioActualExtendido: 'NO',
  ultimoCentro: 'Jardín 120',
  escuelaP: 'Privada',
  necesidadesEducativas: 'NO',

  monoparental: 'SI',
  padre: true,
  menores: '1',
  totalIntegrantesHogar: '2',

  // Límite para 2 integrantes: $35.696
  ingresos: '32000',
  ingresosAclarar: '32000',

  trabajo: 'fijoMenor8',
  vivienda: 'alquila',
  vehiculo: 'no',

  nivelEducativoPadre: 'secundariaCompleta',

  razonElegirInstitucion: ['propuestaEducativa'],

  ...hermanosEnCentro([]),

  observaciones: observacion(5, 'solo campos obligatorios')
});

const CASOS = [
  { numero: 1, titulo: 'Registro perfecto, todos los campos', estrato: 'bajo', condicional: false, crear: caso1 },
  { numero: 2, titulo: 'Monoparental con beneficios y necesidad educativa especial', estrato: 'bajo', condicional: false, crear: caso2 },
  { numero: 3, titulo: 'Condicional por zona de tolerancia e ingresos', estrato: 'normal', condicional: true, crear: caso3 },
  { numero: 4, titulo: 'Hogar de más de 7, fuera de zona y edad autorizados', estrato: 'bajo', condicional: false, crear: caso4 },
  { numero: 5, titulo: 'Solo campos obligatorios', estrato: 'bajo', condicional: false, crear: caso5 }
];

// Datos listos para guardar de cada caso, con su estado "finalizado"
const crearCasosDemo = () =>
  CASOS.map(({ numero, titulo, estrato, condicional, crear }) => ({
    numero,
    titulo,
    estrato,
    condicional,
    datos: { ...crear(), estado: 'finalizado' }
  }));

export { crearCasosDemo, formatearCi, digitoVerificador, MARCA_DEMO };
