-- Scripts ALTER TABLE para agregar campos faltantes en la tabla inscriptosc
-- Ejecutar estos scripts antes de la migración si es necesario

-- Campos que podrían faltar según la estructura de MongoDB
-- (Solo ejecutar si los campos no existen)

-- Campo para autorizado por (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS autorizadoPor varchar(100) NOT NULL DEFAULT '';

-- Campo para teléfono (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS telefono varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para celular de referencia (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS celularReferencia varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para celular del estudiante (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS celularEstudiante varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para otro celular (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS celularOtro varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para nombre completo del inscriptor (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS nombreCompletoInscriptor varchar(200) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para parentesco (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS parentesco varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para escuela año actual (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS escuelaAnioActual varchar(100) NOT NULL DEFAULT '';

-- Campo para escuela año actual extendido (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS escuelaAnioActualExtendido varchar(2) NOT NULL DEFAULT '';

-- Campo para escuela último (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS escuelaUltimo varchar(100) NOT NULL DEFAULT '';

-- Campo para último centro (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ultimoCentro varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para tipo de escuela (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS tipoEscuela varchar(20) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campo para repitió (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS Repitio varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos para veces que repitió (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS VecesRepitio1 int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS VecesRepitio2 int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS VecesRepitio3 int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS VecesRepitio4 int(2) NOT NULL DEFAULT 0;

-- Campo para necesidades educativas (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS necesidadesEducativas varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish2_ci NOT NULL DEFAULT 'NO';

-- Campo para aclarar necesidades educativas (si no existe)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS necesidadesEducativasAclarar varchar(100) NOT NULL DEFAULT '';

-- Campos para centros (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS Caif varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ClubNinios varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ClubDeportivo varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS centroEducativoRecreativo varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';

-- Campos para fechas de centros (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS caifFin int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS caifInicio int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS clubNinosFin int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS clubNinosInicio int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS clubDeportivoFin int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS clubDeportivoInicio int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS centroEducativoRecreativoInicio int(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS centroEducativoRecreativoFin int(4) NOT NULL DEFAULT 0;

-- Campos para composición del hogar (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarMonoparental varchar(2) NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarMadre varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarPadre varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarMadrastra varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarPadrastro varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarAbuelo int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS IntHogarAbuela int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS Hermanas int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS Hermanos int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS OtrosAdultos int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS OtrosAdultosAclarar varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos para ingresos y beneficios (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ingresos varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ingresosAclarar int(10) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS ingresosAltos varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS recibeEquidadAsignacion varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS lineaPobreza varchar(10) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS recibeTarjetaMides varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS recibeContribuciones varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos para trabajo, vivienda y vehículos (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS tipoTrabajo varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS viviendaSituacion varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS viviendaOtro varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS vehiculoSituacion varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS vehiculoOtro varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS marcaAuto varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS marcaAutoOtroAclarar varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS modeloAuto varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS anioAuto int(4) NOT NULL DEFAULT 0;

-- Campos para nivel educativo (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS madreMaxNivel varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS padreMaxNivel varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS otroMaxNivel varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS estudiosOtroQuien varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS estudiosParienteOtro varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos para motivaciones (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS PreinscriptorPropuesta varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS PreinscriptorHorario varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS PreinscriptorCercania varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS PreinscriptorSeguridad varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS PreinscriptorOtraRazon varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS AlumnoSeSintioEscuela varchar(30) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS CuandoSeaGrande varchar(20) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS CuandoSeaGrandeAclarar varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS AlumnoPropuesta varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS AlumnoAmigos varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS AlumnoSeguridad varchar(2) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT 'NO';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS AlumnoOtraRazon varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos para hermanos (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS cantidadHermanosPreinscriben int(1) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS NombreH1 varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS CedulaH1 varchar(11) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS nivelH1 varchar(2) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS NombreH2 varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS CedulaH2 varchar(11) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS nivelH2 varchar(2) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS NombreH3 varchar(100) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS CedulaH3 varchar(11) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS nivelH3 varchar(2) NOT NULL DEFAULT '';

-- Campos para hermanos en el centro (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnCentro varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnCentroAclararNombre varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnCentroAclararApellido varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnCentroAclararNivel varchar(1) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnCentroAclararGrupo varchar(1) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnSecundaria varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnSecundariaAclararNombre varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnSecundariaAclararApellido varchar(100) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnSecundariaAclararNivel varchar(1) NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS hermanoEnSecundariaAclararCedula varchar(11) NOT NULL DEFAULT '';

-- Campos para observaciones (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS docente varchar(50) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS observacionesDocente varchar(1000) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS observacionesMias varchar(1000) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS texto varchar(1000) CHARACTER SET utf8mb3 COLLATE utf8mb3_spanish_ci NOT NULL DEFAULT '';

-- Campos adicionales (si no existen)
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS fueraDeZona varchar(2) DEFAULT NULL;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS estratoAlto tinyint(4) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS otrosMenores int(2) NOT NULL DEFAULT 0;
-- ALTER TABLE inscriptosc ADD COLUMN IF NOT EXISTS otrosMenoresAclarar varchar(100) DEFAULT NULL;

