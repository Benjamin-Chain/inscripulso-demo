import dayjs from 'dayjs';

// Campos obligatorios mínimos para considerar una inscripción como "finalizada"
// Incluye TODOS los campos excepto los de la card 9 (hermanos que se inscriben).
// La card 10 (hermanos en el centro) es obligatoria y se valida con validateHermanosCentro.
const requiredFields = {
  // Datos personales (Card 1)
  nombre1: 'Primer Nombre',
  apellido1: 'Primer Apellido', 
  fechaNacimiento: 'Fecha de nacimiento',
  sexo: 'Sexo',
  ci: 'Cédula de Identidad',
  
  // Domicilio y contacto (Card 2)
  domicilio: 'Domicilio',
  barrio: 'Barrio',
  zonaTolerancia: '¿Está en zona de tolerancia?',
  cel1: 'Celular 1 (del adulto referente)',
  inscriptor: 'Persona que inscribe',
  parentesco: 'Parentesco del inscriptor',
  
  // Trayectoria educativa (Card 3) - repitio es opcional (tiene valor por defecto)
  escuelaAnioActual: 'Educación Inicial 2024',
  escuelaAnioActualExtendido: 'Centro de tiempo completo/extendido',
  ultimoCentro: 'Último centro de estudios',
  escuelaP: 'Tipo de centro (público/privado)',
  necesidadesEducativas: '¿El niño/a tiene alguna necesidad educativa especial?',
  
  // Composición del hogar (Card 4)
  monoparental: '¿Monoparental?',
  menores: 'Cantidad total de menores de edad',
  totalIntegrantesHogar: 'Total de integrantes del hogar',
  
  // Ingresos (Card 5)
  ingresosAclarar: 'Ingresos mensuales del hogar',
  
  // Vivienda, trabajo y bienes (Card 6)
  trabajo: 'Tipo de trabajo de la persona a cargo',
  vivienda: 'Tipo de vivienda',
  vehiculo: 'Tipo de vehículo',
  
  // Nivel educativo (Card 7) - NOTE: These are conditionally required, validated separately
  
  // Motivaciones y expectativas (Card 8)
  razonElegirInstitucion: 'Razón para elegir la institución'
  
  // NOTE: 'funcionario' is auto-filled with current user's username, not required as user input
};

// Card 10 (Hermanos en el centro): obligatoria. Hay que responder Sí/No y, si es
// Sí, cargar al menos un hermano con todos sus datos.
export const validateHermanosCentro = (form) => {
  const missing = [];
  if (typeof form.tieneHermanosPrimaria !== 'boolean') {
    missing.push('Hermanos en el centro: indicar Sí o No');
  } else if (form.tieneHermanosPrimaria === true) {
    const hermanos = Array.isArray(form.hermanosPrimaria) ? form.hermanosPrimaria : [];
    if (hermanos.length === 0) {
      missing.push('Hermanos en el centro: agregar al menos un hermano');
    }
    hermanos.forEach((h, i) => {
      const faltan = [];
      if (!h?.nombre || !h.nombre.trim()) faltan.push('nombre');
      if (!h?.nivel) faltan.push('nivel');
      if (!h?.grupo || !h.grupo.trim()) faltan.push('grupo');
      if (!h?.ingreso) faltan.push('forma de ingreso');
      if (faltan.length > 0) {
        missing.push(`Hermano ${i + 1} en el centro: ${faltan.join(', ')}`);
      }
    });
  }
  return missing;
};

// Valida que el año de un vehículo no sea posterior al año actual. Un valor
// vacío o no numérico es válido acá: que sea obligatorio lo resuelve validateSection.
export const validateAnioVehiculo = (anio, etiqueta, now = new Date()) => {
  const texto = String(anio ?? '').trim();
  if (!/^\d+$/.test(texto)) return { isValid: true, message: '' };

  const anioActual = now.getFullYear();
  if (parseInt(texto, 10) > anioActual) {
    return { isValid: false, message: `${etiqueta}: el año no puede ser posterior a ${anioActual}` };
  }
  return { isValid: true, message: '' };
};

