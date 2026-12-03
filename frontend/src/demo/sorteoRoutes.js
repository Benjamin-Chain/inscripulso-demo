// Copia de server/routes/sorteo.js: la lógica del sorteo es la misma que en el servidor.
// Solo cambian los imports: el router y los modelos son versiones en memoria (ver router.js y sorteoModels.js).
import { createRouter } from './router';
import { SorteoState, SorteoHistory } from './sorteoModels';
import { getConfig as leerConfig, getInscriptoModel } from './store';

const getConfig = async () => leerConfig();

const router = createRouter();

// Valores por default, usados únicamente si por algún motivo no se pudo leer
// la configuración vigente desde SystemConfig. En operación normal, los
// cupos de sorteo vienen del panel de Admin -> Configuración y se cargan
// en sorteoState.config al iniciar cada sorteo (ver router.post('/start')).
// IMPORTANTE: dentro de este archivo siempre hay que usar
// `sorteoState.config` (los cupos vigentes AL INICIAR este sorteo en
// particular), nunca esta constante directamente, para que un sorteo ya
// iniciado no cambie de reglas a mitad de camino si el admin edita la
// configuración mientras se está sorteando.
const DEFAULT_SORTEO_CONFIG = {
  MAX_SORTEADOS_PRINCIPALES: 100,    // Total of main selected (including hermanos)
  MAX_VARONES_PRINCIPALES: 50,       // Male main selected (approximate)
  MAX_NENAS_PRINCIPALES: 50,         // Female main selected (approximate)
  MAX_SUPLENTES_VARONES: 10,         // Male substitutes
  MAX_SUPLENTES_NENAS: 10            // Female substitutes
};

// Adapta el formato de SystemConfig.sorteoConfig (camelCase) al formato
// interno histórico de este archivo (MAYUSCULAS), para no tener que tocar
// el resto de la lógica ya escrita.
function toInternalSorteoConfig(sorteoConfig) {
  if (!sorteoConfig) return { ...DEFAULT_SORTEO_CONFIG };
  return {
    MAX_SORTEADOS_PRINCIPALES: Number(sorteoConfig.maxSorteadosPrincipales) || DEFAULT_SORTEO_CONFIG.MAX_SORTEADOS_PRINCIPALES,
    MAX_VARONES_PRINCIPALES: Number(sorteoConfig.maxVaronesPrincipales) || DEFAULT_SORTEO_CONFIG.MAX_VARONES_PRINCIPALES,
    MAX_NENAS_PRINCIPALES: Number(sorteoConfig.maxNenasPrincipales) || DEFAULT_SORTEO_CONFIG.MAX_NENAS_PRINCIPALES,
    MAX_SUPLENTES_VARONES: Number(sorteoConfig.maxSuplentesVarones) || DEFAULT_SORTEO_CONFIG.MAX_SUPLENTES_VARONES,
    MAX_SUPLENTES_NENAS: Number(sorteoConfig.maxSuplentesNenas) || DEFAULT_SORTEO_CONFIG.MAX_SUPLENTES_NENAS
  };
}

// Load sorteo state from database
async function loadSorteoState() {
  try {
    const state = await SorteoState.findOne({ isActive: true });
    if (state) {
      return state.toSafeObject();
    }
  } catch (error) {
    console.error('Error loading sorteo state:', error);
  }
  return null;
}

// Save sorteo state to database
async function saveSorteoState(state) {
  try {
    if (state.isActive) {
      // If there's an active sorteo, update it
      await SorteoState.findOneAndUpdate(
        { isActive: true },
        state,
        { upsert: true, new: true }
      );
    } else {
      // If sorteo is not active, remove any existing state
      await SorteoState.deleteMany({});
    }
  } catch (error) {
    console.error('Error saving sorteo state:', error);
  }
}

// Load sorteo history from database
async function loadSorteoHistory(limit = 50) {
  try {
    const history = await SorteoHistory.find({})
      .sort({ createdAt: -1 })
      .limit(limit);
    return history.map(h => h.toSafeObject());
  } catch (error) {
    console.error('Error loading sorteo history:', error);
    return [];
  }
}

// Save sorteo to history
async function saveSorteoToHistory(sorteoData) {
  try {
    const sorteoHistory = new SorteoHistory(sorteoData);
    await sorteoHistory.save();
    return sorteoHistory.toSafeObject();
  } catch (error) {
    console.error('Error saving sorteo to history:', error);
    throw error;
  }
}

