const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const Inscripto = require('../models/Inscripto');

// MySQL connection configuration
const mysqlConfig = {
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'u718463927_inscri2026',
    port: process.env.MYSQL_PORT || 3306
};

// Field mapping from MongoDB to MySQL
const fieldMapping = {
    // Basic info
    'fechaInscripcion': 'hora',
    'numeroInscripcion': 'numero',
    'nivel': 'nivel', // This needs to be set based on some logic
    'inscriptoComo': 'inscriptoComo', // This needs to be set based on some logic
    
    // Personal data
    'nombre1': 'nombre1',
    'nombre2': 'nombre2',
    'apellido1': 'apellido1',
    'apellido2': 'apellido2',
    'fechaNacimiento': 'fechaNacimiento',
    'sexo': 'sexo',
    'ci': 'cedula',
    
    // Address and contact
    'domicilio': 'domicilio',
    'barrio': 'barrio',
    'barrioAclarar': 'barrioOtro',
    'telFijo': 'telefono',
    'cel1': 'celularReferencia',
    'cel2': 'celularEstudiante',
    'cel3': 'celularOtro',
    'inscriptor': 'nombreCompletoInscriptor',
    'parentesco': 'parentesco',
    
    // Educational trajectory
    'escuelaAnioActual': 'escuelaAnioActual',
    'escuelaAnioActualExtendido': 'escuelaAnioActualExtendido',
    'escuelaUltimo': 'escuelaUltimo',
    'ultimoCentro': 'ultimoCentro',
    'escuelaP': 'tipoEscuela',
    'necesidadesEducativas': 'necesidadesEducativas',
    'necesidadesEducativasAclarar': 'necesidadesEducativasAclarar',
    
    // Other centers
    'caif': 'Caif',
    'caifInicio': 'caifInicio',
    'caifFin': 'caifFin',
    'clubNinos': 'ClubNinios',
    'clubNinosInicio': 'clubNinosInicio',
    'clubNinosFin': 'clubNinosFin',
    'clubDeportivo': 'ClubDeportivo',
    'clubDeportivoInicio': 'clubDeportivoInicio',
    'clubDeportivoFin': 'clubDeportivoFin',
    'centroEducativoRecreativo': 'centroEducativoRecreativo',
    'centroEducativoRecreativoInicio': 'centroEducativoRecreativoInicio',
    'centroEducativoRecreativoFin': 'centroEducativoRecreativoFin',
    
    // Family composition
    'monoparental': 'IntHogarMonoparental',
    'madre': 'IntHogarMadre',
    'padre': 'IntHogarPadre',
    'madrastra': 'IntHogarMadrastra',
    'padrastro': 'IntHogarPadrastro',
    'abueloM': 'IntHogarAbuelo',
    'abuelaM': 'IntHogarAbuela',
    'cantHermanas': 'Hermanas',
    'cantHermanos': 'Hermanos',
    'cantOtrosAdultos': 'OtrosAdultos',
    'otrosAdultosAclarar': 'OtrosAdultosAclarar',
    'cantOtrosMenores': 'otrosMenores',
    'otrosMenoresAclarar': 'otrosMenoresAclarar',
    'discapacidad': 'discapacidad',
    'cantMenores': 'menores',
    'totalIntegrantesHogar': 'totalIntegrantesHogar',
    
    // Income and benefits
    'ingresos': 'ingresos',
    'ingresosAclarar': 'ingresosAclarar',
    'planEquidad': 'recibeEquidadAsignacion',
    'tarjetaUruguaySocial': 'recibeTarjetaMides',
    'asignacionFamiliar': 'recibeContribuciones',
    
    // Work, housing and assets
    'trabajo': 'tipoTrabajo',
    'vivienda': 'viviendaSituacion',
    'viviendaAclarar': 'viviendaOtro',
    'vehiculo': 'vehiculoSituacion',
    'vehiculoTipo': 'vehiculoOtro',
    'vehiculoMarca': 'marcaAuto',
    'vehiculoModelo': 'modeloAuto',
    'vehiculoAnio': 'anioAuto',
    
    // Educational level
    'nivelEducativoMadre': 'madreMaxNivel',
    'nivelEducativoPadre': 'padreMaxNivel',
    'otroResponsableNivel': 'otroMaxNivel',
    'otroResponsable': 'estudiosOtroQuien',
    'otroResponsableAclarar': 'estudiosParienteOtro',
    
    // Motivations and expectations
    'razonElegirInstitucion': 'PreinscriptorPropuesta', // Array to string conversion needed
    'extensionHoraria': 'PreinscriptorHorario',
    'cercania': 'PreinscriptorCercania',
    'seguridad': 'PreinscriptorSeguridad',
    'razonElegirInstitucionOtra': 'PreinscriptorOtraRazon',
    'ultimoAnioCentroEstudios': 'AlumnoSeSintioEscuela',
    'trabajoFuturo': 'CuandoSeaGrande',
    'trabajoFuturoTipo': 'CuandoSeaGrandeAclarar',
    'trabajoFuturoTipo': 'AlumnoPropuesta', // Array to string conversion needed
    'trabajoFuturoTipo': 'AlumnoAmigos',
    'trabajoFuturoTipo': 'AlumnoSeguridad',
    'trabajoFuturoTipo': 'AlumnoOtraRazon',
    
    // Siblings
    'cantidadHermanosInscriben': 'cantidadHermanosPreinscriben',
    'hermano1Nombre': 'NombreH1',
    'hermano1Cedula': 'CedulaH1',
    'hermano1Nivel': 'nivelH1',
    'hermano2Nombre': 'NombreH2',
    'hermano2Cedula': 'CedulaH2',
    'hermano2Nivel': 'nivelH2',
    'hermano3Nombre': 'NombreH3',
    'hermano3Cedula': 'CedulaH3',
    'hermano3Nivel': 'nivelH3',
    
    // Siblings in Centro
    'hermanoCentroPrimaria': 'hermanoEnCentro',
    'hermanoCentroPrimariaNombre': 'hermanoEnCentroAclararNombre',
    'hermanoCentroPrimariaApellido': 'hermanoEnCentroAclararApellido',
    'hermanoCentroPrimariaNivel': 'hermanoEnCentroAclararNivel',
    'hermanoCentroPrimariaGrupo': 'hermanoEnCentroAclararGrupo',
    
    // Observations
    'funcionario': 'docente',
    'observaciones': 'observacionesDocente',
    'observaciones': 'observacionesMias',
    'observaciones': 'texto',
    
    // Additional fields
    'fueraDeZonaAutorizado': 'fueraDeZona',
    'estratoSocioeconomico': 'estratoAlto'
};