// Los ingresos del hogar deben ser solo dígitos ("35000"): un "35.000" lo lee
// como 35 el cálculo del estrato (misma regla que el backend, utils/ingresos.js).
// Un valor vacío es válido acá: que sea obligatorio lo resuelve validateSection.
export const validateIngresosHogar = (valor) => {
  const texto = String(valor ?? '').trim();
  if (texto === '' || /^\d+$/.test(texto)) return { isValid: true, message: '' };
  return {
    isValid: false,
    message: 'Ingresos mensuales del hogar: ingresá solo números, sin puntos, comas ni otros símbolos (ej: 35000)'
  };
};

// Mensajes de error de los años de los vehículos declarados (auto y/o moto)
export const validateAniosVehiculos = (form, now) => {
  const errores = [];
  if (form.vehiculo === 'auto' || form.vehiculo === 'autoymoto') {
    const v = validateAnioVehiculo(form.anioAuto, 'Año del auto/camioneta', now);
    if (!v.isValid) errores.push(v.message);
  }
  if (form.vehiculo === 'moto' || form.vehiculo === 'autoymoto') {
    const v = validateAnioVehiculo(form.anioMoto, 'Año de la moto', now);
    if (!v.isValid) errores.push(v.message);
  }
  return errores;
};

// Función para validar si una inscripción está completa
export const isInscripcionCompleta = (form) => {
  const missingFields = [];
  
  for (const [field, description] of Object.entries(requiredFields)) {
    const value = form[field];
    
    // Special validation for zonaTolerancia: not required if fueraDeZonaAutorizado is true
    if (field === 'zonaTolerancia' && form.fueraDeZonaAutorizado === true) {
      continue; // Skip validation for this field
    }
    
    // Special validation for array fields
    if (field === 'razonElegirInstitucion') {
      if (!value || !Array.isArray(value) || value.length === 0) {
        missingFields.push(description);
      }
    } else if (field === 'totalIntegrantesHogar' || field === 'menores') {
      // Para campos numéricos, considerar válido si es un número >= 0 (incluyendo 0)
      if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
        missingFields.push(description);
      }
    } else if (field === 'ultimoCentro') {
      // Special validation for ultimoCentro: cannot be "Seleccione" or empty
      if (!value || value === '' || value === 'Seleccione' || (typeof value === 'string' && value.trim() === '')) {
        missingFields.push(description);
      }
    } else {
      // Para otros campos, considerar vacío si es null, undefined, string vacío
      if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
        missingFields.push(description);
      }
    }
  }
  
  // Special validation for ultimoCentro = "Otro centro"
  if (form.ultimoCentro === 'Otro centro') {
    const centroOtroAclarar = form.centroOtroAclarar;
    if (!centroOtroAclarar || centroOtroAclarar === '' || (typeof centroOtroAclarar === 'string' && centroOtroAclarar.trim() === '')) {
      missingFields.push('Aclaración de "Otro centro"');
    }
  }
  
  // Special validation for Card 7 (Nivel educativo)
  // At least one education level must be filled (mother, father, or other responsible)
  const hasOtroResponsable = form.otroResponsable && form.otroResponsable.trim() !== '';
  const hasMadreNivel = form.nivelEducativoMadre && form.nivelEducativoMadre !== '';
  const hasPadreNivel = form.nivelEducativoPadre && form.nivelEducativoPadre !== '';
  const hasOtroNivel = form.otroResponsableNivel && form.otroResponsableNivel !== '';
  
  if (hasOtroResponsable) {
    // If there's another responsible person, their education level is required
    if (!hasOtroNivel) {
      missingFields.push('Nivel educativo del otro responsable');
    }
  } else {
    // If there's no other responsible, at least one parent's education level is required
    if (!hasMadreNivel && !hasPadreNivel) {
      missingFields.push('Nivel educativo (al menos uno: madre o padre)');
    }
  }
  
  // Card 10 (Hermanos en el centro) obligatoria
  missingFields.push(...validateHermanosCentro(form));

  // Ingresos del hogar: solo números, sin puntos
  const ingresos = validateIngresosHogar(form.ingresosAclarar);
  if (!ingresos.isValid) missingFields.push(ingresos.message);

  // Año de los vehículos no puede ser posterior al actual
  missingFields.push(...validateAniosVehiculos(form));

  // Calculate total required fields (including conditional ones)
  const baseRequiredCount = Object.keys(requiredFields).length;
  const conditionalRequiredCount = 2; // nivel educativo + hermanos en el centro
  const totalRequired = baseRequiredCount + conditionalRequiredCount;
  const completed = totalRequired - missingFields.length;
  
  return {
    isComplete: missingFields.length === 0,
    missingFields,
    completionPercentage: Math.max(0, Math.round((completed / totalRequired) * 100))
  };
};

