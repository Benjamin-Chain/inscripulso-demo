import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './FormStyles.css';
import { mockInscriptos } from '../data/mockData';
import { storageService, esErrorSinConexion } from '../services/storageService';
import { descargarRespaldoSeccionSinConexion, descargarRespaldoInscripcion } from '../utils/respaldoLocal';
import { isInscripcionCompleta, validateSection, validateFechaNacimiento } from '../utils/validationUtils';
import { useSystemConfig } from '../hooks/useSystemConfig';
import { useCamposSoloLectura } from '../hooks/useCamposSoloLectura';
import { useAuth } from '../contexts/AuthContext';
import { CAMPOS_UBICACION } from '../utils/googleMaps';
import BootstrapAlert from './common/BootstrapAlert';
import InscripcionFinalizadaModal from './common/InscripcionFinalizadaModal';

// Importar todos los componentes de formulario
import DatosPersonalesCard from './formulario/DatosPersonalesCard';
import DomicilioContactoCard from './formulario/DomicilioContactoCard';
import TrayectoriaEducativaCard from './formulario/TrayectoriaEducativaCard';
import ComposicionHogarCard from './formulario/ComposicionHogarCard';
import IngresosBeneficiosCard from './formulario/IngresosBeneficiosCard';
import ViviendaTrabajoCard from './formulario/ViviendaTrabajoCard';
import NivelEducativoCard from './formulario/NivelEducativoCard';
import MotivacionesExpectativasCard from './formulario/MotivacionesExpectativasCard';
import HermanosInscribenCard from './formulario/HermanosInscribenCard';
import HermanosCentroCard from './formulario/HermanosCentroCard';
import ObservacionesFuncionarioCard from './formulario/ObservacionesFuncionarioCard';

const initialState = {
  nombre1: '',
  nombre2: '',
  apellido1: '',
  apellido2: '',
  fechaNacimiento: '',
  condicionalEdadAutorizado: false,
  sexo: '',
  ci: '',
  domicilio: '',
  barrio: '',
  barrioOtro: '',
  zonaTolerancia: '',
  fueraDeZonaAutorizado: false,
  tel: '',
  cel1: '',
  cel2: '',
  cel3: '',
  inscriptor: '',
  parentesco: '',
  escuelaAnioActual: '',
  escuelaAnioActualExtendido: '',
  escuelaUltimo: '',
  ultimoCentro: '',
  escuelaP: '',
  necesidadesEducativas: '',
  necesidadesEducativasAclarar: '',
  caif: false,
  caifInicio: '',
  caifFin: '',
  clubNinos: false,
  clubNinosInicio: '',
  clubNinosFin: '',
  clubDeportivo: false,
  clubDeportivoInicio: '',
  clubDeportivoFin: '',
  centroEducativoRecreativo: false,
  centroEducativoRecreativoInicio: '',
  centroEducativoRecreativoFin: '',
  centroOtroAclarar: '',
  monoparental: '',
  madre: false,
  padre: false,
  madrastra: false,
  padrastro: false,
  abuelos: '',
  abuelas: '',
  hermanos: '',
  hermanas: '',
  otrosAdultos: '',
  otrosAdultosAclarar: '',
  otrosMenores: '',
  otrosMenoresAclarar: '',
  discapacidad: '',
  menores: '',
  totalIntegrantesHogar: '',
  ingresos: '',
  ingresosAclarar: '',
  ingresosJustificacion: '',
  pension: false,
  tarjetaUruguaySocial: false,
  asignacionFamiliar: false,
  trabajo: '',
  trabajoOtroAclarar: '',
  vivienda: '',
  viviendaOtroAclarar: '',
  gastoVivienda: '',
  vehiculo: '',
  vehiculoOtroAclarar: '',
  marcaAuto: '',
  marcaAutoOtroAclarar: '',
  modeloAuto: '',
  anioAuto: '',
  nivelEducativoMadre: '',
  nivelEducativoPadre: '',
  otroResponsable: '',
  otroResponsableNivel: '',
  otroResponsableAclarar: '',
  razonElegirInstitucion: [],
  razonElegirInstitucionOtra: '',
  ultimoAnioCentroEstudios: '',
  trabajoFuturo: '',
  trabajoFuturoTipo: '',
  trabajoFuturoTipoOtro: '',
  sentimientoJardin: '',
  gustaDelJardin: '',
  cantidadHermanosInscriben: '',
  hermanosInscriben: [],
  tieneHermanosPrimaria: null, // sin responder: la card 10 es obligatoria
  hermanosPrimaria: [],
  funcionario: '',
  observaciones: ''
};

