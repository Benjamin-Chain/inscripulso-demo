// Import validation utilities
import { getEstadoFromForm } from '../utils/validationUtils';
import { descargarRespaldoInscripcion } from '../utils/respaldoLocal';

const API_BASE_URL = '/api';

// Tiempo máximo de espera de una llamada al backend. Sin conexión algunos
// fetch no fallan enseguida sino que quedan colgados (ej. proxy sin salida),
// y la UI se quedaba en "Validando..." sin poder avanzar.
const TIMEOUT_MS = 10000;
const STATUS_SERVIDOR_INACCESIBLE = [502, 503, 504];

// Error que se lanza cuando no hay conexión con el servidor (sin internet,
// timeout o servidor inaccesible). Permite al formulario distinguirlo de un
// rechazo del backend (validaciones, 4xx) y activar el respaldo en .json.
export const crearErrorSinConexion = () => {
  const error = new Error('Sin conexión con el servidor');
  error.sinConexion = true;
  return error;
};

export const esErrorSinConexion = (error) =>
  Boolean(error && error.sinConexion);

// fetch con timeout; convierte los fallos de red/timeout en un error
// sinConexion y evita llamar siquiera si el navegador sabe que está offline.
const fetchBackend = async (url, options = {}) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw crearErrorSinConexion();
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (STATUS_SERVIDOR_INACCESIBLE.includes(response.status)) {
      throw crearErrorSinConexion();
    }
    return response;
  } catch (error) {
    if (esErrorSinConexion(error)) throw error;
    // TypeError: fallo de red; AbortError: timeout
    throw crearErrorSinConexion();
  } finally {
    clearTimeout(timer);
  }
};

// Function to get auth headers (needs to be provided by caller)
let getAuthHeaders = () => ({ 'Content-Type': 'application/json' });

// Function to set the auth headers provider
export const setAuthHeadersProvider = (provider) => {
  getAuthHeaders = provider;
};

// Function to adapt backend inscripto data to frontend form structure
const adaptInscriptoToForm = (backendInscripto) => {
  if (!backendInscripto) return null;

  const adapted = { ...backendInscripto };

  // Map backend field names to frontend form names
  if (adapted.barrioAclarar !== undefined) {
    adapted.barrioOtro = adapted.barrioAclarar;
    delete adapted.barrioAclarar;
  }
  if (adapted.telFijo !== undefined) {
    adapted.tel = adapted.telFijo;
    delete adapted.telFijo;
  }
  if (adapted.viviendaAclarar !== undefined) {
    adapted.viviendaOtroAclarar = adapted.viviendaAclarar;
    delete adapted.viviendaAclarar;
  }
  if (adapted.ultimoCentroAclarar !== undefined) {
    adapted.centroOtroAclarar = adapted.ultimoCentroAclarar;
    delete adapted.ultimoCentroAclarar;
  }

  // Helper function to convert string booleans to actual booleans
  const toBoolean = (value) => {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false' || value === '' || value === null || value === undefined) return false;
    return !!value; // fallback for other truthy/falsy values
  };

  // Ensure boolean fields are actual booleans
  adapted.caif = toBoolean(adapted.caif);
  adapted.clubNinos = toBoolean(adapted.clubNinos);
  adapted.clubDeportivo = toBoolean(adapted.clubDeportivo);
  adapted.centroEducativoRecreativo = toBoolean(adapted.centroEducativoRecreativo);
  adapted.madre = toBoolean(adapted.madre);
  adapted.padre = toBoolean(adapted.padre);
  adapted.madrastra = toBoolean(adapted.madrastra);
  adapted.padrastro = toBoolean(adapted.padrastro);
  // La pensión se guardaba como planEquidad: los registros anteriores solo tienen ese
  adapted.pension = toBoolean(adapted.pension ?? adapted.planEquidad);
  adapted.tarjetaUruguaySocial = toBoolean(adapted.tarjetaUruguaySocial);
  adapted.asignacionFamiliar = toBoolean(adapted.asignacionFamiliar);
  // Card 10 es obligatoria: null/undefined significa "sin responder", no "No"
  adapted.tieneHermanosPrimaria = (adapted.tieneHermanosPrimaria === null || adapted.tieneHermanosPrimaria === undefined || adapted.tieneHermanosPrimaria === '')
    ? null
    : toBoolean(adapted.tieneHermanosPrimaria);

  // Ensure array fields are arrays
  if (!Array.isArray(adapted.hermanosInscriben)) {
    adapted.hermanosInscriben = [];
  }
  if (!Array.isArray(adapted.hermanosPrimaria)) {
    adapted.hermanosPrimaria = [];
  }
  if (!Array.isArray(adapted.razonElegirInstitucion)) {
    adapted.razonElegirInstitucion = [];
  }

  // Ensure id is always a string for frontend consistency
  if (adapted._id) {
    adapted.id = adapted._id.toString();
  }

  return adapted;
};