// Función para obtener el estado que debería tener una inscripción
export const getEstadoFromForm = (form) => {
  const { isComplete } = isInscripcionCompleta(form);
  return isComplete ? 'finalizado' : 'pendiente';
};

// Función para validar campos por sección
export const validateSection = (sectionKey, form) => {
  const sectionFields = {
    card1: ['nombre1', 'apellido1', 'fechaNacimiento', 'sexo', 'ci'],
    card2: ['domicilio', 'barrio', 'zonaTolerancia', 'cel1', 'inscriptor', 'parentesco'],
    card3: ['escuelaAnioActual', 'escuelaAnioActualExtendido', 'ultimoCentro', 'escuelaP', 'necesidadesEducativas'],
    card4: ['menores', 'totalIntegrantesHogar', 'monoparental'], // monoparental is manual select
    card5: ['ingresosAclarar'],
    card6: ['trabajo', 'vivienda', 'vehiculo'],
    card7: [], // Validated separately below
    card8: ['razonElegirInstitucion'], // Only "Razón para elegir la institución" is required
    card10: [], // Validated separately (validateHermanosCentro)
    card11: [] // funcionario is auto-filled, no required fields for user input
  };
  
  // Special validation for card3: if a center checkbox is selected, its start/end dates are required
  const card3ConditionalFields = [];
  if (form.caif === true) {
    card3ConditionalFields.push({ field: 'caifInicio', label: 'Centro CAIF - Año de inicio' });
    card3ConditionalFields.push({ field: 'caifFin', label: 'Centro CAIF - Año de fin' });
  }
  if (form.clubNinos === true) {
    card3ConditionalFields.push({ field: 'clubNinosInicio', label: 'Club de niños - Año de inicio' });
    card3ConditionalFields.push({ field: 'clubNinosFin', label: 'Club de niños - Año de fin' });
  }
  if (form.clubDeportivo === true) {
    card3ConditionalFields.push({ field: 'clubDeportivoInicio', label: 'Club deportivo - Año de inicio' });
    card3ConditionalFields.push({ field: 'clubDeportivoFin', label: 'Club deportivo - Año de fin' });
  }
  if (form.centroEducativoRecreativo === true) {
    card3ConditionalFields.push({ field: 'centroEducativoRecreativoInicio', label: 'Centro educativo recreativo - Año de inicio' });
    card3ConditionalFields.push({ field: 'centroEducativoRecreativoFin', label: 'Centro educativo recreativo - Año de fin' });
  }
  // If special needs is YES, the clarification field is required
  if (form.necesidadesEducativas === 'SI') {
    card3ConditionalFields.push({ field: 'necesidadesEducativasAclarar', label: 'Especificación de necesidad educativa especial' });
  }
  // If "Otro centro" is selected, the clarification field is required
  if (form.ultimoCentro === 'Otro centro') {
    card3ConditionalFields.push({ field: 'centroOtroAclarar', label: 'Aclaración de "Otro centro"' });
  }
  
  const fields = sectionFields[sectionKey] || [];
  const missingInSection = [];
  
  fields.forEach(field => {
    // Special validation for zonaTolerancia: not required if fueraDeZonaAutorizado is true
    if (field === 'zonaTolerancia' && form.fueraDeZonaAutorizado === true) {
      return; // Skip validation for this field
    }
    
    // Special validation for razonElegirInstitucion (array field)
    if (field === 'razonElegirInstitucion') {
      const value = form[field];
      if (!value || !Array.isArray(value) || value.length === 0) {
        missingInSection.push('Razón para elegir la institución (al menos una opción)');
      }
    } else if (requiredFields[field]) {
      const value = form[field];
      // Apply same logic as isInscripcionCompleta
      if (field === 'totalIntegrantesHogar' || field === 'menores') {
        if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
          missingInSection.push(requiredFields[field]);
        }
      } else if (field === 'ultimoCentro') {
        // Special validation for ultimoCentro: cannot be "Seleccione" or empty
        if (!value || value === '' || value === 'Seleccione' || (typeof value === 'string' && value.trim() === '')) {
          missingInSection.push(requiredFields[field]);
        }
      } else {
        if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
          missingInSection.push(requiredFields[field]);
        }
      }
    }
  });
  
  // Add conditional fields for card3 (center start/end dates)
  if (sectionKey === 'card3') {
    card3ConditionalFields.forEach(({ field, label }) => {
      const value = form[field];
      if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
        missingInSection.push(label);
      }
    });
  }
  
  // Card 10 (Hermanos en el centro) es obligatoria
  if (sectionKey === 'card10') {
    missingInSection.push(...validateHermanosCentro(form));
  }

  // Card 5: los ingresos del hogar son solo números, sin puntos
  if (sectionKey === 'card5') {
    const ingresos = validateIngresosHogar(form.ingresosAclarar);
    if (!ingresos.isValid) missingInSection.push(ingresos.message);
  }

  // Card 6: el año de los vehículos no puede ser posterior al actual
  if (sectionKey === 'card6') {
    missingInSection.push(...validateAniosVehiculos(form));
  }

  // Special validation for card7 (Nivel educativo)
  if (sectionKey === 'card7') {
    const hasOtroResponsable = form.otroResponsable && form.otroResponsable.trim() !== '';
    const hasMadreNivel = form.nivelEducativoMadre && form.nivelEducativoMadre !== '';
    const hasPadreNivel = form.nivelEducativoPadre && form.nivelEducativoPadre !== '';
    const hasOtroNivel = form.otroResponsableNivel && form.otroResponsableNivel !== '';
    
    if (hasOtroResponsable) {
      // If there's another responsible person, their education level is required
      if (!hasOtroNivel) {
        missingInSection.push('Nivel educativo del otro responsable');
      }
    } else {
      // If there's no other responsible, at least one parent's education level is required
      if (!hasMadreNivel && !hasPadreNivel) {
        missingInSection.push('Nivel educativo (al menos uno: madre o padre)');
      }
    }
  }
  
  return {
    isValid: missingInSection.length === 0,
    missingFields: missingInSection,
    completionPercentage: fields.length > 0 ? Math.round(((fields.length - missingInSection.length) / fields.length) * 100) : (missingInSection.length === 0 ? 100 : 0)
  };
};

