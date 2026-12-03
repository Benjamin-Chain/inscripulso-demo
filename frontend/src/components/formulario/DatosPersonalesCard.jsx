import React, { useState } from 'react';
import FormCard from './FormCard';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import styles from './DatosPersonalesCard.module.css';
import { storageService } from '../../services/storageService';
import { validateCedulaFormat, formatCi, validateFechaNacimiento, getRangoAnioNacimiento } from '../../utils/validationUtils';
import { useAuth } from '../../contexts/AuthContext';

const DatosPersonalesCard = ({ form, handleChange, handleCheckbox, expanded, onExpand, onNextSection, currentCardKey, nextCardKey, edadConfig, soloLectura = false }) => {
  const [ciValidation, setCiValidation] = useState({ isValid: true, message: '' });
  const [isValidating, setIsValidating] = useState(false);
  const { user } = useAuth();

  // Rango de edad permitido, configurable desde el panel de Admin (se lee en
  // Formulario, que también lo usa para bloquear el avance de sección).
  const rangoAnios = getRangoAnioNacimiento(edadConfig);
  const minDate = dayjs(`${rangoAnios.desde}-01-01`);
  const maxDate = dayjs(`${rangoAnios.hasta}-12-31`);
  // Inscripción condicional excluyente por edad: un administrador puede
  // autorizar una fecha de nacimiento fuera del rango reglamentario
  // (ver FAQ de /consultas: "hablar con la coordinación"). Mientras esté
  // autorizada, se levanta el límite del selector de fecha. La autorización
  // la marca el admin pero rige para quien edite la inscripción después.
  const isAdmin = user?.role === 'administrador';
  const edadAutorizada = form.condicionalEdadAutorizado === true;
  const datePickerMinDate = edadAutorizada ? undefined : minDate;
  const datePickerMaxDate = edadAutorizada ? undefined : maxDate;
  const fechaValidation = validateFechaNacimiento(form.fechaNacimiento, edadConfig, { autorizado: edadAutorizada });

  const handleDateChange = (date) => {
    
    if (date && date.isValid()) {
      const dateValue = date.format('YYYY-MM-DD');
      
      handleChange({ 
        target: { 
          name: 'fechaNacimiento', 
          value: dateValue 
        } 
      });
    } else {
      handleChange({ 
        target: { 
          name: 'fechaNacimiento', 
          value: '' 
        } 
      });
    }
  };

  // Validate CI format using utility function
  const validateCiFormat = (ci) => {
    return validateCedulaFormat(ci);
  };

  // Check if CI already exists in the database
  const checkCiDuplicate = async (ci) => {
    if (!ci || ci.trim() === '') return { isValid: true, message: '' };
    
    try {
      const inscriptos = await storageService.getAllInscriptos();
      const cleanCi = ci.replace(/[.-]/g, '');
      
      // Check if CI exists in another inscripto (exclude current one if editing)
      const duplicate = inscriptos.find(inscripto => {
        const existingCi = inscripto.ci ? inscripto.ci.replace(/[.-]/g, '') : '';
        return existingCi === cleanCi && inscripto.id !== form.id;
      });
      
      if (duplicate) {
        return { 
          isValid: false, 
          message: `Esta cédula ya está registrada (${duplicate.nombre1} ${duplicate.apellido1})` 
        };
      }
      
      return { isValid: true, message: '' };
    } catch (error) {
      console.error('Error checking CI duplicate:', error);
      return { isValid: true, message: '' }; // Allow to continue if there's an error
    }
  };

  // Handle CI input change with validation and smart auto-formatting
  const handleCiChange = async (e) => {
    const { value } = e.target;
    const previousValue = form.ci || '';
    
    // Detect if user is deleting (also covers deleting the hyphen itself)
    const isDeleting = value.length < previousValue.length;
    
    // Format the CI with smart hyphen insertion
    const formattedValue = formatCi(value, isDeleting);
    
    // Update form with formatted value
    handleChange({ target: { name: 'ci', value: formattedValue } });
    
    // Reset validation state
    setCiValidation({ isValid: true, message: '' });
    
    // Validate format
    const formatValidation = validateCiFormat(formattedValue);
    if (!formatValidation.isValid) {
      setCiValidation(formatValidation);
      return;
    }
    
    // Check for duplicates if format is valid and CI is complete
    if (formattedValue && formattedValue.replace(/[.-]/g, '').length === 8) {
      setIsValidating(true);
      const duplicateValidation = await checkCiDuplicate(formattedValue);
      setCiValidation(duplicateValidation);
      setIsValidating(false);
    }
  };

  // Handle next section with CI validation
  const handleNextSectionWithValidation = async () => {
    // Solo lectura: se navega entre secciones sin validar nada
    if (soloLectura) {
      onNextSection(currentCardKey, nextCardKey);
      return;
    }

    if (!form.ci || form.ci.trim() === '') {
      setCiValidation({ isValid: false, message: 'La cédula es obligatoria' });
      return;
    }
    
    setIsValidating(true);
    
    // Validate format
    const formatValidation = validateCiFormat(form.ci);
    if (!formatValidation.isValid) {
      setCiValidation(formatValidation);
      setIsValidating(false);
      return;
    }
    
    // Check for duplicates
    const duplicateValidation = await checkCiDuplicate(form.ci);
    if (!duplicateValidation.isValid) {
      setCiValidation(duplicateValidation);
      setIsValidating(false);
      return;
    }
    
    setIsValidating(false);
    setCiValidation({ isValid: true, message: '' });
    
    // Proceed to next section if validation passes
    onNextSection(currentCardKey, nextCardKey);
  };

  const selectedDate = React.useMemo(() => {
    
    if (form.fechaNacimiento) {
      try {
        const date = dayjs(form.fechaNacimiento);
        return date.isValid() ? date : null;
      } catch (error) {
        console.error('Error creating date:', error);
        return null;
      }
    }
    return null;
  }, [form.fechaNacimiento]);

  return (
    <FormCard 
      title="1. Datos Personales del Estudiante" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      {/* Compact grid layout */}
      <div className={styles.compactGrid}>
        {/* Row 1: Names */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            Primer Nombre
          </label>
          <input 
            name="nombre1" 
            value={form.nombre1} 
            onChange={handleChange} 
            required 
            className={styles.fieldInput}
          />
        </div>
        
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>
            Segundo Nombre
          </label>
          <input
            name="nombre2"
            value={form.nombre2}
            onChange={handleChange}
            className={styles.fieldInput}
          />
        </div>

        {/* Row 2: Last names */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            Primer Apellido
          </label>
          <input 
            name="apellido1" 
            value={form.apellido1} 
            onChange={handleChange} 
            required
            className={styles.fieldInput}
          />
        </div>
        
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>
            Segundo Apellido
          </label>
          <input
            name="apellido2"
            value={form.apellido2}
            onChange={handleChange}
            className={styles.fieldInput}
          />
        </div>

        {/* Row 3: Birth date and sex */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            Fecha de Nacimiento
          </label>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="DD/MM/AAAA"
              value={selectedDate}
              onChange={handleDateChange}
              minDate={datePickerMinDate}
              maxDate={datePickerMaxDate}
              format="DD/MM/YYYY"
              slotProps={{
                textField: {
                  required: true,
                  fullWidth: true,
                  placeholder: "DD/MM/AAAA",
                  size: "small",
                  // El selector ya marca el error en rojo por minDate/maxDate;
                  // acá solo se explica cuál es el rango válido.
                  ...(!fechaValidation.isValid && { helperText: fechaValidation.message })
                }
              }}
              views={['year', 'month', 'day']}
              openTo="year"
            />
          </LocalizationProvider>
        </div>

        {/* Admin-only field: inscripción condicional excluyente por edad */}
        {isAdmin && (
          <div className={styles.fieldContainer}>
            <label className={styles.fieldLabel}>
              <span style={{ color: '#dc3545', fontWeight: 'bold' }}>🔒 ADMIN:</span> Condicional excluyente por edad
            </label>
            <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
              <label>
                <input
                  type="radio"
                  name="condicionalEdadAutorizado"
                  checked={form.condicionalEdadAutorizado === true}
                  onChange={() => handleCheckbox({ target: { name: 'condicionalEdadAutorizado', checked: true } })}
                /> Sí
              </label>
              <label>
                <input
                  type="radio"
                  name="condicionalEdadAutorizado"
                  checked={form.condicionalEdadAutorizado === false}
                  onChange={() => handleCheckbox({ target: { name: 'condicionalEdadAutorizado', checked: false } })}
                /> No
              </label>
            </div>
            {form.condicionalEdadAutorizado && (
              <div style={{
                marginTop: '8px',
                padding: '8px',
                backgroundColor: '#d1ecf1',
                border: '1px solid #bee5eb',
                borderRadius: '4px',
                fontSize: '0.9em',
                color: '#0c5460'
              }}>
                ✅ <strong>Autorización especial:</strong> Esta inscripción está autorizada fuera de la edad reglamentaria
              </div>
            )}
          </div>
        )}

        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            Sexo
          </label>
          <select 
            name="sexo" 
            value={form.sexo} 
            onChange={handleChange} 
            required
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
            <option value="Otro">Otro</option>
          </select>
        </div>

        {/* Row 4: ID with validation */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            Cédula de Identidad
          </label>
          <input 
            name="ci" 
            value={form.ci} 
            onChange={handleCiChange} 
            placeholder="X.XXX.XXX-X" 
            required
            className={`${styles.fieldInput} ${!ciValidation.isValid && form.ci ? styles.fieldError : ''}`}
            style={{
              borderColor: !ciValidation.isValid && form.ci ? '#dc3545' : ciValidation.isValid && form.ci && form.ci.replace(/[.-]/g, '').length === 8 ? '#28a745' : undefined
            }}
            aria-describedby="ci-helper-text"
          />
          <div 
            id="ci-helper-text" 
            className={styles.helperText}
            style={{ 
              color: isValidating ? '#6c757d' : !ciValidation.isValid && form.ci ? '#dc3545' : ciValidation.isValid && form.ci && form.ci.replace(/[.-]/g, '').length === 8 ? '#28a745' : '#6c757d',
              display: 'block',
              marginTop: '4px',
              marginLeft: '14px',
              fontSize: '0.75rem',
              lineHeight: '1.66',
              letterSpacing: '0.03333em',
              fontWeight: '400',
              minHeight: '20px'
            }}
          >
            {isValidating ? (
              '🔍 Verificando cédula...'
            ) : !ciValidation.isValid && form.ci ? (
              ciValidation.message
            ) : ciValidation.isValid && form.ci && form.ci.replace(/[.-]/g, '').length === 8 ? (
              'Cédula válida ✓'
            ) : (
              'Ingresá 7 dígitos (mayor a 6.000.000) + dígito verificador. El guión se agrega automáticamente.'
            )}
          </div>
        </div>
      </div>
      <div className={styles.buttonContainer}>
        {nextCardKey && (
          <button 
            type="button" 
            className="btn" 
            onClick={handleNextSectionWithValidation}
            disabled={isValidating}
          >
            {isValidating ? 'Validando...' : 'Siguiente'}
          </button>
        )}
      </div>
    </FormCard>
  );
};

export default DatosPersonalesCard; 