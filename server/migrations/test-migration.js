const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const Inscripto = require('../models/Inscripto');
require('dotenv').config();

// MySQL connection configuration
const mysqlConfig = {
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'u718463927_inscri2026',
    port: process.env.MYSQL_PORT || 3306
};

async function testMigration() {
    let mongoConnection, mysqlConnection;
    
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Conectado a MongoDB');
        
        // Connect to MySQL
        mysqlConnection = await mysql.createConnection(mysqlConfig);
        console.log('✅ Conectado a MySQL');
        
        // Test data creation
        console.log('\n📝 Creando datos de prueba...');
        
        const testInscripto = new Inscripto({
            nombre1: 'Test',
            nombre2: 'Usuario',
            apellido1: 'Prueba',
            apellido2: 'Migración',
            fechaNacimiento: '2019-01-01',
            sexo: 'M',
            ci: '12345678',
            domicilio: 'Calle Test 123',
            barrio: 'Centro',
            telFijo: '22222222',
            cel1: '099123456',
            inscriptor: 'Padre Test',
            parentesco: 'Padre',
            escuelaAnioActual: 'SI',
            escuelaAnioActualExtendido: 'SI',
            escuelaUltimo: 'Inicial',
            ultimoCentro: 'Escuela Test',
            escuelaP: 'Publica',
            necesidadesEducativas: 'NO',
            caif: false,
            clubNinos: true,
            clubNinosInicio: '2020',
            clubNinosFin: '2024',
            monoparental: 'NO',
            madre: true,
            padre: true,
            cantHermanos: '1',
            cantHermanas: '0',
            cantOtrosAdultos: '0',
            cantOtrosMenores: '0',
            discapacidad: '',
            cantMenores: '1',
            totalIntegrantesHogar: '4',
            ingresos: 'menos de 20.500',
            ingresosAclarar: '15000',
            planEquidad: false,
            tarjetaUruguaySocial: false,
            asignacionFamiliar: false,
            trabajo: 'fijoMayor8',
            vivienda: 'viviendaSolo',
            vehiculo: 'no',
            nivelEducativoMadre: 'secundariaCompleta',
            nivelEducativoPadre: 'secundariaCompleta',
            razonElegirInstitucion: ['extensionHoraria', 'cercania'],
            ultimoAnioCentroEstudios: 'muyBien',
            trabajoFuturo: 'Doctor',
            trabajoFuturoTipo: 'profesional',
            cantidadHermanosInscriben: '0',
            hermano1Nombre: 'Hermano Test',
            hermano1Nivel: '1',
            hermano1Cedula: '87654321',
            funcionario: 'Admin Test',
            observaciones: 'Datos de prueba para migración',
            estado: 'finalizado',
            numeroInscripcion: 999999,
            createdBy: new mongoose.Types.ObjectId()
        });
        
        await testInscripto.save();
        console.log('✅ Datos de prueba creados en MongoDB');
        
        // Test field mapping
        console.log('\n🔄 Probando mapeo de campos...');
        
        const fieldMapping = {
            'fechaInscripcion': 'hora',
            'numeroInscripcion': 'numero',
            'nombre1': 'nombre1',
            'nombre2': 'nombre2',
            'apellido1': 'apellido1',
            'apellido2': 'apellido2',
            'fechaNacimiento': 'fechaNacimiento',
            'sexo': 'sexo',
            'ci': 'cedula',
            'domicilio': 'domicilio',
            'barrio': 'barrio',
            'telFijo': 'telefono',
            'cel1': 'celularReferencia',
            'inscriptor': 'nombreCompletoInscriptor',
            'parentesco': 'parentesco',
            'escuelaAnioActual': 'escuelaAnioActual',
            'escuelaAnioActualExtendido': 'escuelaAnioActualExtendido',
            'escuelaUltimo': 'escuelaUltimo',
            'ultimoCentro': 'ultimoCentro',
            'escuelaP': 'tipoEscuela',
            'necesidadesEducativas': 'necesidadesEducativas',
            'caif': 'Caif',
            'clubNinos': 'ClubNinios',
            'clubNinosInicio': 'clubNinosInicio',
            'clubNinosFin': 'clubNinosFin',
            'monoparental': 'IntHogarMonoparental',
            'madre': 'IntHogarMadre',
            'padre': 'IntHogarPadre',
            'cantHermanos': 'Hermanos',
            'cantHermanas': 'Hermanas',
            'cantOtrosAdultos': 'OtrosAdultos',
            'cantOtrosMenores': 'otrosMenores',
            'discapacidad': 'discapacidad',
            'cantMenores': 'menores',
            'totalIntegrantesHogar': 'totalIntegrantesHogar',
            'ingresos': 'ingresos',
            'ingresosAclarar': 'ingresosAclarar',
            'planEquidad': 'recibeEquidadAsignacion',
            'tarjetaUruguaySocial': 'recibeTarjetaMides',
            'asignacionFamiliar': 'recibeContribuciones',
            'trabajo': 'tipoTrabajo',
            'vivienda': 'viviendaSituacion',
            'vehiculo': 'vehiculoSituacion',
            'nivelEducativoMadre': 'madreMaxNivel',
            'nivelEducativoPadre': 'padreMaxNivel',
            'ultimoAnioCentroEstudios': 'AlumnoSeSintioEscuela',
            'trabajoFuturo': 'CuandoSeaGrande',
            'trabajoFuturoTipo': 'CuandoSeaGrandeAclarar',
            'cantidadHermanosInscriben': 'cantidadHermanosPreinscriben',
            'hermano1Nombre': 'NombreH1',
            'hermano1Cedula': 'CedulaH1',
            'hermano1Nivel': 'nivelH1',
            'funcionario': 'docente',
            'observaciones': 'observacionesDocente'
        };
        
        // Test mapping
        const mysqlData = {};
        for (const [mongoField, mysqlField] of Object.entries(fieldMapping)) {
            let value = testInscripto[mongoField];
            
            // Handle boolean conversion
            if (typeof value === 'boolean') {
                value = value ? 'SI' : 'NO';
            }
            
            // Handle array conversion
            if (Array.isArray(value)) {
                value = value.join(', ');
            }
            
            mysqlData[mysqlField] = value;
        }
        
        // Set required defaults
        mysqlData.hora = testInscripto.fechaInscripcion || new Date();
        mysqlData.numero = testInscripto.numeroInscripcion || 0;
        mysqlData.nivel = '1';
        mysqlData.inscriptoComo = 'aSorteo';
        mysqlData.autorizadoPor = '';
        mysqlData.telefono = mysqlData.telefono || '';
        mysqlData.celularReferencia = mysqlData.celularReferencia || '';
        mysqlData.celularEstudiante = '';
        mysqlData.celularOtro = '';
        mysqlData.nombreCompletoInscriptor = mysqlData.nombreCompletoInscriptor || '';
        mysqlData.parentesco = mysqlData.parentesco || '';
        mysqlData.escuelaAnioActual = mysqlData.escuelaAnioActual || '';
        mysqlData.escuelaAnioActualExtendido = mysqlData.escuelaAnioActualExtendido || '';
        mysqlData.escuelaUltimo = mysqlData.escuelaUltimo || '';
        mysqlData.ultimoCentro = mysqlData.ultimoCentro || '';
        mysqlData.tipoEscuela = mysqlData.tipoEscuela || '';
        mysqlData.Repitio = '';
        mysqlData.VecesRepitio1 = 0;
        mysqlData.VecesRepitio2 = 0;
        mysqlData.VecesRepitio3 = 0;
        mysqlData.VecesRepitio4 = 0;
        mysqlData.necesidadesEducativas = mysqlData.necesidadesEducativas || 'NO';
        mysqlData.necesidadesEducativasAclarar = '';
        mysqlData.Caif = mysqlData.Caif || 'NO';
        mysqlData.ClubNinios = mysqlData.ClubNinios || 'NO';
        mysqlData.ClubDeportivo = 'NO';
        mysqlData.centroEducativoRecreativo = 'NO';
        mysqlData.caifFin = 0;
        mysqlData.caifInicio = 0;
        mysqlData.clubNinosFin = parseInt(mysqlData.clubNinosFin) || 0;
        mysqlData.clubNinosInicio = parseInt(mysqlData.clubNinosInicio) || 0;
        mysqlData.clubDeportivoFin = 0;
        mysqlData.clubDeportivoInicio = 0;
        mysqlData.centroEducativoRecreativoInicio = 0;
        mysqlData.centroEducativoRecreativoFin = 0;
        mysqlData.IntHogarMonoparental = mysqlData.IntHogarMonoparental || 'NO';
        mysqlData.IntHogarMadre = mysqlData.IntHogarMadre || 'NO';
        mysqlData.IntHogarPadre = mysqlData.IntHogarPadre || 'NO';
        mysqlData.IntHogarMadrastra = 'NO';
        mysqlData.IntHogarPadrastro = 'NO';
        mysqlData.IntHogarAbuelo = 0;
        mysqlData.IntHogarAbuela = 0;
        mysqlData.Hermanas = parseInt(mysqlData.Hermanas) || 0;
        mysqlData.Hermanos = parseInt(mysqlData.Hermanos) || 0;
        mysqlData.OtrosAdultos = parseInt(mysqlData.OtrosAdultos) || 0;
        mysqlData.OtrosAdultosAclarar = '';
        mysqlData.discapacidad = mysqlData.discapacidad || '';
        mysqlData.menores = mysqlData.menores || '';
        mysqlData.totalIntegrantesHogar = mysqlData.totalIntegrantesHogar || '';
        mysqlData.ingresos = mysqlData.ingresos || '';
        mysqlData.ingresosAclarar = parseInt(mysqlData.ingresosAclarar) || 0;
        mysqlData.ingresosAltos = '';
        mysqlData.recibeEquidadAsignacion = mysqlData.recibeEquidadAsignacion || 'NO';
        mysqlData.lineaPobreza = '';
        mysqlData.recibeTarjetaMides = mysqlData.recibeTarjetaMides || 'NO';
        mysqlData.recibeContribuciones = mysqlData.recibeContribuciones || '';
        mysqlData.tipoTrabajo = mysqlData.tipoTrabajo || '';
        mysqlData.viviendaSituacion = mysqlData.viviendaSituacion || '';
        mysqlData.viviendaOtro = '';
        mysqlData.vehiculoSituacion = mysqlData.vehiculoSituacion || '';
        mysqlData.vehiculoOtro = '';
        mysqlData.marcaAuto = '';
        mysqlData.marcaAutoOtroAclarar = '';
        mysqlData.modeloAuto = '';
        mysqlData.anioAuto = 0;
        mysqlData.madreMaxNivel = mysqlData.madreMaxNivel || '';
        mysqlData.padreMaxNivel = mysqlData.padreMaxNivel || '';
        mysqlData.otroMaxNivel = '';
        mysqlData.estudiosOtroQuien = '';
        mysqlData.estudiosParienteOtro = '';
        mysqlData.PreinscriptorPropuesta = 'NO';
        mysqlData.PreinscriptorHorario = 'NO';
        mysqlData.PreinscriptorCercania = 'NO';
        mysqlData.PreinscriptorSeguridad = 'NO';
        mysqlData.PreinscriptorOtraRazon = '';
        mysqlData.AlumnoSeSintioEscuela = mysqlData.AlumnoSeSintioEscuela || '';
        mysqlData.CuandoSeaGrande = mysqlData.CuandoSeaGrande || '';
        mysqlData.CuandoSeaGrandeAclarar = mysqlData.CuandoSeaGrandeAclarar || '';
        mysqlData.AlumnoPropuesta = 'NO';
        mysqlData.AlumnoAmigos = 'NO';
        mysqlData.AlumnoSeguridad = 'NO';
        mysqlData.AlumnoOtraRazon = '';
        mysqlData.cantidadHermanosPreinscriben = parseInt(mysqlData.cantidadHermanosPreinscriben) || 0;
        mysqlData.NombreH1 = mysqlData.NombreH1 || '';
        mysqlData.CedulaH1 = mysqlData.CedulaH1 || '';
        mysqlData.nivelH1 = mysqlData.nivelH1 || '';
        mysqlData.NombreH2 = '';
        mysqlData.CedulaH2 = '';
        mysqlData.nivelH2 = '';
        mysqlData.NombreH3 = '';
        mysqlData.CedulaH3 = '';
        mysqlData.nivelH3 = '';
        mysqlData.NombreH4 = '';
        mysqlData.CedulaH4 = '';
        mysqlData.nivelH4 = '';
        mysqlData.NombreH5 = '';
        mysqlData.CedulaH5 = '';
        mysqlData.nivelH5 = '';
        mysqlData.NombreH6 = '';
        mysqlData.CedulaH6 = '';
        mysqlData.nivelH6 = '';
        mysqlData.NombreH7 = '';
        mysqlData.CedulaH7 = '';
        mysqlData.nivelH7 = '';
        mysqlData.NombreH8 = '';
        mysqlData.CedulaH8 = '';
        mysqlData.nivelH8 = '';
        mysqlData.docente = mysqlData.docente || '';
        mysqlData.observacionesDocente = mysqlData.observacionesDocente || '';
        mysqlData.observacionesMias = '';
        mysqlData.texto = '';
        mysqlData.hermanoEnCentro = '';
        mysqlData.hermanoEnCentroAclararNombre = '';
        mysqlData.hermanoEnCentroAclararApellido = '';
        mysqlData.hermanoEnCentroAclararNivel = '';
        mysqlData.hermanoEnCentroAclararGrupo = '';
        mysqlData.hermanoEnSecundaria = '';
        mysqlData.hermanoEnSecundariaAclararNombre = '';
        mysqlData.hermanoEnSecundariaAclararApellido = '';
        mysqlData.hermanoEnSecundariaAclararNivel = '';
        mysqlData.hermanoEnSecundariaAclararCedula = '';
        mysqlData.fueraDeZona = null;
        mysqlData.estratoAlto = 0;
        mysqlData.otrosMenores = parseInt(mysqlData.otrosMenores) || 0;
        mysqlData.otrosMenoresAclarar = null;
        
        console.log('✅ Mapeo de campos completado');
        
        // Test MySQL insertion
        console.log('\n💾 Probando inserción en MySQL...');
        
        const columns = Object.keys(mysqlData).join(', ');
        const values = Object.values(mysqlData);
        const placeholders = values.map(() => '?').join(', ');
        
        const query = `INSERT INTO inscriptosc (${columns}) VALUES (${placeholders})`;
        await mysqlConnection.execute(query, values);
        
        console.log('✅ Inserción en MySQL exitosa');
        
        // Verify insertion
        const [rows] = await mysqlConnection.execute('SELECT * FROM inscriptosc WHERE numero = ?', [testInscripto.numeroInscripcion]);
        console.log('✅ Verificación de inserción exitosa');
        console.log(`📊 Registro insertado: ${rows[0].nombre1} ${rows[0].apellido1}`);
        
        // Cleanup test data
        console.log('\n🧹 Limpiando datos de prueba...');
        await Inscripto.deleteOne({ numeroInscripcion: testInscripto.numeroInscripcion });
        await mysqlConnection.execute('DELETE FROM inscriptosc WHERE numero = ?', [testInscripto.numeroInscripcion]);
        console.log('✅ Datos de prueba eliminados');
        
        console.log('\n🎉 ¡Prueba de migración exitosa!');
        
    } catch (error) {
        console.error('❌ Error en prueba de migración:', error);
        throw error;
    } finally {
        if (mysqlConnection) {
            await mysqlConnection.end();
        }
        if (mongoose.connection.readyState === 1) {
            await mongoose.disconnect();
        }
    }
}

// Run test if called directly
if (require.main === module) {
    testMigration()
        .then(() => {
            console.log('\n✅ Prueba completada exitosamente');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n❌ Prueba falló:', error);
            process.exit(1);
        });
}

module.exports = { testMigration };