// Rango de años de nacimiento permitido según la edad mínima/máxima
// configurada en el panel de Admin. edadMaxima fija el año más viejo
// (1 de enero) y edadMinima el más joven (31 de diciembre).
export const getRangoAnioNacimiento = (edadConfig, now = new Date()) => {
  const anioActual = now.getFullYear();
  return {
    desde: anioActual - edadConfig.edadMaxima,
    hasta: anioActual - edadConfig.edadMinima
  };
};

// Valida que la fecha de nacimiento (YYYY-MM-DD) caiga dentro del rango de
// edad reglamentario. Una inscripción condicional excluyente por edad
// autorizada por un administrador (autorizado) se salta el rango. Un valor
// vacío es válido acá: que sea obligatorio lo resuelve validateSection.
export const validateFechaNacimiento = (fechaNacimiento, edadConfig, { autorizado = false, now } = {}) => {
  if (!fechaNacimiento || autorizado) return { isValid: true, message: '' };

  const fecha = dayjs(fechaNacimiento);
  if (!fecha.isValid()) {
    return { isValid: false, message: 'La fecha de nacimiento no es válida' };
  }

  const { desde, hasta } = getRangoAnioNacimiento(edadConfig, now);
  if (fecha.year() < desde || fecha.year() > hasta) {
    return {
      isValid: false,
      message: `El año de nacimiento debe estar entre ${desde} y ${hasta}`
    };
  }

  return { isValid: true, message: '' };
};

