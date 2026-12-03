const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');

// Migration function that generates SQL file
async function migrateToMySQL() {
    try {
        console.log('Iniciando migración de MongoDB a MySQL...');
        
        // Get all inscriptos from MongoDB
        const inscriptos = await Inscripto.find({}).lean();
        console.log(`Encontrados ${inscriptos.length} inscriptos para migrar`);
        
        let successCount = 0;
        let errorCount = 0;
        let sqlStatements = [];
        
        // SQL header
        sqlStatements.push('-- Migración de MongoDB a MySQL');
        sqlStatements.push('-- Generado automáticamente');
        sqlStatements.push(`-- Fecha: ${new Date().toISOString()}`);
        sqlStatements.push('-- Total de registros: ' + inscriptos.length);
        sqlStatements.push('');
        sqlStatements.push('SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";');
        sqlStatements.push('START TRANSACTION;');
        sqlStatements.push('SET time_zone = "+00:00";');
        sqlStatements.push('');
        sqlStatements.push('/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;');
        sqlStatements.push('/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;');
        sqlStatements.push('/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;');
        sqlStatements.push('/*!40101 SET NAMES utf8mb4 */;');
        sqlStatements.push('');
        
        for (const inscripto of inscriptos) {
            try {
                // Field mapping without MySQL connection
                const mysqlData = {
                    hora: inscripto.fechaInscripcion || new Date(),
                    numero: inscripto.numeroInscripcion || 0,
                    nivel: '1',
                    inscriptoComo: 'aSorteo',
                    nombre1: inscripto.nombre1 || '',
                    nombre2: inscripto.nombre2 || '',
                    apellido1: inscripto.apellido1 || '',
                    apellido2: inscripto.apellido2 || '',
                    fechaNacimiento: inscripto.fechaNacimiento || '',
                    sexo: inscripto.sexo || '',
                    cedula: inscripto.ci || '',
                    domicilio: inscripto.domicilio || '',
                    barrio: inscripto.barrio || '',
                    barrioOtro: inscripto.barrioAclarar || '',
                    telefono: inscripto.telFijo || '',
                    celularReferencia: inscripto.cel1 || '',
                    celularEstudiante: inscripto.cel2 || '',
                    celularOtro: inscripto.cel3 || '',
                    nombreCompletoInscriptor: inscripto.inscriptor || '',
                    parentesco: inscripto.parentesco || '',
                    escuelaAnioActual: inscripto.escuelaAnioActual || '',
                    escuelaAnioActualExtendido: inscripto.escuelaAnioActualExtendido || '',
                    escuelaUltimo: inscripto.escuelaUltimo || '',
                    ultimoCentro: inscripto.ultimoCentro || '',
                    tipoEscuela: inscripto.escuelaP || '',
                    Repitio: '',
                    VecesRepitio1: 0,
                    VecesRepitio2: 0,
                    VecesRepitio3: 0,
                    VecesRepitio4: 0,
                    necesidadesEducativas: inscripto.necesidadesEducativas || 'NO',
                    necesidadesEducativasAclarar: inscripto.necesidadesEducativasAclarar || '',
                    Caif: inscripto.caif ? 'SI' : 'NO',
                    ClubNinios: inscripto.clubNinos ? 'SI' : 'NO',
                    ClubDeportivo: inscripto.clubDeportivo ? 'SI' : 'NO',
                    centroEducativoRecreativo: inscripto.centroEducativoRecreativo ? 'SI' : 'NO',
                    caifFin: parseInt(inscripto.caifFin) || 0,
                    caifInicio: parseInt(inscripto.caifInicio) || 0,
                    clubNinosFin: parseInt(inscripto.clubNinosFin) || 0,
                    clubNinosInicio: parseInt(inscripto.clubNinosInicio) || 0,
                    clubDeportivoFin: parseInt(inscripto.clubDeportivoFin) || 0,
                    clubDeportivoInicio: parseInt(inscripto.clubDeportivoInicio) || 0,
                    centroEducativoRecreativoInicio: parseInt(inscripto.centroEducativoRecreativoInicio) || 0,
                    centroEducativoRecreativoFin: parseInt(inscripto.centroEducativoRecreativoFin) || 0,
                    IntHogarMonoparental: inscripto.monoparental || 'NO',
                    IntHogarMadre: inscripto.madre ? 'SI' : 'NO',
                    IntHogarPadre: inscripto.padre ? 'SI' : 'NO',
                    IntHogarMadrastra: inscripto.madrastra ? 'SI' : 'NO',
                    IntHogarPadrastro: inscripto.padrastro ? 'SI' : 'NO',
                    IntHogarAbuelo: parseInt(inscripto.abueloM) || 0,
                    IntHogarAbuela: parseInt(inscripto.abuelaM) || 0,
                    Hermanas: parseInt(inscripto.cantHermanas) || 0,
                    Hermanos: parseInt(inscripto.cantHermanos) || 0,
                    OtrosAdultos: parseInt(inscripto.cantOtrosAdultos) || 0,
                    OtrosAdultosAclarar: inscripto.otrosAdultosAclarar || '',
                    discapacidad: inscripto.discapacidad || '',
                    menores: inscripto.cantMenores || '',
                    totalIntegrantesHogar: inscripto.totalIntegrantesHogar || '',
                    ingresos: inscripto.ingresos || '',
                    ingresosAclarar: parseInt(inscripto.ingresosAclarar) || 0,
                    ingresosAltos: '',
                    recibeEquidadAsignacion: inscripto.planEquidad ? 'SI' : 'NO',
                    lineaPobreza: '',
                    recibeTarjetaMides: inscripto.tarjetaUruguaySocial ? 'SI' : 'NO',
                    recibeContribuciones: inscripto.asignacionFamiliar ? 'SI' : 'NO',
                    tipoTrabajo: inscripto.trabajo || '',
                    viviendaSituacion: inscripto.vivienda || '',
                    viviendaOtro: inscripto.viviendaAclarar || '',
                    vehiculoSituacion: inscripto.vehiculo || '',
                    vehiculoOtro: inscripto.vehiculoTipo || '',
                    marcaAuto: inscripto.vehiculoMarca || '',
                    marcaAutoOtroAclarar: '',
                    modeloAuto: inscripto.vehiculoModelo || '',
                    anioAuto: parseInt(inscripto.vehiculoAnio) || 0,
                    madreMaxNivel: inscripto.nivelEducativoMadre || '',
                    padreMaxNivel: inscripto.nivelEducativoPadre || '',
                    otroMaxNivel: inscripto.otroResponsableNivel || '',
                    estudiosOtroQuien: inscripto.otroResponsable || '',
                    estudiosParienteOtro: inscripto.otroResponsableAclarar || '',
                    PreinscriptorPropuesta: 'NO',
                    PreinscriptorHorario: 'NO',
                    PreinscriptorCercania: 'NO',
                    PreinscriptorSeguridad: 'NO',
                    PreinscriptorOtraRazon: inscripto.razonElegirInstitucionOtra || '',
                    AlumnoSeSintioEscuela: inscripto.ultimoAnioCentroEstudios || '',
                    CuandoSeaGrande: inscripto.trabajoFuturo || '',
                    CuandoSeaGrandeAclarar: inscripto.trabajoFuturoTipo || '',
                    AlumnoPropuesta: 'NO',
                    AlumnoAmigos: 'NO',
                    AlumnoSeguridad: 'NO',
                    AlumnoOtraRazon: '',
                    cantidadHermanosPreinscriben: parseInt(inscripto.cantidadHermanosInscriben) || 0,
                    NombreH1: inscripto.hermano1Nombre || '',
                    CedulaH1: inscripto.hermano1Cedula || '',
                    nivelH1: inscripto.hermano1Nivel || '',
                    NombreH2: inscripto.hermano2Nombre || '',
                    CedulaH2: inscripto.hermano2Cedula || '',
                    nivelH2: inscripto.hermano2Nivel || '',
                    NombreH3: inscripto.hermano3Nombre || '',
                    CedulaH3: inscripto.hermano3Cedula || '',
                    nivelH3: inscripto.hermano3Nivel || '',
                    NombreH4: '',
                    CedulaH4: '',
                    nivelH4: '',
                    NombreH5: '',
                    CedulaH5: '',
                    nivelH5: '',
                    NombreH6: '',
                    CedulaH6: '',
                    nivelH6: '',
                    NombreH7: '',
                    CedulaH7: '',
                    nivelH7: '',
                    NombreH8: '',
                    CedulaH8: '',
                    nivelH8: '',
                    docente: inscripto.funcionario || '',
                    observacionesDocente: inscripto.observaciones || '',
                    observacionesMias: '',
                    texto: '',
                    hermanoEnCentro: inscripto.hermanoCentroPrimaria || '',
                    hermanoEnCentroAclararNombre: inscripto.hermanoCentroPrimariaNombre || '',
                    hermanoEnCentroAclararApellido: inscripto.hermanoCentroPrimariaApellido || '',
                    hermanoEnCentroAclararNivel: inscripto.hermanoCentroPrimariaNivel || '',
                    hermanoEnCentroAclararGrupo: inscripto.hermanoCentroPrimariaGrupo || '',
                    hermanoEnSecundaria: '',
                    hermanoEnSecundariaAclararNombre: '',
                    hermanoEnSecundariaAclararApellido: '',
                    hermanoEnSecundariaAclararNivel: '',
                    hermanoEnSecundariaAclararCedula: '',
                    fueraDeZona: inscripto.fueraDeZonaAutorizado ? 'SI' : 'NO',
                    estratoAlto: inscripto.estratoSocioeconomico === 'normal' ? 1 : 0,
                    otrosMenores: parseInt(inscripto.cantOtrosMenores) || 0,
                    otrosMenoresAclarar: inscripto.otrosMenoresAclarar || null
                };

                // Motivaciones desde array razonElegirInstitucion
                const motivos = Array.isArray(inscripto.razonElegirInstitucion) ? inscripto.razonElegirInstitucion : [];
                mysqlData.PreinscriptorPropuesta = motivos.includes('propuestaEducativa') ? 'SI' : 'NO';
                mysqlData.PreinscriptorHorario = motivos.includes('extensionHoraria') ? 'SI' : 'NO';
                mysqlData.PreinscriptorCercania = motivos.includes('cercania') ? 'SI' : 'NO';
                mysqlData.PreinscriptorSeguridad = motivos.includes('seguridad') ? 'SI' : 'NO';
                mysqlData.PreinscriptorOtraRazon = inscripto.razonElegirInstitucionOtra || mysqlData.PreinscriptorOtraRazon || '';

                // Hermanos preinscriben (array preferido, fallback a campos individuales)
                let hermanosArr = Array.isArray(inscripto.hermanosInscriben) ? inscripto.hermanosInscriben : [];
                if ((!hermanosArr || hermanosArr.length === 0) && (inscripto.hermano1Nombre || inscripto.hermano1Cedula || inscripto.hermano1Nivel)) {
                    hermanosArr = [{ nombre: inscripto.hermano1Nombre || '', ci: inscripto.hermano1Cedula || '', nivel: inscripto.hermano1Nivel || '' }];
                }
                let cantH = 0;
                if (Array.isArray(hermanosArr)) cantH = hermanosArr.length;
                if (!cantH && inscripto.cantidadHermanosInscriben !== undefined && inscripto.cantidadHermanosInscriben !== null && inscripto.cantidadHermanosInscriben !== '') {
                    const parsed = parseInt(inscripto.cantidadHermanosInscriben);
                    cantH = isNaN(parsed) ? 0 : parsed;
                }
                mysqlData.cantidadHermanosPreinscriben = cantH;
                if (Array.isArray(hermanosArr) && hermanosArr.length > 0) {
                    const h1 = hermanosArr[0] || {};
                    mysqlData.NombreH1 = (mysqlData.NombreH1 && mysqlData.NombreH1.trim()) ? mysqlData.NombreH1 : (h1.nombre || '');
                    mysqlData.CedulaH1 = (mysqlData.CedulaH1 && mysqlData.CedulaH1.trim()) ? mysqlData.CedulaH1 : (h1.ci || '');
                    mysqlData.nivelH1 = (mysqlData.nivelH1 && mysqlData.nivelH1.trim()) ? mysqlData.nivelH1 : (h1.nivel || '');
                }
                
                // Generate INSERT statement
                const columns = Object.keys(mysqlData).join(', ');
                const values = Object.values(mysqlData).map(value => {
                    if (value === null || value === undefined) {
                        return 'NULL';
                    }
                    if (typeof value === 'string') {
                        // Escape single quotes and wrap in quotes
                        return `'${value.replace(/'/g, "''")}'`;
                    }
                    if (typeof value === 'boolean') {
                        return value ? 1 : 0;
                    }
                    if (value instanceof Date) {
                        return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
                    }
                    return value;
                }).join(', ');
                
                const insertStatement = `INSERT INTO inscriptosc (${columns}) VALUES (${values});`;
                sqlStatements.push(insertStatement);
                
                console.log(`Migrando inscripto ${inscripto.numeroInscripcion || inscripto._id}...`);
                successCount++;
                
            } catch (error) {
                console.error(`Error migrando inscripto ${inscripto.numeroInscripcion || inscripto._id}:`, error.message);
                errorCount++;
            }
        }
        
        // SQL footer
        sqlStatements.push('');
        sqlStatements.push('COMMIT;');
        sqlStatements.push('');
        sqlStatements.push('/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;');
        sqlStatements.push('/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;');
        sqlStatements.push('/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;');
        
        // Generate SQL content
        const sqlContent = sqlStatements.join('\n');
        const fileName = `migracion_inscriptos_${new Date().toISOString().split('T')[0]}.sql`;
        
        console.log(`Migración completada. Exitosos: ${successCount}, Errores: ${errorCount}`);
        console.log(`Archivo SQL generado: ${fileName}`);
        
        return { 
            success: true, 
            message: `Migración completada. ${successCount} registros procesados exitosamente.`,
            fileName: fileName,
            sqlContent: sqlContent,
            successCount: successCount,
            errorCount: errorCount
        };
        
    } catch (error) {
        console.error('Error en migración:', error);
        throw error;
    }
}

module.exports = { migrateToMySQL };
