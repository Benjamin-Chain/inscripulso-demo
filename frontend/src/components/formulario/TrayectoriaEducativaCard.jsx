import React, { useState } from 'react';
import FormCard from './FormCard';
import Message from '../common/Message';
import styles from './TrayectoriaEducativaCard.module.css';
import { validateTrayectoriaEducativaYears } from '../../utils/validationUtils';

// Sugerencias para "Último centro de estudios" (jardines de la zona). Es un
// texto libre: si el centro no está en la lista se escribe igual.
const CENTROS_SUGERIDOS = [
  'Garabatos 2',
  'Jardín 220',
  'Jardín 222',
  'Jardín 233',
  'Jardín 325',
  'Jardín 347',
  'Jardín 377',
];

const TrayectoriaEducativaCard = ({ form, handleChange, handleCheckbox, handleRepitioNum, expanded, onExpand, onNextSection, currentCardKey, nextCardKey, showEscuelaUltimo = false, soloLectura = false }) => {
  const [yearValidationErrors, setYearValidationErrors] = useState([]);
  // Get current year
  const currentYear = new Date().getFullYear();
  
  // Generate array of years for CAIF (last 6 years)
  const caifYears = ['', ...Array.from({length: 6}, (_, i) => String(currentYear - 5 + i))];
  
  // Generate array of years for other centers (last 7 years including current)
  const centerYears = ['', ...Array.from({length: 7}, (_, i) => String(currentYear - 6 + i))];

  // Validate year ranges before proceeding to next section
  const handleNextSectionWithValidation = () => {
    // Solo lectura: se navega entre secciones sin validar nada
    if (soloLectura) {
      onNextSection(currentCardKey, nextCardKey);
      return;
    }

    const validation = validateTrayectoriaEducativaYears(form);
    
    if (!validation.isValid) {
      setYearValidationErrors(validation.errors);
      return;
    }
    
    setYearValidationErrors([]);
    onNextSection(currentCardKey, nextCardKey);
  };

  return (
    <FormCard 
      title="3. Trayectoria educativa" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        {/* Row 1: Special needs - IMPORTANT QUESTION - MOVED TO TOP */}
        <div className={`${styles.fieldContainer} ${styles.fullWidth} ${styles.specialNeedsSection}`}>
          <label className={`${styles.fieldLabel} ${styles.specialNeedsLabel}`}>
            ¿EL NIÑO/A TIENE ALGUNA NECESIDAD EDUCATIVA ESPECIAL?
          </label>
          <p style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <strong>(RECORDAR LEER EN VOZ ALTA)</strong>
          </p>
          <Message variant="red">
            <p><strong>Puede ser, por ejemplo:</strong> Autismo, trastorno generalizado del desarrollo, síndrome de Down, discapacidad intelectual, discapacidad motriz, presencia de algún síndrome, no vidente, discapacidad auditiva</p>
          </Message>
          <select 
            name="necesidadesEducativas" 
            value={form.necesidadesEducativas} 
            onChange={handleChange} 
            required
            className={`${styles.fieldSelect} ${styles.specialNeedsSelect}`}
          >
            <option value="">Seleccione</option>
            <option value="NO">NO</option>
            <option value="SI">SI</option>
          </select>
        </div>

        {/* Conditional field for special needs */}
        {form.necesidadesEducativas === 'SI' && (
          <div className={`${styles.fieldContainer} ${styles.conditionalField} ${styles.fullWidth}`}>
            <label className={styles.fieldLabel}>Observaciones / Especificar tipo de necesidad educativa especial</label>
            <input 
              name="necesidadesEducativasAclarar" 
              value={form.necesidadesEducativasAclarar} 
              onChange={handleChange} 
              required={form.necesidadesEducativas === 'SI'}
              placeholder="Por favor, especifique el tipo de necesidad educativa especial"
              className={styles.fieldInput}
            />
          </div>
        )}

        {/* Row 2: Initial education questions */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>¿Concurrió a Educación Inicial en {currentYear}?</label>
          <select 
            name="escuelaAnioActual" 
            value={form.escuelaAnioActual} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="SI">SI</option>
            <option value="NO">NO</option>
          </select>
        </div>

        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>¿El centro donde cursó es de tiempo completo/extendido?</label>
          <select 
            name="escuelaAnioActualExtendido" 
            value={form.escuelaAnioActualExtendido} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="SI">SI</option>
            <option value="NO">NO</option>
          </select>
        </div>

        {/* Row 3: Last studies (legacy: only for records that already have it) */}
        {showEscuelaUltimo && (
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Lo último que cursó/está cursando actualmente</label>
          <select 
            name="escuelaUltimo" 
            value={form.escuelaUltimo} 
            onChange={handleChange} 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="Inicial">Educación Inicial</option>
            {form.escuelaUltimo && form.escuelaUltimo !== 'Inicial' && (
              <option value={form.escuelaUltimo}>{form.escuelaUltimo}</option>
            )}
          </select>
        </div>
        )}

        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Último centro de estudios</label>
          <input 
            name="ultimoCentro" 
            list="ultimo-centro-opciones"
            value={form.ultimoCentro === 'Seleccione' ? '' : (form.ultimoCentro || '')} 
            onChange={handleChange} 
            required 
            autoComplete="off"
            placeholder="Nombre del jardín o centro"
            className={styles.fieldInput}
          />
          <datalist id="ultimo-centro-opciones">
            {CENTROS_SUGERIDOS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        {/* Conditional field for "Otro centro" (legacy records saved with the old select) */}
        {form.ultimoCentro === 'Otro centro' && (
          <div className={`${styles.fieldContainer} ${styles.conditionalField} ${styles.fullWidth}`}>
            <label className={styles.fieldLabel}>Aclarar centro</label>
            <input 
              name="centroOtroAclarar" 
              value={form.centroOtroAclarar} 
              onChange={handleChange} 
              required={form.ultimoCentro === 'Otro centro'} 
              className={styles.fieldInput}
            />
          </div>
        )}

        {/* Row 4: School type */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Este centro de estudios es:</label>
          <select 
            name="escuelaP" 
            value={form.escuelaP} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="Publica">Público</option>
            <option value="Privada">Privado</option>
          </select>
        </div>

        {/* Other centers section */}
        <div className={styles.otherCentersSection}>
          <div className={styles.sectionTitle}>Otros centros a los que concurrió:</div>
          
          {/* CAIF */}
          <div className={styles.centerItem}>
            <label className={styles.centerCheckbox}>
              <input 
                type="checkbox" 
                name="caif" 
                checked={form.caif} 
                onChange={handleCheckbox} 
                className={styles.centerCheckboxInput}
              />
              Centro CAIF
            </label>
            {form.caif && (
              <div className={styles.centerYears}>
                <span>Inicio:</span>
                <select 
                  name="caifInicio" 
                  value={form.caifInicio} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {caifYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
                <span>Fin:</span>
                <select 
                  name="caifFin" 
                  value={form.caifFin} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {caifYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
              </div>
            )}
          </div>

          {/* Club de niños */}
          <div className={styles.centerItem}>
            <label className={styles.centerCheckbox}>
              <input 
                type="checkbox" 
                name="clubNinos" 
                checked={form.clubNinos} 
                onChange={handleCheckbox} 
                className={styles.centerCheckboxInput}
              />
              Club de niños
            </label>
            {form.clubNinos && (
              <div className={styles.centerYears}>
                <span>Inicio:</span>
                <select 
                  name="clubNinosInicio" 
                  value={form.clubNinosInicio} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
                <span>Fin:</span>
                <select 
                  name="clubNinosFin" 
                  value={form.clubNinosFin} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
              </div>
            )}
          </div>

          {/* Club deportivo */}
          <div className={styles.centerItem}>
            <label className={styles.centerCheckbox}>
              <input 
                type="checkbox" 
                name="clubDeportivo" 
                checked={form.clubDeportivo} 
                onChange={handleCheckbox} 
                className={styles.centerCheckboxInput}
              />
              Club deportivo
            </label>
            {form.clubDeportivo && (
              <div className={styles.centerYears}>
                <span>Inicio:</span>
                <select 
                  name="clubDeportivoInicio" 
                  value={form.clubDeportivoInicio} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
                <span>Fin:</span>
                <select 
                  name="clubDeportivoFin" 
                  value={form.clubDeportivoFin} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
              </div>
            )}
          </div>

          {/* Centro educativo recreativo */}
          <div className={styles.centerItem}>
            <label className={styles.centerCheckbox}>
              <input 
                type="checkbox" 
                name="centroEducativoRecreativo" 
                checked={form.centroEducativoRecreativo} 
                onChange={handleCheckbox} 
                className={styles.centerCheckboxInput}
              />
              Otro centro Educativo Recreativo
            </label>
            {form.centroEducativoRecreativo && (
              <div className={styles.centerYears}>
                <span>Inicio:</span>
                <select 
                  name="centroEducativoRecreativoInicio" 
                  value={form.centroEducativoRecreativoInicio} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
                <span>Fin:</span>
                <select 
                  name="centroEducativoRecreativoFin" 
                  value={form.centroEducativoRecreativoFin} 
                  onChange={handleChange} 
                  className={styles.yearSelect}
                  required
                >
                  {centerYears.map(y => <option key={y} value={y}>{y || 'Seleccione'}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Year validation errors */}
        {yearValidationErrors.length > 0 && (
          <div className={styles.validationErrors}>
            {yearValidationErrors.map((error, index) => (
              <div key={index} className={styles.errorMessage}>
                ❌ {error}
              </div>
            ))}
          </div>
        )}

        {/* Button container */}
        <div className={styles.buttonContainer}>
          {nextCardKey && (
            <button 
              type="button" 
              className="btn" 
              onClick={handleNextSectionWithValidation}
            >
              Siguiente
            </button>
          )}
        </div>
      </div>
    </FormCard>
  );
};

export default TrayectoriaEducativaCard; 