// Helper function to convert boolean to string
function boolToString(value) {
    if (value === true) return 'SI';
    if (value === false) return 'NO';
    return value;
}

// Helper function to convert array to string
function arrayToString(value) {
    if (Array.isArray(value)) {
        return value.join(', ');
    }
    return value;
}

// Helper function to convert string to number
function stringToNumber(value) {
    if (typeof value === 'string') {
        const num = parseInt(value);
        return isNaN(num) ? 0 : num;
    }
    return value || 0;
}

// Helper function to determine nivel based on fechaNacimiento
function determineNivel(fechaNacimiento) {
    if (!fechaNacimiento) return '1';
    
    const birthDate = new Date(fechaNacimiento);
    const currentDate = new Date();
    const age = currentDate.getFullYear() - birthDate.getFullYear();
    
    if (age >= 4 && age <= 5) return '1'; // Inicial
    if (age >= 6 && age <= 11) return '2'; // Primaria
    return '1'; // Default to inicial
}

// Helper function to determine inscriptoComo based on estado
function determineInscriptoComo(estado, fueraDeZonaAutorizado) {
    if (estado === 'finalizado' && fueraDeZonaAutorizado) {
        return 'fuera de sorteo';
    }
    return 'aSorteo';
}

// Main migration function
async function migrateToMySQL() {
    let connection;
    
    try {
        // Connect to MySQL
        connection = await mysql.createConnection(mysqlConfig);
        console.log('Connected to MySQL database');
        
        // Get all inscriptos from MongoDB
        const inscriptos = await Inscripto.find({}).lean();
        console.log(`Found ${inscriptos.length} inscriptos to migrate`);
        
        let successCount = 0;
        let errorCount = 0;
        
        for (const inscripto of inscriptos) {
            try {
                // Map MongoDB document to MySQL structure
                const mysqlData = {};
                
                // Map basic fields
                mysqlData.hora = inscripto.fechaInscripcion || new Date();
                mysqlData.numero = inscripto.numeroInscripcion || 0;
                mysqlData.nivel = determineNivel(inscripto.fechaNacimiento);
                mysqlData.inscriptoComo = determineInscriptoComo(inscripto.estado, inscripto.fueraDeZonaAutorizado);
                
                // Map all other fields
                for (const [mongoField, mysqlField] of Object.entries(fieldMapping)) {
                    if (mongoField === 'fechaInscripcion' || mongoField === 'numeroInscripcion' || 
                        mongoField === 'nivel' || mongoField === 'inscriptoComo') {
                        continue; // Already handled above
                    }
                    
                    let value = inscripto[mongoField];
                    
                    // Handle special conversions
                    if (typeof value === 'boolean') {
                        value = boolToString(value);
                    } else if (Array.isArray(value)) {
                        value = arrayToString(value);
                    } else if (typeof value === 'string' && value.trim() === '') {
                        value = null;
                    }
                    
                    mysqlData[mysqlField] = value;
                }
                
                // Derive motivations from razonElegirInstitucion array (override any previous mapping)
                const motivos = Array.isArray(inscripto.razonElegirInstitucion) ? inscripto.razonElegirInstitucion : [];
                mysqlData.PreinscriptorPropuesta = motivos.includes('propuestaEducativa') ? 'SI' : 'NO';
                mysqlData.PreinscriptorHorario = motivos.includes('extensionHoraria') ? 'SI' : 'NO';
                mysqlData.PreinscriptorCercania = motivos.includes('cercania') ? 'SI' : 'NO';
                mysqlData.PreinscriptorSeguridad = motivos.includes('seguridad') ? 'SI' : 'NO';
                mysqlData.PreinscriptorOtraRazon = inscripto.razonElegirInstitucionOtra || mysqlData.PreinscriptorOtraRazon || '';

                // Derive hermanos preinscriben to NombreH1/CedulaH1/nivelH1 from hermanosInscriben array
                let hermanosArr = Array.isArray(inscripto.hermanosInscriben) ? inscripto.hermanosInscriben : [];
                // Fallback: si no hay array pero hay campos individuales, construimos un array con el primero
                if ((!hermanosArr || hermanosArr.length === 0) && (inscripto.hermano1Nombre || inscripto.hermano1Cedula || inscripto.hermano1Nivel)) {
                    hermanosArr = [{ nombre: inscripto.hermano1Nombre || '', ci: inscripto.hermano1Cedula || '', nivel: inscripto.hermano1Nivel || '' }];
                }

                // Definir cantidad desde array o desde el campo numérico
                let cantidadH = 0;
                if (Array.isArray(hermanosArr)) cantidadH = hermanosArr.length;
                if (!cantidadH && inscripto.cantidadHermanosInscriben !== undefined && inscripto.cantidadHermanosInscriben !== null && inscripto.cantidadHermanosInscriben !== '') {
                    const parsed = parseInt(inscripto.cantidadHermanosInscriben);
                    cantidadH = isNaN(parsed) ? 0 : parsed;
                }
                mysqlData.cantidadHermanosPreinscriben = cantidadH;

                if (Array.isArray(hermanosArr) && hermanosArr.length > 0) {
                    const h1 = hermanosArr[0] || {};
                    // Solo mapear H1 como nos pediste
                    mysqlData.NombreH1 = (mysqlData.NombreH1 && mysqlData.NombreH1.trim()) ? mysqlData.NombreH1 : (h1.nombre || '');
                    mysqlData.CedulaH1 = (mysqlData.CedulaH1 && mysqlData.CedulaH1.trim()) ? mysqlData.CedulaH1 : (h1.ci || '');
                    mysqlData.nivelH1 = (mysqlData.nivelH1 && mysqlData.nivelH1.trim()) ? mysqlData.nivelH1 : (h1.nivel || '');
                }

                // Set default values for required fields that might be missing
                mysqlData.autorizadoPor = mysqlData.autorizadoPor || '';
                mysqlData.telefono = mysqlData.telefono || '';
                mysqlData.celularReferencia = mysqlData.celularReferencia || '';
                mysqlData.celularEstudiante = mysqlData.celularEstudiante || '';
                mysqlData.celularOtro = mysqlData.celularOtro || '';
                mysqlData.nombreCompletoInscriptor = mysqlData.nombreCompletoInscriptor || '';
                mysqlData.parentesco = mysqlData.parentesco || '';
                mysqlData.escuelaAnioActual = mysqlData.escuelaAnioActual || '';
                mysqlData.escuelaAnioActualExtendido = mysqlData.escuelaAnioActualExtendido || '';
                mysqlData.escuelaUltimo = mysqlData.escuelaUltimo || '';
                mysqlData.ultimoCentro = mysqlData.ultimoCentro || '';
                mysqlData.tipoEscuela = mysqlData.tipoEscuela || '';
                mysqlData.Repitio = mysqlData.Repitio || '';
                mysqlData.VecesRepitio1 = stringToNumber(mysqlData.VecesRepitio1);
                mysqlData.VecesRepitio2 = stringToNumber(mysqlData.VecesRepitio2);
                mysqlData.VecesRepitio3 = stringToNumber(mysqlData.VecesRepitio3);
                mysqlData.VecesRepitio4 = stringToNumber(mysqlData.VecesRepitio4);
                mysqlData.necesidadesEducativas = mysqlData.necesidadesEducativas || 'NO';
                mysqlData.necesidadesEducativasAclarar = mysqlData.necesidadesEducativasAclarar || '';
                mysqlData.Caif = mysqlData.Caif || 'NO';
                mysqlData.ClubNinios = mysqlData.ClubNinios || 'NO';
                mysqlData.ClubDeportivo = mysqlData.ClubDeportivo || 'NO';
                mysqlData.centroEducativoRecreativo = mysqlData.centroEducativoRecreativo || 'NO';
                mysqlData.caifFin = stringToNumber(mysqlData.caifFin);
                mysqlData.caifInicio = stringToNumber(mysqlData.caifInicio);
                mysqlData.clubNinosFin = stringToNumber(mysqlData.clubNinosFin);
                mysqlData.clubNinosInicio = stringToNumber(mysqlData.clubNinosInicio);
                mysqlData.clubDeportivoFin = stringToNumber(mysqlData.clubDeportivoFin);
                mysqlData.clubDeportivoInicio = stringToNumber(mysqlData.clubDeportivoInicio);
                mysqlData.centroEducativoRecreativoInicio = stringToNumber(mysqlData.centroEducativoRecreativoInicio);
                mysqlData.centroEducativoRecreativoFin = stringToNumber(mysqlData.centroEducativoRecreativoFin);
                mysqlData.IntHogarMonoparental = mysqlData.IntHogarMonoparental || 'NO';
                mysqlData.IntHogarMadre = mysqlData.IntHogarMadre || 'NO';
                mysqlData.IntHogarPadre = mysqlData.IntHogarPadre || 'NO';
                mysqlData.IntHogarMadrastra = mysqlData.IntHogarMadrastra || 'NO';
                mysqlData.IntHogarPadrastro = mysqlData.IntHogarPadrastro || 'NO';
                mysqlData.IntHogarAbuelo = stringToNumber(mysqlData.IntHogarAbuelo);
                mysqlData.IntHogarAbuela = stringToNumber(mysqlData.IntHogarAbuela);
                mysqlData.Hermanas = stringToNumber(mysqlData.Hermanas);
                mysqlData.Hermanos = stringToNumber(mysqlData.Hermanos);
                mysqlData.OtrosAdultos = stringToNumber(mysqlData.OtrosAdultos);
                mysqlData.OtrosAdultosAclarar = mysqlData.OtrosAdultosAclarar || '';
                mysqlData.discapacidad = mysqlData.discapacidad || '';
                mysqlData.menores = mysqlData.menores || '';
                mysqlData.totalIntegrantesHogar = mysqlData.totalIntegrantesHogar || '';
                mysqlData.ingresos = mysqlData.ingresos || '';
                mysqlData.ingresosAclarar = stringToNumber(mysqlData.ingresosAclarar);
                mysqlData.ingresosAltos = mysqlData.ingresosAltos || '';
                mysqlData.recibeEquidadAsignacion = mysqlData.recibeEquidadAsignacion || 'NO';
                mysqlData.lineaPobreza = mysqlData.lineaPobreza || '';
                mysqlData.recibeTarjetaMides = mysqlData.recibeTarjetaMides || 'NO';
                mysqlData.recibeContribuciones = mysqlData.recibeContribuciones || '';
                mysqlData.tipoTrabajo = mysqlData.tipoTrabajo || '';
                mysqlData.viviendaSituacion = mysqlData.viviendaSituacion || '';
                mysqlData.viviendaOtro = mysqlData.viviendaOtro || '';
                mysqlData.vehiculoSituacion = mysqlData.vehiculoSituacion || '';
                mysqlData.vehiculoOtro = mysqlData.vehiculoOtro || '';
                mysqlData.marcaAuto = mysqlData.marcaAuto || '';
                mysqlData.marcaAutoOtroAclarar = mysqlData.marcaAutoOtroAclarar || '';
                mysqlData.modeloAuto = mysqlData.modeloAuto || '';
                mysqlData.anioAuto = stringToNumber(mysqlData.anioAuto);
                mysqlData.madreMaxNivel = mysqlData.madreMaxNivel || '';
                mysqlData.padreMaxNivel = mysqlData.padreMaxNivel || '';
                mysqlData.otroMaxNivel = mysqlData.otroMaxNivel || '';
                mysqlData.estudiosOtroQuien = mysqlData.estudiosOtroQuien || '';
                mysqlData.estudiosParienteOtro = mysqlData.estudiosParienteOtro || '';
                mysqlData.PreinscriptorPropuesta = mysqlData.PreinscriptorPropuesta || 'NO';
                mysqlData.PreinscriptorHorario = mysqlData.PreinscriptorHorario || 'NO';
                mysqlData.PreinscriptorCercania = mysqlData.PreinscriptorCercania || 'NO';
                mysqlData.PreinscriptorSeguridad = mysqlData.PreinscriptorSeguridad || 'NO';
                mysqlData.PreinscriptorOtraRazon = mysqlData.PreinscriptorOtraRazon || '';
                mysqlData.AlumnoSeSintioEscuela = mysqlData.AlumnoSeSintioEscuela || '';
                mysqlData.CuandoSeaGrande = mysqlData.CuandoSeaGrande || '';
                mysqlData.CuandoSeaGrandeAclarar = mysqlData.CuandoSeaGrandeAclarar || '';
                mysqlData.AlumnoPropuesta = mysqlData.AlumnoPropuesta || 'NO';
                mysqlData.AlumnoAmigos = mysqlData.AlumnoAmigos || 'NO';
                mysqlData.AlumnoSeguridad = mysqlData.AlumnoSeguridad || 'NO';
                mysqlData.AlumnoOtraRazon = mysqlData.AlumnoOtraRazon || '';
                mysqlData.cantidadHermanosPreinscriben = stringToNumber(mysqlData.cantidadHermanosPreinscriben);
                mysqlData.NombreH1 = mysqlData.NombreH1 || '';
                mysqlData.CedulaH1 = mysqlData.CedulaH1 || '';
                mysqlData.nivelH1 = mysqlData.nivelH1 || '';
                mysqlData.NombreH2 = mysqlData.NombreH2 || '';
                mysqlData.CedulaH2 = mysqlData.CedulaH2 || '';
                mysqlData.nivelH2 = mysqlData.nivelH2 || '';
                mysqlData.NombreH3 = mysqlData.NombreH3 || '';
                mysqlData.CedulaH3 = mysqlData.CedulaH3 || '';
                mysqlData.nivelH3 = mysqlData.nivelH3 || '';
                mysqlData.NombreH4 = mysqlData.NombreH4 || '';
                mysqlData.CedulaH4 = mysqlData.CedulaH4 || '';
                mysqlData.nivelH4 = mysqlData.nivelH4 || '';
                mysqlData.NombreH5 = mysqlData.NombreH5 || '';
                mysqlData.CedulaH5 = mysqlData.CedulaH5 || '';
                mysqlData.nivelH5 = mysqlData.nivelH5 || '';
                mysqlData.NombreH6 = mysqlData.NombreH6 || '';
                mysqlData.CedulaH6 = mysqlData.CedulaH6 || '';
                mysqlData.nivelH6 = mysqlData.nivelH6 || '';
                mysqlData.NombreH7 = mysqlData.NombreH7 || '';
                mysqlData.CedulaH7 = mysqlData.CedulaH7 || '';
                mysqlData.nivelH7 = mysqlData.nivelH7 || '';
                mysqlData.NombreH8 = mysqlData.NombreH8 || '';
                mysqlData.CedulaH8 = mysqlData.CedulaH8 || '';
                mysqlData.nivelH8 = mysqlData.nivelH8 || '';
                mysqlData.docente = mysqlData.docente || '';
                mysqlData.observacionesDocente = mysqlData.observacionesDocente || '';
                mysqlData.observacionesMias = mysqlData.observacionesMias || '';
                mysqlData.texto = mysqlData.texto || '';
                mysqlData.hermanoEnCentro = mysqlData.hermanoEnCentro || '';
                mysqlData.hermanoEnCentroAclararNombre = mysqlData.hermanoEnCentroAclararNombre || '';
                mysqlData.hermanoEnCentroAclararApellido = mysqlData.hermanoEnCentroAclararApellido || '';
                mysqlData.hermanoEnCentroAclararNivel = mysqlData.hermanoEnCentroAclararNivel || '';
                mysqlData.hermanoEnCentroAclararGrupo = mysqlData.hermanoEnCentroAclararGrupo || '';
                mysqlData.hermanoEnSecundaria = mysqlData.hermanoEnSecundaria || '';
                mysqlData.hermanoEnSecundariaAclararNombre = mysqlData.hermanoEnSecundariaAclararNombre || '';
                mysqlData.hermanoEnSecundariaAclararApellido = mysqlData.hermanoEnSecundariaAclararApellido || '';
                mysqlData.hermanoEnSecundariaAclararNivel = mysqlData.hermanoEnSecundariaAclararNivel || '';
                mysqlData.hermanoEnSecundariaAclararCedula = mysqlData.hermanoEnSecundariaAclararCedula || '';
                mysqlData.fueraDeZona = mysqlData.fueraDeZona || null;
                mysqlData.estratoAlto = mysqlData.estratoAlto ? 1 : 0;
                mysqlData.otrosMenores = stringToNumber(mysqlData.otrosMenores);
                mysqlData.otrosMenoresAclarar = mysqlData.otrosMenoresAclarar || null;
                
                // Debug logging for hermanos mapping
                try {
                    console.log('[MIGRATION DEBUG] Numero:', mysqlData.numero, 'HermanosArr:', Array.isArray(hermanosArr) ? hermanosArr.map(h => ({ nombre: h.nombre, ci: h.ci, nivel: h.nivel })) : hermanosArr);
                    console.log('[MIGRATION DEBUG] Numero:', mysqlData.numero, 'cantidadHermanosPreinscriben:', mysqlData.cantidadHermanosPreinscriben, 'NombreH1:', mysqlData.NombreH1, 'CedulaH1:', mysqlData.CedulaH1, 'nivelH1:', mysqlData.nivelH1);
                } catch (_) {}

                // Insert into MySQL
                const columns = Object.keys(mysqlData).join(', ');
                const values = Object.values(mysqlData);
                const placeholders = values.map(() => '?').join(', ');
                
                const query = `INSERT INTO inscriptosc (${columns}) VALUES (${placeholders})`;
                await connection.execute(query, values);
                
                successCount++;
                console.log(`Migrated inscripto ${inscripto.numeroInscripcion || inscripto._id} successfully`);
                
            } catch (error) {
                errorCount++;
                console.error(`Error migrating inscripto ${inscripto.numeroInscripcion || inscripto._id}:`, error.message);
            }
        }
        
        console.log(`Migration completed. Success: ${successCount}, Errors: ${errorCount}`);
        
    } catch (error) {
        console.error('Migration failed:', error);
        throw error;
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

module.exports = { migrateToMySQL, fieldMapping };