// Get current sorteo state (in-memory for performance)
let sorteoState = null;

// Helper function to get full name
function getFullName(inscripto) {
  const nombres = [inscripto.nombre1, inscripto.nombre2].filter(Boolean).join(' ');
  const apellidos = [inscripto.apellido1, inscripto.apellido2].filter(Boolean).join(' ');
  return `${nombres} ${apellidos}`.trim();
}

// Helper function to check if has hermanos in primaria
function hasHermanosInPrimaria(inscripto) {
  return inscripto.hermanoCentroPrimaria === 'Sí' || 
         (inscripto.hermanoCentroPrimariaNombre && inscripto.hermanoCentroPrimariaNombre.trim() !== '');
}

// Helper function to get hermanos that enrolled together
function getHermanosInscriben(inscripto) {
  if (!inscripto.hermanosInscriben || inscripto.hermanosInscriben.length === 0) {
    return [];
  }
  return inscripto.hermanosInscriben.filter(h => h.nombre && h.nombre.trim() !== '');
}

// Start sorteo
router.post('/start', async (req, res) => {
  try {
    // Always reset any existing sorteo first
    await SorteoState.deleteMany({});
    sorteoState = null;

    // Leer los cupos vigentes configurados por el Admin (con fallback a los
    // valores default si por algún motivo no se pudo leer la configuración)
    const systemConfig = await getConfig();
    const sorteoConfigActual = toInternalSorteoConfig(systemConfig.sorteoConfig);

    // El sorteo siempre corre sobre el año activo (el ciclo de admisión
    // vigente); no tiene sentido sortear sobre años ya archivados.
    const Inscripto = getInscriptoModel(systemConfig.anioActivo);

    // Get all inscriptos. Las inscripciones que el admin marcó "fuera de
    // sorteo" (edad, sin interés, etc.) no participan. $ne: true (y no
    // `false`) para incluir también los registros viejos que no tienen el campo.
    const filtroSorteo = { estado: 'finalizado', fueraDeSorteo: { $ne: true } };
    const inscriptos = await Inscripto.find(filtroSorteo).sort({ numeroInscripcion: 1 });
    const excluidosDelSorteo = await Inscripto.countDocuments({ estado: 'finalizado', fueraDeSorteo: true });
    
    if (inscriptos.length === 0) {
      return res.status(400).json({ error: 'No hay inscriptos finalizados para el sorteo' });
    }

    // Separate participants by stage
    const gruposHermanos = []; // Stage 1: Siblings enrolling together
    const hermanosPrimaria = []; // Stage 2: Siblings with siblings in primaria
    const comunes = []; // Stage 3: Individual participants
    const processedInscriptos = new Set(); // Track processed to avoid duplicates

    // NOTA: antes había acá una heurística que adivinaba el género de un
    // hermano por su primer nombre contra una lista fija de ~30 nombres.
    // Se eliminó: cualquier nombre fuera de esa lista quedaba con sexo
    // "null" y, como el sorteo exige sexo para participar, esos hermanos
    // quedaban silenciosamente afuera. Ahora el campo "sexo" es obligatorio
    // en el formulario de "Hermanos que se inscriben", así que se usa
    // directamente el valor cargado.

    // Process inscriptos in correct order
    inscriptos.forEach(inscripto => {
      // Skip if already processed
      if (processedInscriptos.has(inscripto.numeroInscripcion)) {
        return;
      }
      
      const hermanosInscriben = getHermanosInscriben(inscripto);
      const tieneHermanosPrimaria = hasHermanosInPrimaria(inscripto);
      
      // STAGE 1: Siblings enrolling together (hermanosInscriben)
      if (hermanosInscriben.length > 0) {
        const grupoCompleto = [{
          ...inscripto.toObject(),
          nombreCompleto: getFullName(inscripto)
        }];
        
        // Add each sibling to the group
        hermanosInscriben.forEach(hermano => {
          if (hermano.nombre && hermano.nombre.trim()) {
          grupoCompleto.push({
            numeroInscripcion: inscripto.numeroInscripcion, // Same number for all siblings
            nombre1: hermano.nombre.split(' ')[0] || hermano.nombre,
              apellido1: inscripto.apellido1,
            nombreCompleto: hermano.nombre,
              sexo: hermano.sexo || null,
              nivel: hermano.nivel || '',
              cedula: hermano.ci || '',
              domicilio: inscripto.domicilio,
              telefono: inscripto.telefono,
              email: inscripto.email
            });
          }
        });
        
        gruposHermanos.push(grupoCompleto);
        processedInscriptos.add(inscripto.numeroInscripcion);
      }
      // STAGE 2: Siblings with siblings in primaria
      else if (tieneHermanosPrimaria) {
        hermanosPrimaria.push({
          ...inscripto.toObject(),
          nombreCompleto: getFullName(inscripto),
          hermanosInscriben: hermanosInscriben
        });
        processedInscriptos.add(inscripto.numeroInscripcion);
      }
      // STAGE 3: Individual participants
      else {
        comunes.push({
          ...inscripto.toObject(),
          nombreCompleto: getFullName(inscripto),
          hermanosInscriben: hermanosInscriben
        });
        processedInscriptos.add(inscripto.numeroInscripcion);
      }
    });

    // Initialize sorteo state with correct order
    sorteoState = {
      isActive: true,
      currentStage: 'hermanos_juntos', // Start with siblings enrolling together
      currentIndex: 0,
      startedAt: new Date(),
      participantes: {
        gruposHermanos: gruposHermanos, // Stage 1
        hermanosPrimaria: hermanosPrimaria, // Stage 2
        comunes: comunes // Stage 3
      },
      // Available participants (not yet selected)
      disponibles: {
        gruposHermanos: [...gruposHermanos],
        hermanosPrimaria: [...hermanosPrimaria],
        comunes: [...comunes]
      },
      selectedParticipantes: [],
      suplentes: {
        varones: [],
        nenas: []
      },
      config: sorteoConfigActual
    };

    // Save state to database
    await saveSorteoState(sorteoState);

    res.json({
      message: 'Sorteo iniciado correctamente',
      estadisticas: {
        gruposHermanos: gruposHermanos.length,
        hermanosPrimaria: hermanosPrimaria.length,
        comunes: comunes.length,
        total: inscriptos.length,
        excluidosDelSorteo
      },
      config: sorteoConfigActual
    });

  } catch (error) {
    console.error('Error starting sorteo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Helper function to get all available participants (not yet selected)
function getAvailableParticipants() {
  const allParticipants = [
    ...sorteoState.participantes.hermanosPrimaria,
    ...sorteoState.participantes.gruposHermanos.flat(),
    ...sorteoState.participantes.comunes
  ];
  
  const selectedNumbers = sorteoState.selectedParticipantes.map(p => p.numeroInscripcion);
  const suplentesNumbers = [
    ...(sorteoState.suplentes?.varones || []).map(p => p.numeroInscripcion),
    ...(sorteoState.suplentes?.nenas || []).map(p => p.numeroInscripcion)
  ];
  
  return allParticipants.filter(p => 
    !selectedNumbers.includes(p.numeroInscripcion) && 
    !suplentesNumbers.includes(p.numeroInscripcion) &&
    p.numeroInscripcion && 
    p.nombreCompleto && 
    p.sexo
  );
}

// Helper function to select next principal with strict gender balance
function selectNextPrincipal() {
  const totalSeleccionados = sorteoState.selectedParticipantes.length;
  const varonesSeleccionados = sorteoState.selectedParticipantes.filter(p => p.sexo === 'M').length;
  const nenasSeleccionadas = sorteoState.selectedParticipantes.filter(p => p.sexo === 'F').length;
  
  // Get available participants
  const available = getAvailableParticipants();
  
  if (available.length === 0) {
    return null;
  }
  
  // STRICT gender balancing: If we've reached 50 of one gender, only select from the other
  if (varonesSeleccionados >= sorteoState.config.MAX_VARONES_PRINCIPALES) {
    const nenasDisponibles = available.filter(p => p.sexo === 'F');
    if (nenasDisponibles.length > 0) {
      return nenasDisponibles[Math.floor(Math.random() * nenasDisponibles.length)];
    }
  } else if (nenasSeleccionadas >= sorteoState.config.MAX_NENAS_PRINCIPALES) {
    const varonesDisponibles = available.filter(p => p.sexo === 'M');
    if (varonesDisponibles.length > 0) {
      return varonesDisponibles[Math.floor(Math.random() * varonesDisponibles.length)];
    }
  }
  
  // Strong balancing: If difference is > 1, prefer underrepresented gender
  const difference = Math.abs(varonesSeleccionados - nenasSeleccionadas);
  if (difference > 1) {
    const preferredGender = varonesSeleccionados > nenasSeleccionadas ? 'F' : 'M';
    const preferredAvailable = available.filter(p => p.sexo === preferredGender);
    
    if (preferredAvailable.length > 0) {
      return preferredAvailable[Math.floor(Math.random() * preferredAvailable.length)];
    }
  }
  
  // Random selection from available
  return available[Math.floor(Math.random() * available.length)];
}

// Get next participant (single button flow)
router.get('/next', async (req, res) => {
  try {
    // Siempre recargar el estado desde la base de datos (no solo cuando es
    // null) antes de mutarlo. Con una sola instancia el riesgo es bajo,
    // pero evita que dos pestañas/operadores del sorteo abiertos al mismo
    // tiempo trabajen sobre una copia en memoria desactualizada.
    sorteoState = await loadSorteoState();

    if (!sorteoState || !sorteoState.isActive) {
      return res.status(400).json({ error: 'No hay sorteo activo' });
    }

    let participante = null;
    let stage = sorteoState.currentStage;

    // Stage 1: Grupos de hermanos que se inscriben juntos
    if (stage === 'hermanos_juntos') {
        if (sorteoState.currentIndex < sorteoState.participantes.gruposHermanos.length) {
          const grupo = sorteoState.participantes.gruposHermanos[sorteoState.currentIndex];
          participante = {
            ...grupo[0],
            esGrupo: true,
            grupo: grupo,
            nombreCompleto: grupo.map(p => p.nombreCompleto).join(', ')
          };
        } else {
        // Move to stage 2: Hermanos con hermanos en primaria
        sorteoState.currentStage = 'hermanos_primaria';
        sorteoState.currentIndex = 0;
        stage = 'hermanos_primaria';
        await saveSorteoState(sorteoState);
        
        // Get first from hermanos primaria
        if (sorteoState.participantes.hermanosPrimaria.length > 0) {
          participante = sorteoState.participantes.hermanosPrimaria[0];
        } else {
          // Skip to stage 3 if no hermanos primaria
          sorteoState.currentStage = 'comun';
          sorteoState.currentIndex = 0;
          stage = 'comun';
          await saveSorteoState(sorteoState);
          participante = selectNextPrincipal();
        }
      }
    }
    // Stage 2: Hermanos con hermanos en primaria
    else if (stage === 'hermanos_primaria') {
      if (sorteoState.currentIndex < sorteoState.participantes.hermanosPrimaria.length) {
        participante = sorteoState.participantes.hermanosPrimaria[sorteoState.currentIndex];
      } else {
        // Move to stage 3: Sorteo común
        sorteoState.currentStage = 'comun';
        sorteoState.currentIndex = 0;
        stage = 'comun';
        await saveSorteoState(sorteoState);
        
        // Select next principal with balancing
        participante = selectNextPrincipal();
      }
    } 
    // Stage 3: Sorteo común (hasta completar 100 principales)
    else if (stage === 'comun') {
      // Check if we've reached the limit for main selection
      const totalSeleccionados = sorteoState.selectedParticipantes.length;
      
      // Move to suplentes when we reach exactly 100 total
      if (totalSeleccionados >= sorteoState.config.MAX_SORTEADOS_PRINCIPALES) {
        // Move to stage 4: Suplentes
        sorteoState.currentStage = 'suplentes';
        sorteoState.currentIndex = 0;
        stage = 'suplentes';
        await saveSorteoState(sorteoState);
        
        // Start selecting suplentes
        const suplenteResult = await getNextSuplente();
        return res.json(suplenteResult);
      }
      
      // Select next principal with strict balancing
      participante = selectNextPrincipal();
    }
    // Stage 4: Suplentes
    else if (stage === 'suplentes') {
      const suplenteResult = await getNextSuplente();
      return res.json(suplenteResult);
    }

    // Handle case where participante might be an array
    if (Array.isArray(participante)) {
      participante = participante[0];
    }
    
    if (!participante || !participante.numeroInscripcion || !participante.nombreCompleto || !participante.sexo) {
      // Check if we should move to suplentes
      const totalSeleccionados = sorteoState.selectedParticipantes.length;
      if (stage === 'comun' && totalSeleccionados >= sorteoState.config.MAX_SORTEADOS_PRINCIPALES) {
        sorteoState.currentStage = 'suplentes';
        sorteoState.currentIndex = 0;
        await saveSorteoState(sorteoState);
        
        const suplenteResult = await getNextSuplente();
        return res.json(suplenteResult);
      }
      
      return res.json({
        message: 'Sorteo completado',
        participante: null,
        stage: 'completado'
      });
    }

    res.json({
      participante: {
        numeroInscripcion: participante.numeroInscripcion,
        nombreCompleto: participante.nombreCompleto,
        sexo: participante.sexo,
        esGrupo: participante.esGrupo || false,
        grupo: participante.grupo || null
      },
      stage: stage,
      index: sorteoState.currentIndex,
      selectedCount: sorteoState.selectedParticipantes.length,
      suplentesCount: (sorteoState.suplentes?.varones?.length || 0) + (sorteoState.suplentes?.nenas?.length || 0)
    });

  } catch (error) {
    console.error('Error getting next participant:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Helper function to get next suplente
async function getNextSuplente() {
  try {
    // Check current suplentes counts
    const varonesSuplentes = sorteoState.suplentes?.varones?.length || 0;
    const nenasSuplentes = sorteoState.suplentes?.nenas?.length || 0;
    
    // Check if we've reached limits
    if (varonesSuplentes >= sorteoState.config.MAX_SUPLENTES_VARONES && nenasSuplentes >= sorteoState.config.MAX_SUPLENTES_NENAS) {
      return {
        message: 'Sorteo completado - todos los suplentes seleccionados',
        participante: null,
        stage: 'completado'
      };
    }
    
    // Get all participants that haven't been selected yet
    const allParticipants = [
      ...sorteoState.participantes.hermanosPrimaria,
      ...sorteoState.participantes.gruposHermanos.flat(),
      ...sorteoState.participantes.comunes
    ];
    
    const selectedNumbers = sorteoState.selectedParticipantes.map(p => p.numeroInscripcion);
    const suplentesNumbers = [
      ...(sorteoState.suplentes?.varones || []).map(p => p.numeroInscripcion),
      ...(sorteoState.suplentes?.nenas || []).map(p => p.numeroInscripcion)
    ];
    
    const availableParticipants = allParticipants.filter(p => 
      !selectedNumbers.includes(p.numeroInscripcion) && 
      !suplentesNumbers.includes(p.numeroInscripcion)
    );
    
    if (availableParticipants.length === 0) {
      return {
        message: 'Sorteo completado',
        participante: null,
        stage: 'completado'
      };
    }
    
    // Filter by gender limits
    let candidates = availableParticipants;
    
    // If we've reached the limit for one gender, only select from the other
    if (varonesSuplentes >= sorteoState.config.MAX_SUPLENTES_VARONES) {
      candidates = candidates.filter(p => p.sexo === 'F');
    } else if (nenasSuplentes >= sorteoState.config.MAX_SUPLENTES_NENAS) {
      candidates = candidates.filter(p => p.sexo === 'M');
    }

    if (candidates.length === 0) {
      return {
        message: 'Sorteo completado - no hay más candidatos disponibles',
        participante: null,
        stage: 'completado'
      };
    }
    
    // Randomly select a participant from available candidates
    const randomIndex = Math.floor(Math.random() * candidates.length);
    const participante = candidates[randomIndex];
    
    return {
      participante: {
        numeroInscripcion: participante.numeroInscripcion,
        nombreCompleto: participante.nombreCompleto,
        sexo: participante.sexo,
        esGrupo: participante.esGrupo || false,
        grupo: participante.grupo || null
      },
      stage: 'suplentes',
      index: sorteoState.currentIndex,
      selectedCount: sorteoState.selectedParticipantes.length,
      suplentesCount: varonesSuplentes + nenasSuplentes
    };
  } catch (error) {
    console.error('Error getting next suplente:', error);
    throw error;
  }
}


// Helper function to validate and add participant
function validateAndAddParticipant(participante, isPartOfGroup = false) {
  // Validate required fields
  if (!participante.numeroInscripcion || !participante.nombreCompleto || !participante.sexo) {
    return false;
  }
  
  // Check if already selected
  // For groups, check by numeroInscripcion + nombreCompleto (since siblings share numeroInscripcion)
  // For individuals, check only by numeroInscripcion
  const alreadySelected = sorteoState.selectedParticipantes.some(p => {
    if (isPartOfGroup) {
      // For siblings in a group, check both numero AND name
      return p.numeroInscripcion === participante.numeroInscripcion && 
             p.nombreCompleto === participante.nombreCompleto;
    } else {
      // For individuals, check only numero
      return p.numeroInscripcion === participante.numeroInscripcion;
    }
  });
  
  if (alreadySelected) {
    return false;
  }
  
  // Check if we're at the limit
  const totalSeleccionados = sorteoState.selectedParticipantes.length;
  if (totalSeleccionados >= sorteoState.config.MAX_SORTEADOS_PRINCIPALES) {
    return false;
  }

  // Check gender limits
  const varonesSeleccionados = sorteoState.selectedParticipantes.filter(p => p.sexo === 'M').length;
  const nenasSeleccionadas = sorteoState.selectedParticipantes.filter(p => p.sexo === 'F').length;

  if (participante.sexo === 'M' && varonesSeleccionados >= sorteoState.config.MAX_VARONES_PRINCIPALES) {
    return false;
  }

  if (participante.sexo === 'F' && nenasSeleccionadas >= sorteoState.config.MAX_NENAS_PRINCIPALES) {
    return false;
  }
  
  // All validations passed, add participant
          sorteoState.selectedParticipantes.push({
    ...participante,
            selectedAt: new Date()
          });
  
  return true;
}

// Confirm selection (single button flow)  
router.post('/confirm', async (req, res) => {
  try {
    // Siempre recargar el estado desde la base de datos antes de mutarlo
    // (ver comentario equivalente en GET /next).
    sorteoState = await loadSorteoState();

    if (!sorteoState || !sorteoState.isActive) {
      return res.status(400).json({ error: 'No hay sorteo activo' });
    }

    // For suplentes stage, use different logic
    if (sorteoState.currentStage === 'suplentes') {
      return await confirmSuplente(res);
    }

    // Get the participant that was shown (from request body if sent, or from last /next call)
    const { participante: participanteFromRequest } = req.body;
    
    let currentParticipante = participanteFromRequest;
    
    // If not provided in request, get from current stage/index
    if (!currentParticipante) {
      if (sorteoState.currentStage === 'hermanos_juntos') {
        const grupo = sorteoState.participantes.gruposHermanos[sorteoState.currentIndex];
        if (grupo) {
          currentParticipante = {
            ...grupo[0],
            esGrupo: true,
            grupo: grupo
          };
        }
      } else if (sorteoState.currentStage === 'hermanos_primaria') {
        currentParticipante = sorteoState.participantes.hermanosPrimaria[sorteoState.currentIndex];
      } else if (sorteoState.currentStage === 'comun') {
        // For comun stage, we now select randomly with balancing, so we need the participante from request
        return res.status(400).json({ error: 'Participante no especificado' });
      }
    }
    
    if (!currentParticipante) {
      return res.status(400).json({ error: 'Participante no válido' });
    }
    
    // Handle array (group) or single participant
    let addedCount = 0;
    
    if (Array.isArray(currentParticipante)) {
      // Group of siblings
      currentParticipante.forEach(hermano => {
        if (validateAndAddParticipant(hermano, true)) { // Pass true for isPartOfGroup
          addedCount++;
        }
      });
    } else if (currentParticipante.esGrupo && currentParticipante.grupo && Array.isArray(currentParticipante.grupo)) {
      // Group with esGrupo flag
      currentParticipante.grupo.forEach(hermano => {
        if (validateAndAddParticipant(hermano, true)) { // Pass true for isPartOfGroup
          addedCount++;
        }
      });
    } else {
      // Single participant
      if (validateAndAddParticipant(currentParticipante, false)) { // Pass false for isPartOfGroup
        addedCount = 1;
      }
    }

    // Move to next
    sorteoState.currentIndex++;

    // Save state after each confirmation
    await saveSorteoState(sorteoState);

    const totalSeleccionados = sorteoState.selectedParticipantes.length;
    const varonesSeleccionados = sorteoState.selectedParticipantes.filter(p => p.sexo === 'M').length;
    const nenasSeleccionadas = sorteoState.selectedParticipantes.filter(p => p.sexo === 'F').length;

    res.json({
      message: addedCount > 0 ? 'Participante seleccionado correctamente' : 'Participante ya estaba seleccionado',
      selectedCount: totalSeleccionados,
      currentIndex: sorteoState.currentIndex,
      stage: sorteoState.currentStage,
      esSuplente: false,
      genderBalance: {
        varones: varonesSeleccionados,
        nenas: nenasSeleccionadas
      }
    });

  } catch (error) {
    console.error('Error confirming selection:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Helper function to confirm suplente selection
async function confirmSuplente(res) {
  try {
    // Get all participants that haven't been selected yet
    const allParticipants = [
      ...sorteoState.participantes.hermanosPrimaria,
      ...sorteoState.participantes.gruposHermanos.flat(),
      ...sorteoState.participantes.comunes
    ];
    
    const selectedNumbers = sorteoState.selectedParticipantes.map(p => p.numeroInscripcion);
    const suplentesNumbers = [
      ...(sorteoState.suplentes?.varones || []).map(p => p.numeroInscripcion),
      ...(sorteoState.suplentes?.nenas || []).map(p => p.numeroInscripcion)
    ];
    
    const availableParticipants = allParticipants.filter(p => 
      !selectedNumbers.includes(p.numeroInscripcion) && 
      !suplentesNumbers.includes(p.numeroInscripcion)
    );
    
    if (availableParticipants.length === 0) {
      return res.json({
        message: 'Sorteo completado',
        selectedCount: sorteoState.selectedParticipantes.length,
        suplentesCount: (sorteoState.suplentes?.varones?.length || 0) + (sorteoState.suplentes?.nenas?.length || 0)
      });
    }
    
    // Check current suplentes counts
    const varonesSuplentes = (sorteoState.suplentes?.varones?.length || 0);
    const nenasSuplentes = (sorteoState.suplentes?.nenas?.length || 0);
    
    // Filter by gender limits BEFORE selecting
    let candidates = availableParticipants;
    
    // If we've reached the limit for one gender, only select from the other
    if (varonesSuplentes >= sorteoState.config.MAX_SUPLENTES_VARONES) {
      candidates = candidates.filter(p => p.sexo === 'F');
    } else if (nenasSuplentes >= sorteoState.config.MAX_SUPLENTES_NENAS) {
      candidates = candidates.filter(p => p.sexo === 'M');
    }

    if (candidates.length === 0) {
      return res.json({
        message: 'Sorteo completado - no hay más candidatos disponibles',
        selectedCount: sorteoState.selectedParticipantes.length,
        suplentesCount: varonesSuplentes + nenasSuplentes
      });
    }
    
    // Randomly select a participant from filtered candidates
    const randomIndex = Math.floor(Math.random() * candidates.length);
    const participante = candidates[randomIndex];
    
    // Add to suplentes based on gender
    if (!sorteoState.suplentes) {
      sorteoState.suplentes = { varones: [], nenas: [] };
    }
    
    const suplenteData = {
      ...participante,
      selectedAt: new Date()
    };
    
    // Add to appropriate gender list
    if (participante.sexo === 'M') {
      sorteoState.suplentes.varones.push(suplenteData);
    } else {
      sorteoState.suplentes.nenas.push(suplenteData);
    }
    
    // Save state
    await saveSorteoState(sorteoState);
    
    return res.json({
      message: 'Suplente seleccionado correctamente',
      selectedCount: sorteoState.selectedParticipantes.length,
      suplentesCount: (sorteoState.suplentes?.varones?.length || 0) + (sorteoState.suplentes?.nenas?.length || 0),
      stage: 'suplentes',
      esSuplente: true,
      suplentesData: {
        varones: sorteoState.suplentes?.varones || [],
        nenas: sorteoState.suplentes?.nenas || []
      }
    });
    
  } catch (error) {
    console.error('Error confirming suplente:', error);
    throw error;
  }
}

// Get sorteo status
router.get('/status', async (req, res) => {
  try {
    // Load current state from database
    if (!sorteoState) {
      sorteoState = await loadSorteoState();
    }
    
    if (!sorteoState) {
      return res.json({
        isActive: false,
        currentStage: null,
        currentIndex: 0,
        selectedCount: 0
      });
    }
    
    res.json({
      isActive: sorteoState.isActive,
      currentStage: sorteoState.currentStage,
      currentIndex: sorteoState.currentIndex,
      selectedCount: sorteoState.selectedParticipantes ? sorteoState.selectedParticipantes.length : 0
    });

  } catch (error) {
    console.error('Error getting sorteo status:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get all selected participants with correct suplente status
router.get('/participants', async (req, res) => {
  try {
    // Load current state from database
    if (!sorteoState) {
      sorteoState = await loadSorteoState();
    }
    
    if (!sorteoState) {
      return res.json({
        participantes: [],
        suplentes: { varones: [], nenas: [] }
      });
    }
    
    // Combine principales and suplentes
    const principales = sorteoState.selectedParticipantes.map(p => ({
      ...p,
      esSuplente: false,
      nombreCompleto: p.nombreCompleto || `${p.nombre1 || ''} ${p.apellido1 || ''}`.trim()
    }));
    
    const suplentesVarones = (sorteoState.suplentes?.varones || []).map(p => ({
      ...p,
      esSuplente: true,
      nombreCompleto: p.nombreCompleto || `${p.nombre1 || ''} ${p.apellido1 || ''}`.trim()
    }));
    
    const suplentesNenas = (sorteoState.suplentes?.nenas || []).map(p => ({
      ...p,
      esSuplente: true,
      nombreCompleto: p.nombreCompleto || `${p.nombre1 || ''} ${p.apellido1 || ''}`.trim()
    }));
    
    const todosParticipantes = [...principales, ...suplentesVarones, ...suplentesNenas];
    
    res.json({
      participantes: todosParticipantes,
      principales: principales,
      suplentes: {
        varones: suplentesVarones,
        nenas: suplentesNenas
      },
      totales: {
        principales: principales.length,
        suplentes: suplentesVarones.length + suplentesNenas.length,
        total: todosParticipantes.length
      }
    });

  } catch (error) {
    console.error('Error getting participants:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// End sorteo
router.post('/end', async (req, res) => {
  try {
    // Load current state from database
    if (!sorteoState) {
      sorteoState = await loadSorteoState();
    }
    
    if (!sorteoState || !sorteoState.isActive) {
      return res.status(400).json({ error: 'No hay sorteo activo' });
    }

    const resultados = {
      selected: sorteoState.selectedParticipantes,
      suplentes: sorteoState.suplentes || { varones: [], nenas: [] },
      total: sorteoState.selectedParticipantes.length,
      totalSuplentes: (sorteoState.suplentes?.varones?.length || 0) + (sorteoState.suplentes?.nenas?.length || 0),
      endedAt: new Date(),
      startedAt: sorteoState.startedAt || new Date()
    };


    // Save results to history in database
    const sorteoEntry = {
      sorteoId: `sorteo_${Date.now()}`,
      startedAt: sorteoState.startedAt || new Date(),
      endedAt: new Date(),
      totalParticipants: sorteoState.selectedParticipantes.length,
      selectedParticipants: sorteoState.selectedParticipantes
        .filter(p => p.numeroInscripcion && p.nombreCompleto && p.sexo)
        .map(p => ({
          numeroInscripcion: p.numeroInscripcion,
          nombreCompleto: p.nombreCompleto,
          sexo: p.sexo,
          selectedAt: p.selectedAt
        })),
      statistics: {
        hermanosPrimaria: sorteoState.participantes?.hermanosPrimaria?.length || 0,
        gruposHermanos: sorteoState.participantes?.gruposHermanos?.length || 0,
        comunes: sorteoState.participantes?.comunes?.length || 0
      }
    };

    await saveSorteoToHistory(sorteoEntry);

    // Reset sorteo state
    sorteoState = {
      isActive: false,
      currentStage: null,
      currentIndex: 0,
      participantes: [],
      selectedParticipantes: [],
    };

    // Save reset state
    await saveSorteoState(sorteoState);

    res.json({
      message: 'Sorteo finalizado',
      resultados: resultados,
      historyId: sorteoEntry.sorteoId
    });

  } catch (error) {
    console.error('Error ending sorteo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get sorteo history
router.get('/history', async (req, res) => {
  try {
    const history = await loadSorteoHistory();
    
    res.json({
      success: true,
      history: history,
      total: history.length
    });

  } catch (error) {
    console.error('Error getting sorteo history:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Get specific sorteo from history
router.get('/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const sorteo = await SorteoHistory.findOne({ sorteoId: id });
    
    if (!sorteo) {
      return res.status(404).json({ error: 'Sorteo no encontrado en el historial' });
    }

    res.json({
      success: true,
      sorteo: sorteo.toSafeObject()
    });

  } catch (error) {
    console.error('Error getting sorteo from history:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Reset sorteo (emergency endpoint)
router.post('/reset', async (req, res) => {
  try {
    // Reset sorteo state
    sorteoState = {
      isActive: false,
      currentStage: null,
      currentIndex: 0,
      participantes: [],
      selectedParticipantes: [],
    };

    // Save reset state
    await saveSorteoState(sorteoState);

    res.json({
      message: 'Sorteo reseteado correctamente',
      state: sorteoState
    });

  } catch (error) {
    console.error('Error resetting sorteo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

export default router;
