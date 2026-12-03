const mongoose = require('mongoose');
const { limiteDeIngresos, calcularEstratoYCondicionalidad } = require('../utils/estrato');
const inscriptoSchema = new mongoose.Schema({
    // Datos personales del estudiante (Card 1) 
    nombre1: {
        type: String,
        trim: true
    },
    nombre2: {
        type: String,
        trim: true
    },
    apellido1: {
        type: String,
        trim: true
    },
    apellido2: {
        type: String,
        trim: true
    },
    fechaNacimiento: {
        type: String,
        trim: true
    },
    // Inscripción condicional excluyente por edad: el/la niño/a no cumple
    // la edad reglamentaria, pero un administrador autorizó la
    // inscripción igual, tal como se informa en la FAQ de /consultas.
    condicionalEdadAutorizado: {
        type: Boolean,
        default: false
    },
    // Marca interna (solo administradores): la inscripción queda excluida del
    // sorteo (ej. no cumple la edad o la familia ya no tiene interés). Solo
    // se modifica desde PATCH /api/inscriptos/:id/fuera-de-sorteo; el
    // formulario nunca la escribe y los no-admin ni siquiera la reciben.
    fueraDeSorteo: {
        type: Boolean,
        default: false
    },
    fueraDeSorteoMotivo: {
        type: String,
        enum: ['', 'edad', 'sin_interes', 'otro'],
        default: ''
    },
    fueraDeSorteoNota: {
        type: String,
        trim: true,
        default: ''
    },
    sexo: {
        type: String,
        trim: true
    },
    ci: {
        type: String,
        trim: true
    },
    // Domicilio y contacto (Card 2) 
    domicilio: {
        type: String,
        trim: true
    },
    // Punto elegido en el mapa del formulario (servicio de direcciones IDEuy), para
    // armar el enlace a Google Maps. Es opcional: las inscripciones anteriores no lo
    // tienen y el enlace se arma entonces con el texto del domicilio.
    domicilioLat: {
        type: Number,
        min: -90,
        max: 90
    },
    domicilioLng: {
        type: Number,
        min: -180,
        max: 180
    },
    // De dónde salió el punto: 'busqueda' (portal exacto), 'aproximada' (portal más
    // cercano) o 'manual' (clic o pin arrastrado). Sin enum a propósito: el formulario
    // manda null para borrar el punto y un enum rechazaría ese valor.
    domicilioUbicacion: {
        type: String,
        trim: true
    },
    barrio: {
        type: String,
        trim: true
    },
    barrioAclarar: {
        type: String,
        trim: true
    },
    // El formulario (DomicilioContactoCard) y los exports usan
    // `zonaTolerancia`; `fueraDeZona` quedó del importador de Excel.
    // Se mantienen los dos: el formulario escribe zonaTolerancia.
    zonaTolerancia: {
        type: String,
        trim: true
    },
    fueraDeZonaAutorizado: {
        type: Boolean,
        default: false
    },
    fueraDeZona: {
        type: String,
        trim: true
    },
    telFijo: {
        type: String,
        trim: true
    },
    cel1: {
        type: String,
        trim: true
    },
    cel2: {
        type: String,
        trim: true
    },
    cel3: {
        type: String,
        trim: true
    },
    inscriptor: {
        type: String,
        trim: true
    },
    parentesco: {
        type: String,
        trim: true
    },
    // Trayectoria educativa (Card 3) 
    escuelaAnioActual: {
        type: String,
        trim: true
    },
    escuelaAnioActualExtendido: {
        type: String,
        trim: true
    },
    escuelaUltimo: {
        type: String,
        trim: true
    },
    ultimoCentro: {
        type: String,
        trim: true
    },
    ultimoCentroAclarar: {
        type: String,
        trim: true
    },
    escuelaP: {
        type: String,
        trim: true
    },
    necesidadesEducativas: {
        type: String,
        trim: true
    },
    necesidadesEducativasAclarar: {
        type: String,
        trim: true
    },
    // Otros centros 
    caif: {
        type: Boolean,
        default: false
    },
    caifInicio: {
        type: String,
        trim: true
    },
    caifFin: {
        type: String,
        trim: true
    },
    clubNinos: {
        type: Boolean,
        default: false
    },
    clubNinosInicio: {
        type: String,
        trim: true
    },
    clubNinosFin: {
        type: String,
        trim: true
    },
    clubDeportivo: {
        type: Boolean,
        default: false
    },
    clubDeportivoInicio: {
        type: String,
        trim: true
    },
    clubDeportivoFin: {
        type: String,
        trim: true
    },
    centroEducativoRecreativo: {
        type: Boolean,
        default: false
    },
    centroEducativoRecreativoInicio: {
        type: String,
        trim: true
    },
    centroEducativoRecreativoFin: {
        type: String,
        trim: true
    },
    // Composición del hogar (Card 4) 
    monoparental: {
        type: String,
        trim: true
    },
    madre: {
        type: Boolean,
        default: false
    },
    padre: {
        type: Boolean,
        default: false
    },
    madrastra: {
        type: Boolean,
        default: false
    },
    padrastro: {
        type: Boolean,
        default: false
    },
    abueloM: {
        type: String,
        trim: true
    },
    abuelaM: {
        type: String,
        trim: true
    },
    abueloP: {
        type: String,
        trim: true
    },
    abuelaP: {
        type: String,
        trim: true
    },
    // NOTA: "hermanos" estaba definido como array de subdocumentos
    // ({nombre, edad, relacion}), pero el formulario (ComposicionHogarCard)
    // y los exports (Excel/PDF/SQL) siempre lo trataron como un simple
    // conteo de hermanos varones en el hogar, igual que "hermanas". Ese
    // desajuste de tipo hacía que Mongoose rechazara CUALQUIER guardado que
    // mandara un valor no vacío acá (CastError: "Cast to embedded failed").
    // Se corrige para que sea consistente con "hermanas" y con cómo se usa
    // en el resto del código.
    // Conteos que carga ComposicionHogarCard. Los booleanos abueloM/
    // abuelaM/abueloP/abuelaP quedaron de una versión anterior del form.
    abuelos: {
        type: String,
        trim: true
    },
    abuelas: {
        type: String,
        trim: true
    },
    hermanos: {
        type: String,
        trim: true
    },
    hermanas: {
        type: String,
        trim: true
    },
    otrosAdultos: {
        type: String,
        trim: true
    },
    otrosMenores: {
        type: String,
        trim: true
    },
    otrosAdultosAclarar: {
        type: String,
        trim: true
    },
    otrosMenoresAclarar: {
        type: String,
        trim: true
    },
    aclaraciones: {
        type: String,
        trim: true
    },
    discapacidad: {
        type: String,
        trim: true
    },
    menores: {
        type: String,
        trim: true
    },
    totalIntegrantesHogar: {
        type: String,
        trim: true
    },
    // Ingresos y beneficios (Card 5) 
    ingresos: {
        type: String,
        trim: true
    },
    ingresosAclarar: {
        type: String,
        trim: true
    },
    // Aclaración opcional de cómo se justifica el monto (recibos u otro respaldo)
    ingresosJustificacion: {
        type: String,
        trim: true
    },
    // "Pensión (discapacidad, militar, fallecimiento, etc)". No implica estrato bajo.
    // Sin default a propósito: undefined significa "registro anterior a este campo",
    // y en ese caso vale lo que diga planEquidad (ver utils/pension.js).
    pension: {
        type: Boolean
    },
    // Nombre anterior de la pensión (venía del "Plan Equidad"). Los registros de
    // 2026 y anteriores solo tienen este; el formulario ahora escribe `pension` y
    // lo copia acá para que los exports y consultas viejas sigan funcionando.
    planEquidad: {
        type: Boolean,
        default: false
    },
    tarjetaUruguaySocial: {
        type: Boolean,
        default: false
    },
    asignacionFamiliar: {
        type: Boolean,
        default: false
    },
    // Vivienda, trabajo y bienes (Card 6) 
    trabajo: {
        type: String,
        trim: true
    },
    vivienda: {
        type: String,
        trim: true
    },
    viviendaAclarar: {
        type: String,
        trim: true
    },
    // Gasto mensual de la vivienda (alquiler, cuota, contribución, etc.). No incluye
    // comida, luz ni otros servicios. Opcional; solo dígitos y punto.
    gastoVivienda: {
        type: String,
        trim: true
    },
    vehiculo: {
        type: String,
        trim: true
    },
    vehiculoTipo: {
        type: String,
        trim: true
    },
    vehiculoMarca: {
        type: String,
        trim: true
    },
    vehiculoModelo: {
        type: String,
        trim: true
    },
    vehiculoAnio: {
        type: String,
        trim: true
    },
    vehiculoAclaraciones: {
        type: String,
        trim: true
    },
    // Aclaraciones y datos de moto que carga ViviendaTrabajoCard. Los
    // generadores de Excel/PDF leen trabajoOtroAclarar, vehiculoOtroAclarar
    // y moto*, así que se guardan con esos nombres.
    trabajoOtroAclarar: {
        type: String,
        trim: true
    },
    vehiculoOtroAclarar: {
        type: String,
        trim: true
    },
    marcaAutoOtroAclarar: {
        type: String,
        trim: true
    },
    // Nombres con los que el formulario carga y vuelve a leer los datos
    // del vehículo. Se mantienen sincronizados con vehiculo*/moto*, que
    // son los que leen los generadores de Excel/PDF/SQL.
    marcaAuto: {
        type: String,
        trim: true
    },
    modeloAuto: {
        type: String,
        trim: true
    },
    anioAuto: {
        type: String,
        trim: true
    },
    marcaMoto: {
        type: String,
        trim: true
    },
    modeloMoto: {
        type: String,
        trim: true
    },
    anioMoto: {
        type: String,
        trim: true
    },
    motoMarca: {
        type: String,
        trim: true
    },
    motoModelo: {
        type: String,
        trim: true
    },
    motoAnio: {
        type: String,
        trim: true
    },
    motoAclaraciones: {
        type: String,
        trim: true
    },
    marcaMotoOtroAclarar: {
        type: String,
        trim: true
    },
    // Nivel educativo (Card 7) 
    nivelEducativoMadre: {
        type: String,
        trim: true
    },
    nivelEducativoPadre: {
        type: String,
        trim: true
    },
    otroResponsable: {
        type: String,
        trim: true
    },
    otroResponsableQuien: {
        type: String,
        trim: true
    },
    otroResponsableAclarar: {
        type: String,
        trim: true
    },
    otroResponsableNivel: {
        type: String,
        trim: true
    },
    // Motivaciones y expectativas (Card 8) 
    propuestaEducativa: {
        type: String,
        trim: true
    },
    extensionHoraria: {
        type: String,
        trim: true
    },
    cercania: {
        type: String,
        trim: true
    },
    seguridad: {
        type: String,
        trim: true
    },
    otraRazon: {
        type: String,
        trim: true
    },
    // Motivaciones y expectativas (Card 8)
    razonElegirInstitucion: {
        type: [String],
        default: []
    },
    razonElegirInstitucionOtra: {
        type: String,
        trim: true
    },
    otraRazonAclarar: {
        type: String,
        trim: true
    },
    ultimoAnioCentroEstudios: {
        type: String,
        trim: true
    },
    trabajoFuturo: {
        type: String,
        trim: true
    },
    trabajoFuturoTipo: {
        type: String,
        trim: true
    },
    trabajoFuturoTipoOtro: {
        type: String,
        trim: true
    },
    sentimientoJardin: {
        type: String,
        trim: true
    },
    gustaDelJardin: {
        type: String,
        trim: true
    },
    // Hermanos que se inscriben (Card 9) - Opcional 
    cantidadHermanosInscriben: {
        type: String,
        trim: true
    },
    hermanosInscriben: {
        type: [{
            nombre: { type: String, trim: true },
            nivel: { type: String, trim: true },
            ci: { type: String, trim: true },
            sexo: { type: String, trim: true },
            // Opcionales, solo si el niño/a asiste a la inscripción
            sentimientoJardin: { type: String, trim: true },
            gustaDelJardin: { type: String, trim: true }
        }],
        default: []
    },
    hermano1Nombre: {
        type: String,
        trim: true
    },
    hermano1Nivel: {
        type: String,
        trim: true
    },
    hermano1Cedula: {
        type: String,
        trim: true
    },
    hermano2Nombre: {
        type: String,
        trim: true
    },
    hermano2Nivel: {
        type: String,
        trim: true
    },
    hermano2Cedula: {
        type: String,
        trim: true
    },
    hermano3Nombre: {
        type: String,
        trim: true
    },
    hermano3Nivel: {
        type: String,
        trim: true
    },
    hermano3Cedula: {
        type: String,
        trim: true
    },
    // Hermanos en el centro (Card 10) - Obligatoria (sin default: undefined = sin responder)
    // HermanosCentroCard trabaja con estos dos; los campos
    // hermanoCentroPrimaria* son los que leen los exports y se completan
    // a partir de estos en routes/inscriptos.js.
    // Cada elemento de hermanosPrimaria es { nombre, nivel, grupo, ingreso },
    // con ingreso = 'sorteo' | 'directo' (cómo entró ese hermano al centro).
    tieneHermanosPrimaria: {
        type: Boolean
    },
    hermanosPrimaria: {
        type: Array,
        default: []
    },
    hermanoCentroPrimaria: {
        type: String,
        trim: true
    },
    hermanoCentroPrimariaNombre: {
        type: String,
        trim: true
    },
    hermanoCentroPrimariaApellido: {
        type: String,
        trim: true
    },
    hermanoCentroPrimariaNivel: {
        type: String,
        trim: true
    },
    hermanoCentroPrimariaGrupo: {
        type: String,
        trim: true
    },
    // 'Por sorteo' | 'Directamente' (texto legible para los exports)
    hermanoCentroPrimariaIngreso: {
        type: String,
        trim: true
    },
    // Observaciones y funcionario (Card 11) 
    funcionario: {
        type: String,
        trim: true
    },
    observaciones: {
        type: String,
        trim: true
    },
    // Metadatos del sistema 
    numeroInscripcion: {
        type: Number,
        unique: true,
        sparse: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['pendiente', 'finalizado'],
        default: 'pendiente'
    },
    fechaInscripcion: {
        type: Date,
        default: Date.now
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Estratificación socioeconómica y condicionalidad
    estratoSocioeconomico: {
        type: String,
        enum: ['bajo', 'normal'],
        default: null
    },
    estadoCondicional: {
        type: Boolean,
        default: false
    },
    razonesCondicional: {
        type: [String],
        enum: ['ingresos_superan_limite', 'zona_tolerancia'],
        default: []
    }
}, {
    timestamps: true // Agrega createdAt y updatedAt automáticamente 
});
// Índices para mejorar performance 
inscriptoSchema.index({
    ci: 1
}); // Índice único en cédula 
inscriptoSchema.index({
    numeroInscripcion: 1
}); // Índice único en número de inscripción
inscriptoSchema.index({
    estado: 1
}); // Índice en estado 
inscriptoSchema.index({
    createdBy: 1
}); // Índice en usuario creador 
inscriptoSchema.index({
    fechaInscripcion: -1
}); // Índice en fecha (descendente) 
// Virtual para nombre completo 
inscriptoSchema.virtual('nombreCompleto').get(function() {
    const nombres = [this.nombre1, this.nombre2].filter(Boolean).join(' ');
    const apellidos = [this.apellido1, this.apellido2].filter(Boolean).join(' ');
    return `${nombres} ${apellidos}`.trim();
});
// Método para verificar si la inscripción está completa 
inscriptoSchema.methods.isComplete = function() {
    const requiredFields = ['nombre1', 'apellido1', 'fechaNacimiento', 'sexo', 'ci', 'domicilio', 'barrio', 'zonaTolerancia', 'cel1', 'inscriptor', 'parentesco', 'escuelaAnioActual', 'escuelaAnioActualExtendido', 'ultimoCentro', 'escuelaP', 'necesidadesEducativas', 'monoparental', 'menores', 'totalIntegrantesHogar', 'ingresos', 'ingresosAclarar', 'trabajo', 'vivienda', 'vehiculo', 'nivelEducativoMadre', 'nivelEducativoPadre', 'ultimoAnioCentroEstudios', 'trabajoFuturo', 'trabajoFuturoTipo', 'funcionario'];
    return requiredFields.every(field => this[field] && this[field].toString().trim() !== '');
};

// Valores por default: se usan únicamente si no se pasa una configuración
// explícita (ej. scripts viejos o si por algún motivo no se pudo leer
// SystemConfig). En operación normal, el valor vigente viene del panel de
// Admin -> Configuración (ver routes/config.js y utils/configCache.js).
const DEFAULT_ESTRATO_LIMITS = {
    1: 19706,
    2: 35696,
    3: 50623,
    4: 65550,
    5: 80477,
    6: 95404
};

// Campos que, si cambian en una edición, ameritan volver a calcular el
// estrato/condicionalidad de una inscripción ya existente. Se usa en
// routes/inscriptos.js (PUT) para no reclasificar inscripciones viejas con
// reglas nuevas al editar campos que no tienen nada que ver con esto.
const INGRESOS_RELEVANT_FIELDS = [
    'totalIntegrantesHogar',
    'ingresosAclarar',
    'pension',
    'planEquidad',
    'tarjetaUruguaySocial',
    'zonaTolerancia'
];

// Método para calcular límite de ingresos según tamaño del hogar
inscriptoSchema.methods.getIncomeLimit = function(estratoLimits) {
    return limiteDeIngresos(this.totalIntegrantesHogar, estratoLimits || DEFAULT_ESTRATO_LIMITS);
};

// Método para calcular y actualizar estrato socioeconómico y condicionalidad.
// Las reglas están en utils/estrato.js: la inscripción es condicional si los
// ingresos líquidos del hogar EXCEDEN el límite de estrato bajo para su
// cantidad de integrantes, o si está en zona de tolerancia. Estos tres campos
// los calcula siempre el servidor: lo que mande el formulario se descarta (ver
// normalizarCamposDelFormulario en routes/inscriptos.js).
// `estratoLimits` es opcional: si no se pasa, se usan los valores default
// (equivalentes a los que estaban hardcodeados antes del panel de Admin).
inscriptoSchema.methods.calculateEstratoYCondicionalidad = function(estratoLimits) {
    const resultado = calcularEstratoYCondicionalidad(this, estratoLimits || DEFAULT_ESTRATO_LIMITS);

    this.estratoSocioeconomico = resultado.estratoSocioeconomico;
    this.razonesCondicional = resultado.razonesCondicional;
    this.estadoCondicional = resultado.estadoCondicional;

    return resultado;
};

const InscriptoModel = mongoose.model('Inscripto', inscriptoSchema);
InscriptoModel.INGRESOS_RELEVANT_FIELDS = INGRESOS_RELEVANT_FIELDS;
InscriptoModel.DEFAULT_ESTRATO_LIMITS = DEFAULT_ESTRATO_LIMITS;
// Se expone el schema para que utils/inscriptoYearModel.js pueda compilar
// un modelo equivalente apuntando a la colección de un año específico
// (inscriptos_2026, inscriptos_2027, ...) sin duplicar la definición.
InscriptoModel.schema = inscriptoSchema;

module.exports = InscriptoModel;