const meses = [
  '', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const barrios = [
  '', 'Bonomi', 'Borro', 'Campos de Trapani', 'Cerrito', 'Coppola', 'Las Acacias', 'Las Quintas', 'Marconi', 'Municipal', 'Nuevo Ellauri', 'Padre Cacho - La Villa', 'Plácido Ellauri', 'Puntas del Miguelete', 'San Lorenzo', 'Santa María', 'Unidad Casavalle', 'Unidad Misiones', 'Asentamiento Los Reyes', 'Asentamiento El Milagro', 'Asentamiento Nuevo Amanecer', 'Asentamiento Tercer Milenio', 'Asentamiento 24 de Enero', 'Asentamiento Puente Batlle', 'Asentamiento La Humedad', 'Otro'
];

const centros = [
  '', 'Escuela 168', 'Escuela 336', 'Escuela 367', 'Escuela 335', 'Colegio Santa Bernardita', 'Escuela 319', 'Escuela 263', 'Escuela 343', 'Escuela 37', 'Escuela 7', 'Escuela 178', 'Escuela 53', 'Escuela 326', 'Colegio Cristo Divino Obrero', 'Escuela 186', 'Escuela 129', 'Escuela 56', 'Escuela 191', 'Obra Banneux', 'Escuela 92', 'Escuela 141', 'Escuela 354', 'Escuela 320 / Jardin 222', 'Escuela 378 / Jardin 377', 'Jardin 233', 'Escuela 102', 'Escuela 195', 'Escuela 350 / Jardin 325', 'Colegio Teresita Lisieux', 'Colegio Daniel Mc Murray', 'Otro centro'
];

const NUMERO_INSCRIPCION_SIMULADO = '0xxx';

const Formulario = () => {
  const [form, setForm] = useState(initialState);
  const { config } = useSystemConfig();
  const { edadConfig, fechaSorteo } = config;
  const [loading, setLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  // Preguntas discontinuadas: solo se muestran si el registro ya las tenía guardadas
  const [showTrabajoFuturo, setShowTrabajoFuturo] = useState(false);
  const [showUltimoAnioCentro, setShowUltimoAnioCentro] = useState(false);
  const [showEscuelaUltimo, setShowEscuelaUltimo] = useState(false);
  const [expanded, setExpanded] = useState({ card1: true, card2: false, card3: false, card4: false, card5: false, card6: false, card7: false, card8: false, card9: false, card10: false, card11: false });
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState('info');
  const [alertDuration, setAlertDuration] = useState(2000);
  const [completionData, setCompletionData] = useState({ isComplete: false, completionPercentage: 0, missingFields: [] });
  const [showInscripcionModal, setShowInscripcionModal] = useState(false);
  const [numeroInscripcionFinalizada, setNumeroInscripcionFinalizada] = useState(null);
  const [archivoRespaldoSinConexion, setArchivoRespaldoSinConexion] = useState(null);
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  // El visitante ve el formulario vacío y deshabilitado para conocer los campos
  // antes de que empiecen las inscripciones; nada de lo que haga se guarda.
  const soloLectura = user?.role === 'visitado';
  const contenedorRef = useRef(null);
  useCamposSoloLectura(contenedorRef, soloLectura);

  const handleShowAlert = (message, type = 'info', duration = 2000) => {
    setShowAlert(false); // First, hide the alert to trigger re-render
    setTimeout(() => {
      setAlertMessage(message);
      setAlertType(type);
      setAlertDuration(duration);
      setShowAlert(true);
    }, 10);
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
    setAlertMessage('');
    setAlertType('info');
  };

  useEffect(() => {
    // En solo lectura no se abren inscripciones cargadas: solo el formulario vacío
    if (soloLectura && id) {
      navigate('/inscriptos/nuevo', { replace: true });
      return;
    }

    if (id) {
      setLoading(true);
      setIsInitialized(false); // Reset initialization state
      setShowTrabajoFuturo(false);
      setShowUltimoAnioCentro(false);
      setShowEscuelaUltimo(false);
      
      const loadInscripto = async () => {
        try {
          const inscripto = await storageService.getInscriptoById(id);
          
          if (inscripto) {
            setForm(inscripto);
            setShowTrabajoFuturo(Boolean(inscripto.trabajoFuturo || inscripto.trabajoFuturoTipo || inscripto.trabajoFuturoTipoOtro));
            setShowUltimoAnioCentro(Boolean(inscripto.ultimoAnioCentroEstudios));
            setShowEscuelaUltimo(Boolean(inscripto.escuelaUltimo));
            updateCompletionData(inscripto); // Solo actualizar con datos reales
          } else {
            setForm(initialState);
            updateCompletionData(initialState);
          }
        } catch (error) {
          console.error('💥 Error loading inscripto:', error);
          handleShowAlert('Error al cargar los datos del inscripto', 'danger');
          setForm(initialState);
          updateCompletionData(initialState);
        } finally {
          setLoading(false);
          setIsInitialized(true);
        }
      };
      loadInscripto();
    } else {
      setForm(initialState);
      setShowTrabajoFuturo(false);
      setShowUltimoAnioCentro(false);
      setShowEscuelaUltimo(false);
      updateCompletionData(initialState);
      setIsInitialized(true);
    }
  }, [id, soloLectura]);

  // Las cards que actualizan el formulario con setForm directo (hermanos, motivaciones,
  // etc.) no pasan por los handlers de acá: se recalcula el progreso en cada cambio
  // para que "Campos faltantes" nunca quede desactualizado.
  useEffect(() => {
    updateCompletionData(form);
  }, [form]);

  const handleChange = e => {
    const { name, value } = e.target;
    const updatedForm = {
      ...form,
      [name]: value
    };
    setForm(updatedForm);
    
    // Actualizar progreso
    updateCompletionData(updatedForm);
  };

  // Varios campos a la vez: dos llamadas seguidas a handleChange se pisarían
  // entre sí porque ambas parten del mismo `form` del render.
  const handleChangeMultiple = (cambios) => {
    const updatedForm = { ...form, ...cambios };
    setForm(updatedForm);
    updateCompletionData(updatedForm);
  };

  const updateCompletionData = (formData) => {
    const validation = isInscripcionCompleta(formData);
    
    // Debug: encontrar qué campos están completados en initialState
    const completedFields = [];
    const requiredFieldsList = ['nombre1', 'apellido1', 'fechaNacimiento', 'sexo', 'ci', 'domicilio', 'barrio', 'zonaTolerancia', 'cel1', 'inscriptor', 'parentesco', 'escuelaAnioActual', 'escuelaAnioActualExtendido', 'ultimoCentro', 'escuelaP', 'monoparental', 'menores', 'totalIntegrantesHogar', 'ingresos', 'ingresosAclarar', 'trabajo', 'vivienda', 'vehiculo', 'nivelEducativoMadre', 'nivelEducativoPadre', 'ultimoAnioCentroEstudios', 'trabajoFuturo', 'trabajoFuturoTipo', 'funcionario'];
    
    requiredFieldsList.forEach(field => {
      const value = formData[field];
      if (field === 'totalIntegrantesHogar' || field === 'menores') {
        if (value && value !== '' && value !== '0' && (typeof value !== 'string' || value.trim() !== '')) {
          completedFields.push(`${field}: "${value}"`);
        }
      } else {
        if (value && value !== '' && (typeof value !== 'string' || value.trim() !== '')) {
          completedFields.push(`${field}: "${value}"`);
        }
      }
    });
 
    setCompletionData(validation);
  };

  const handleCheckbox = e => {
    const { name, checked } = e.target;
    const updatedForm = {
      ...form,
      [name]: checked
    };
    setForm(updatedForm);
    updateCompletionData(updatedForm);
  };

  const handleIntegranteChange = (e) => {
    const { name, value, type, checked } = e.target;
    const updatedForm = {
      ...form,
      [name]: type === 'checkbox' ? checked : value
    };
    setForm(updatedForm);
    updateCompletionData(updatedForm);
  };

  const handleRepitioNum = (key, delta) => {
    setForm(prev => ({ ...prev, [key]: Math.max(0, (parseInt(prev[key]) || 0) + delta) }));
  };

  const handleExportPDF = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`/api/inscriptos/export/pdf?id=${id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al exportar a PDF');
      }

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inscripcion_${form.numeroInscripcion || id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      handleShowAlert('PDF descargado correctamente', 'success');
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      handleShowAlert('Error al exportar a PDF', 'danger');
    }
  };

  const mensajeErrorGuardado = (prefijo, error) => `${prefijo}: ${error.message}`;

  // El rango de edad se valida en cada guardado (no solo en la sección 1)
  // porque todas las secciones persisten el formulario completo.
  const validarFechaNacimientoForm = (formData) => validateFechaNacimiento(
    formData.fechaNacimiento,
    edadConfig,
    { autorizado: formData.condicionalEdadAutorizado === true }
  );

  const handleSubmit = async e => {
    e.preventDefault();

    // Simulación para el visitante: no se valida ni se guarda nada, solo se
    // muestra cómo se ve el cierre de una inscripción (número 0xxx + sorteo).
    if (soloLectura) {
      setNumeroInscripcionFinalizada(NUMERO_INSCRIPCION_SIMULADO);
      setShowInscripcionModal(true);
      return;
    }

    setLoading(true);
    try {
      
      // Validar completitud antes de finalizar
      const validation = isInscripcionCompleta(form);
      const fechaValidation = validarFechaNacimientoForm(form);
      if (!fechaValidation.isValid) {
        validation.isComplete = false;
        validation.missingFields.push(`Fecha de nacimiento: ${fechaValidation.message}`);
      }
      
      if (!validation.isComplete) {
        handleShowAlert(
          <div style={{ textAlign: 'left' }}>
            <div>No se puede finalizar la inscripción. Faltan los siguientes campos obligatorios:</div>
            <ul style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
              {validation.missingFields.map((campo, index) => (
                <li key={index}>{campo}</li>
              ))}
            </ul>
          </div>,
          'warning'
        );
        return;
      }
      
      // Intentar finalizar la inscripción
      const inscriptoFinalizado = await storageService.finalizarInscripcion(form);
      
      // Guardar el número de inscripción y mostrar el modal
      setNumeroInscripcionFinalizada(inscriptoFinalizado.numeroInscripcion);
      setShowInscripcionModal(true);
      
    } catch (error) {
      console.error('Error finalizing inscripto:', error);
      if (esErrorSinConexion(error)) {
        // Fallback sin conexión: no se pudo guardar, se descarga el .json
        const archivo = descargarRespaldoInscripcion(form, {
          guardadoEnBaseDeDatos: false,
          error: 'Sin conexión con el servidor'
        });
        setArchivoRespaldoSinConexion(archivo);
        setNumeroInscripcionFinalizada(null);
        setShowInscripcionModal(true);
        return;
      }
      handleShowAlert(mensajeErrorGuardado('Error al finalizar la inscripción', error), 'danger');
    } finally {
      setLoading(false);
    }
  };

  const sinConexionAlFinalizar = showInscripcionModal && !numeroInscripcionFinalizada;

  const handleCloseInscripcionModal = () => {
    setShowInscripcionModal(false);
    // Sin conexión no hay número: se queda en el formulario (el listado
    // tampoco se podría cargar)
    if (sinConexionAlFinalizar) return;
    // Navegar al listado después de cerrar el modal
    navigate('/inscriptos');
  };

  const handleSectionSave = async (sectionName, sectionData) => {
    if (soloLectura) return false;

    const updatedForm = { ...form, ...sectionData };

    const fechaValidation = validarFechaNacimientoForm(updatedForm);
    if (!fechaValidation.isValid) {
      handleShowAlert(
        `❌ No se puede guardar ni avanzar. Fecha de nacimiento (sección 1): ${fechaValidation.message}.`,
        'danger'
      );
      setExpanded(prev => ({ ...prev, card1: true }));
      return false;
    }

    setForm(updatedForm);
    
    // Clean up empty arrays and undefined values to prevent validation errors
    const cleanedForm = { ...updatedForm };
    
    try {
      
      // If hermanosInscriben is empty array or has empty objects, remove it
      if (Array.isArray(cleanedForm.hermanosInscriben)) {
        if (cleanedForm.hermanosInscriben.length === 0 || 
            cleanedForm.hermanosInscriben.every(h => !h.nombre && !h.nivel && !h.ci)) {
          delete cleanedForm.hermanosInscriben;
        }
      }
      
      // Remove empty string values for optional fields. El punto del domicilio sí
      // viaja como null: es la única forma de que el servidor borre uno ya guardado.
      Object.keys(cleanedForm).forEach(key => {
        if (CAMPOS_UBICACION.includes(key) && cleanedForm[key] === null) return;
        if (cleanedForm[key] === '' || cleanedForm[key] === null || cleanedForm[key] === undefined) {
          delete cleanedForm[key];
        }
      });
      
      if (!id) {
        // If it's a new inscription, save the initial form to get an ID
        const savedInscripto = await storageService.saveInscripto(cleanedForm);
        const newId = savedInscripto.id || savedInscripto._id;
        navigate(`/inscriptos/${newId}`, { replace: true }); // Update URL with new ID
      } else {
        // Make sure the form has the correct ID (keep as string, can be ObjectId or numeroInscripcion)
        const formWithId = { ...cleanedForm, id: id.toString() };
        await storageService.saveInscripto(formWithId);
      }
      handleShowAlert('Sección guardada correctamente', 'success');
    } catch (error) {
      console.error('Error saving section:', error);

      if (esErrorSinConexion(error)) {
        // Fallback sin conexión: se descarga la sección como .json y se deja
        // seguir. El formulario completo se vuelve a guardar en el siguiente
        // guardado con conexión (cada guardado manda todos los datos).
        const archivo = descargarRespaldoSeccionSinConexion(cleanedForm, sectionName);
        handleShowAlert(
          `⚠️ Sin conexión: la sección no se guardó en la base de datos${archivo ? `, se descargó el archivo ${archivo}` : ''}. Podés seguir completando la inscripción; se guardará todo junto cuando vuelva la conexión.`,
          'warning',
          8000
        );
        return;
      }

      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        sectionName,
        id,
        formId: form.id
      });
      
      handleShowAlert(mensajeErrorGuardado('Error al guardar la sección', error), 'danger');
    }
  };

  const handleExpand = (cardKey) => {
    setExpanded(prev => ({
      ...Object.keys(prev).reduce((acc, key) => ({ ...acc, [key]: false }), {}),
      [cardKey]: !prev[cardKey]
    }));
  };

  const handleNextSection = async (currentCard, nextCard) => {
    // Solo lectura: sin validar ni guardar, solo se pasa a la siguiente sección
    if (soloLectura) {
      setExpanded(prev => ({ ...prev, [currentCard]: false, [nextCard]: true }));
      return;
    }

    // Validar sección actual
    const sectionValidation = validateSection(currentCard, form);
    if (!sectionValidation.isValid) {
      // BLOQUEAR navegación si hay campos obligatorios incompletos
      handleShowAlert(
        <div style={{ textAlign: 'left' }}>
          <div>❌ No podés avanzar a la siguiente sección. Por favor completá los siguientes campos obligatorios:</div>
          <ul style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
            {sectionValidation.missingFields.map((campo, index) => (
              <li key={index}>{campo}</li>
            ))}
          </ul>
        </div>,
        'danger'
      );
      return; // Bloquear navegación
    }

    // Intentar guardar la sección
    try {
      // handleSectionSave devuelve false si no guardó por la fecha de nacimiento
      if (await handleSectionSave(currentCard, form) === false) {
        return; // Bloquear navegación
      }
    } catch (error) {
      console.error('Error saving section:', error);
      handleShowAlert(`Error al guardar la sección: ${error.message}`, 'danger');
      return; // Bloquear navegación si falla el guardado
    }

    // Solo permitir navegar si la validación pasó y el guardado fue exitoso
    setExpanded(prev => ({
      ...prev,
      [currentCard]: false,
      [nextCard]: true
    }));
  };

  // No mostrar progreso hasta que esté inicializado para evitar el parpadeo
  if (!isInitialized && id) {
    return (
      <div style={{ 
        padding: '20px', 
        textAlign: 'center', 
        fontSize: '18px', 
        backgroundColor: '#f8f9fa',
        border: '2px solid #007bff',
        borderRadius: '8px',
        margin: '20px'
      }}>
        🔄 Cargando datos del inscripto (ID: {id})...
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ 
        padding: '20px', 
        textAlign: 'center', 
        fontSize: '18px', 
        backgroundColor: '#f8f9fa',
        border: '2px solid #28a745',
        borderRadius: '8px',
        margin: '20px'
      }}>
        ⏳ Cargando formulario...
      </div>
    );
  }

  return (
    <div className={`form-container${soloLectura ? ' form-solo-lectura' : ''}`} ref={contenedorRef}>
      {showAlert && (
        <div className="alert-container-fixed">
          <BootstrapAlert 
            message={alertMessage} 
            type={alertType} 
            onClose={handleCloseAlert} 
            duration={alertDuration} 
          />
        </div>
      )}
      <h2>{soloLectura ? 'Formulario de inscripción' : id ? 'Editar Inscripto' : 'Nueva Inscripción'}</h2>

      {soloLectura && (
        <div className="solo-lectura-aviso">
          <i className="bi bi-eye"></i>
          <span>
            Modo solo lectura: podés recorrer las secciones para conocer los campos, pero no se
            puede completar ni guardar ninguna inscripción.
          </span>
        </div>
      )}
      
      {/* Progress indicator */}
      {!soloLectura && (
      <div className="progress-container" style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #e9ecef' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontWeight: '600', color: '#495057' }}>
            Progreso de la inscripción: {completionData.completionPercentage}%
          </span>
          <span style={{ 
            padding: '4px 12px', 
            borderRadius: '12px', 
            fontSize: '12px', 
            fontWeight: '600',
            backgroundColor: completionData.isComplete ? '#28a745' : '#ffc107',
            color: completionData.isComplete ? 'white' : '#212529'
          }}>
            {completionData.isComplete ? 'FINALIZADO' : 'PENDIENTE'}
          </span>
        </div>
        <div style={{ 
          width: '100%', 
          height: '8px', 
          backgroundColor: '#e9ecef', 
          borderRadius: '4px', 
          overflow: 'hidden' 
        }}>
          <div style={{ 
            width: `${completionData.completionPercentage}%`, 
            height: '100%', 
            backgroundColor: completionData.isComplete ? '#28a745' : '#007bff',
            transition: 'width 0.3s ease'
          }}></div>
        </div>
        {completionData.missingFields.length > 0 && (
          <div style={{ marginTop: '10px', fontSize: '14px', color: '#6c757d' }}>
            <strong>Campos faltantes:</strong> {completionData.missingFields.slice(0, 3).join(', ')}
            {completionData.missingFields.length > 3 && ` y ${completionData.missingFields.length - 3} más...`}
          </div>
        )}
      </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <DatosPersonalesCard
          form={form}
          handleChange={handleChange}
          handleCheckbox={handleCheckbox}
          expanded={expanded.card1}
          onExpand={() => handleExpand('card1')}
          onNextSection={handleNextSection}
          currentCardKey="card1"
          nextCardKey="card2"
          edadConfig={edadConfig}
          soloLectura={soloLectura}
        />
        
        <DomicilioContactoCard 
          form={form} 
          handleChange={handleChange}
          handleChangeMultiple={handleChangeMultiple}
          handleCheckbox={handleCheckbox}
          expanded={expanded.card2}
          onExpand={() => handleExpand('card2')} 
          onNextSection={handleNextSection}
          currentCardKey="card2"
          nextCardKey="card3"
        />
        
        <TrayectoriaEducativaCard 
          form={form}
          handleChange={handleChange}
          handleCheckbox={handleCheckbox}
          handleRepitioNum={handleRepitioNum}
          expanded={expanded.card3} 
          onExpand={() => handleExpand('card3')} 
          onNextSection={handleNextSection}
          currentCardKey="card3"
          showEscuelaUltimo={showEscuelaUltimo}
          soloLectura={soloLectura}
          nextCardKey="card4"
        />

        <ComposicionHogarCard 
          form={form}
          handleChange={handleChange}
          handleCheckbox={handleCheckbox}
          handleIntegranteChange={handleIntegranteChange}
          expanded={expanded.card4}
          onExpand={() => handleExpand('card4')}
          onNextSection={handleNextSection}
          currentCardKey="card4"
          nextCardKey="card5"
        />

        <IngresosBeneficiosCard 
          form={form}
          handleChange={handleChange}
          handleCheckbox={handleCheckbox}
          expanded={expanded.card5}
          onExpand={() => handleExpand('card5')}
          onNextSection={handleNextSection}
          currentCardKey="card5"
          nextCardKey="card6"
        />

        <ViviendaTrabajoCard 
          form={form}
          handleChange={handleChange}
          handleChangeMultiple={handleChangeMultiple}
          expanded={expanded.card6}
          onExpand={() => handleExpand('card6')}
          onNextSection={handleNextSection}
          currentCardKey="card6"
          nextCardKey="card7"
        />

        <NivelEducativoCard 
          form={form}
          handleChange={handleChange}
          expanded={expanded.card7}
          onExpand={() => handleExpand('card7')}
          onNextSection={handleNextSection}
          currentCardKey="card7"
          nextCardKey="card8"
        />

        <MotivacionesExpectativasCard 
          form={form}
          handleChange={handleChange}
          setForm={setForm}
          expanded={expanded.card8}
          onExpand={() => handleExpand('card8')}
          onNextSection={handleNextSection}
          currentCardKey="card8"
          showTrabajoFuturo={showTrabajoFuturo}
          showUltimoAnioCentro={showUltimoAnioCentro}
          nextCardKey="card9"
        />

        <HermanosInscribenCard 
          form={form}
          setForm={setForm}
          expanded={expanded.card9}
          onExpand={() => handleExpand('card9')}
          onNextSection={handleNextSection}
          currentCardKey="card9"
          nextCardKey="card10"
          soloLectura={soloLectura}
        />

        <HermanosCentroCard 
          form={form}
          setForm={setForm}
          expanded={expanded.card10}
          onExpand={() => handleExpand('card10')}
          onNextSection={handleNextSection}
          currentCardKey="card10"
          nextCardKey="card11"
        />

        <ObservacionesFuncionarioCard 
          form={form}
          handleChange={handleChange}
          expanded={expanded.card11}
          onExpand={() => handleExpand('card11')}
          onSaveSection={handleSectionSave} // Only save button for the last card
          currentCardKey="card11"
          soloLectura={soloLectura}
        />

        <div className="form-actions">
          <button type="submit" className="btn" disabled={loading} style={{
            backgroundColor: soloLectura || completionData.isComplete ? '#28a745' : '#6c757d',
            color: 'white',
            fontWeight: '600'
          }}>
            {soloLectura
              ? 'Finalizar Inscripción (simulación)'
              : loading ? 'Guardando...' : completionData.isComplete ? 'Finalizar Inscripción' : 'No se puede finalizar (faltan campos)'}
          </button>
          {id && !soloLectura && (
            <button 
              type="button" 
              className="btn export-pdf-btn" 
              onClick={handleExportPDF}
              disabled={loading}
              style={{
                backgroundColor: '#dc3545',
                color: 'white',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <i className="bi bi-file-pdf"></i> Exportar PDF
            </button>
          )}
          <button type="button" className="btn" onClick={() => navigate('/inscriptos')}>
            {soloLectura ? 'Volver' : 'Cancelar'}
          </button>
        </div>
      </form>

      {/* Modal de inscripción finalizada */}
      <InscripcionFinalizadaModal
        isOpen={showInscripcionModal}
        numeroInscripcion={numeroInscripcionFinalizada}
        sinConexion={sinConexionAlFinalizar}
        archivoRespaldo={archivoRespaldoSinConexion}
        simulacion={soloLectura}
        fechaSorteo={fechaSorteo}
        onClose={handleCloseInscripcionModal}
      />
    </div>
  );
};

export default Formulario; 