// NOTA: este servicio antes cacheaba las inscripciones en localStorage y
// caía a ese cache cuando el backend fallaba (o incluso cuando respondía
// vacío, lo cual era un bug: ver historial). Se sacó por completo: la base
// de datos es la única fuente de verdad, siempre se consulta al backend en
// el momento y no se guarda ninguna copia local. Si el backend no
// responde, se propaga el error/estado vacío tal cual, sin disfrazarlo con
// datos viejos.
export const storageService = {
  // Guardar datos usando la API del backend
  saveToBackend: async (inscripto) => {
    try {
      const response = await fetchBackend(`${API_BASE_URL}/inscriptos`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(inscripto),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error saving to backend');
      }

      return await response.json();
    } catch (error) {
      console.error('Error saving to backend:', error);
      throw error;
    }
  },

  // Actualizar inscripto usando la API del backend
  updateInBackend: async (id, inscripto) => {
    try {
      const response = await fetchBackend(`${API_BASE_URL}/inscriptos/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(inscripto),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error updating in backend');
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating in backend:', error);
      throw error;
    }
  },

  // Leer datos del backend. anio (opcional): solo lo respeta el backend si
  // el usuario es admin; sirve para consultar años archivados (ver
  // /api/inscriptos/anios). Devuelve siempre un array (vacío si falló).
  readFromBackend: async (anio) => {
    try {
      const url = anio
        ? `${API_BASE_URL}/inscriptos?anio=${encodeURIComponent(anio)}`
        : `${API_BASE_URL}/inscriptos`;
      const response = await fetchBackend(url, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error reading from backend');
      }
      return await response.json();
    } catch (error) {
      console.error('Error reading from backend:', error);
      return [];
    }
  },

  // Lista de años de inscripción disponibles (solo admin). Devuelve
  // { anios: [2027, 2026, ...], anioActivo: 2027 }
  getAniosDisponibles: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inscriptos/anios`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Error obteniendo años disponibles:', error);
      return null;
    }
  },

  // Guardar un inscripto con control de estado automático.
  // Respaldo local (.json en la carpeta de descargas, ver respaldoLocal.js):
  // se descarga solo al finalizar explícitamente (ver finalizarInscripcion).
  // Única excepción: si no hay conexión, Formulario descarga un .json por
  // cada sección (y al finalizar) como fallback. No alcanza con
  // mirar estado === 'finalizado', porque el estado se calcula solo y pasa a
  // 'finalizado' al guardar la última sección obligatoria, antes de que el
  // usuario apriete Finalizar.
  saveInscripto: async (inscripto, forceEstado = null) => {
    const now = new Date().toISOString();

    // Determinar estado automáticamente si no se fuerza uno específico
    const estado = forceEstado || getEstadoFromForm(inscripto);

    // Actualizar inscripto existente, o crear uno nuevo. Al crear,
    // numeroInscripcion/_id los asigna el backend;
    // fechaInscripcion/createdAt/updatedAt también, pero se mandan igual
    // por si el backend decide respetarlos (hoy no lo hace para estos).
    const payload = inscripto.id
      ? { ...inscripto, estado, updatedAt: now }
      : { ...inscripto, estado, fechaInscripcion: now, createdAt: now, updatedAt: now };

    return inscripto.id
      ? await storageService.updateInBackend(inscripto.id.toString(), payload)
      : await storageService.saveToBackend(payload);
  },

  // anio (opcional): consultar un año archivado en vez del año activo.
  getAllInscriptos: async (anio) => {
    return await storageService.readFromBackend(anio);
  },

  // Obtener un inscripto por ID
  getInscriptoById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/inscriptos/${id}`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        return null;
      }

      const inscripto = await response.json();
      return adaptInscriptoToForm(inscripto);
    } catch (error) {
      console.error('Error getting inscripto:', error);
      return null;
    }
  },

  // Eliminar un inscripto
  deleteInscripto: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/inscriptos/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error deleting from backend');
      }

      return await response.json();
    } catch (error) {
      console.error('Error deleting inscripto:', error);
      throw error;
    }
  },

  // Marcar / desmarcar una inscripción como "fuera de sorteo" (solo admin).
  // anio (opcional): año archivado en el que está la inscripción.
  setFueraDeSorteo: async (id, { fueraDeSorteo, motivo, nota }, anio) => {
    const url = `${API_BASE_URL}/inscriptos/${id}/fuera-de-sorteo${anio ? `?anio=${encodeURIComponent(anio)}` : ''}`;
    const response = await fetch(url, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ fueraDeSorteo, motivo, nota }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Error actualizando la inscripción');
    }
    return data;
  },

  // Guardar sección específica de un inscripto (siempre marca como pendiente)
  saveInscriptoSection: async (id, sectionName, sectionData) => {
    try {
      const inscripto = await storageService.getInscriptoById(id) || { id };
      const updatedInscripto = {
        ...inscripto,
        [sectionName]: sectionData,
        updatedAt: new Date().toISOString()
      };
      // Al guardar una sección, mantener como pendiente
      return await storageService.saveInscripto(updatedInscripto, 'pendiente');
    } catch (error) {
      console.error('Error saving section:', error);
      throw error;
    }
  },

  // Finalizar inscripción (cambiar a estado finalizado si está completa)
  finalizarInscripcion: async (inscripto) => {
    try {
      const estado = getEstadoFromForm(inscripto);

      if (estado === 'pendiente') {
        console.warn('Trying to finalize incomplete inscription');
        throw new Error('La inscripción no está completa. Faltan campos obligatorios.');
      }

      const finalizado = await storageService.saveInscripto(inscripto, 'finalizado');
      // Guardado secundario: respaldo local de la versión confirmada
      descargarRespaldoInscripcion(finalizado, { guardadoEnBaseDeDatos: true });
      return finalizado;
    } catch (error) {
      console.error('Error finalizing inscripcion:', error);
      throw error;
    }
  }
};