// Función para validar que el año de inicio sea menor o igual al año de fin
export const validateYearRange = (inicio, fin, centerName) => {
  // If either is empty, let the required field validation handle it
  if (!inicio || !fin || inicio === '' || fin === '') {
    return { isValid: true, message: '' };
  }
  
  const inicioYear = parseInt(inicio, 10);
  const finYear = parseInt(fin, 10);
  
  if (inicioYear > finYear) {
    return { 
      isValid: false, 
      message: `${centerName}: El año de inicio (${inicio}) no puede ser posterior al año de fin (${fin})` 
    };
  }
  
  return { isValid: true, message: '' };
};

// Función para validar todas las fechas de trayectoria educativa
export const validateTrayectoriaEducativaYears = (form) => {
  const errors = [];
  
  if (form.caif === true) {
    const validation = validateYearRange(form.caifInicio, form.caifFin, 'Centro CAIF');
    if (!validation.isValid) {
      errors.push(validation.message);
    }
  }
  
  if (form.clubNinos === true) {
    const validation = validateYearRange(form.clubNinosInicio, form.clubNinosFin, 'Club de niños');
    if (!validation.isValid) {
      errors.push(validation.message);
    }
  }
  
  if (form.clubDeportivo === true) {
    const validation = validateYearRange(form.clubDeportivoInicio, form.clubDeportivoFin, 'Club deportivo');
    if (!validation.isValid) {
      errors.push(validation.message);
    }
  }
  
  if (form.centroEducativoRecreativo === true) {
    const validation = validateYearRange(form.centroEducativoRecreativoInicio, form.centroEducativoRecreativoFin, 'Otro centro Educativo Recreativo');
    if (!validation.isValid) {
      errors.push(validation.message);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Función para validar cédulas (7 dígitos + 1 dígito verificador)
// Los primeros 7 dígitos deben ser mayor a 6.000.000
export const validateCedulaFormat = (ci) => {
  if (!ci) return { isValid: true, message: '' };
  
  // Remove dots and hyphens for validation
  const cleanCi = ci.replace(/[.-]/g, '');
  
  // Check if it's exactly 8 digits
  if (!/^\d{8}$/.test(cleanCi)) {
    return { isValid: false, message: 'La cédula debe tener exactamente 8 dígitos (7 + verificador)' };
  }
  
  // Get the first 7 digits (without the verification digit)
  const ciWithoutVerifier = cleanCi.substring(0, 7);
  const ciNumber = parseInt(ciWithoutVerifier, 10);
  
  // Check if the number (without verifier) is greater than 6 million
  if (ciNumber < 6000000) {
    return { isValid: false, message: 'La cédula debe ser mayor a 6.000.000' };
  }
  
  return { isValid: true, message: '' };
}; 

// Formatea la cédula mientras se escribe: solo dígitos (máx. 8) y guión
// automático antes del verificador. Si el usuario está borrando no se
// agrega el guión, para poder eliminarlo.
export const formatCi = (value, isDeleting) => {
  const limitedValue = (value || '').replace(/\D/g, '').substring(0, 8);

  if (limitedValue.length === 8) {
    return limitedValue.substring(0, 7) + '-' + limitedValue.substring(7, 8);
  }

  if (limitedValue.length === 7 && !isDeleting) {
    return limitedValue + '-';
  }

  return limitedValue;
};
