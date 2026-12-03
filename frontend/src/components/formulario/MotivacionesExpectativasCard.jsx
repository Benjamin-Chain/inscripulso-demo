import React from 'react';
import FormCard from './FormCard';
import Message from '../common/Message';
import styles from './MotivacionesExpectativasCard.module.css';

// Razones predefinidas (todas menos 'otra'), las que marca "Todas las anteriores"
const RAZONES_PREDEFINIDAS = ['propuestaEducativa', 'extensionHoraria', 'cercania', 'seguridad'];

const MotivacionesExpectativasCard = ({ form, handleChange, setForm, expanded, onExpand, onNextSection, currentCardKey, nextCardKey, showTrabajoFuturo = false, showUltimoAnioCentro = false }) => {
  return (
    <FormCard 
      title="8. Motivaciones y expectativas" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        {/* Institution choice reasons */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Para el adulto que inscribe: ¿Por qué eligió esta institución?</label>
          <div className={styles.checkboxGroup}>
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={form.razonElegirInstitucion.includes('propuestaEducativa')} 
                onChange={(e) => {
                  const newValue = e.target.checked 
                    ? [...form.razonElegirInstitucion, 'propuestaEducativa']
                    : form.razonElegirInstitucion.filter(r => r !== 'propuestaEducativa');
                  setForm({...form, razonElegirInstitucion: newValue});
                }}
                className={styles.checkboxInput}
              />
              Propuesta educativa
            </label>
            
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={form.razonElegirInstitucion.includes('extensionHoraria')} 
                onChange={(e) => {
                  const newValue = e.target.checked 
                    ? [...form.razonElegirInstitucion, 'extensionHoraria']
                    : form.razonElegirInstitucion.filter(r => r !== 'extensionHoraria');
                  setForm({...form, razonElegirInstitucion: newValue});
                }}
                className={styles.checkboxInput}
              />
              Extensión horaria
            </label>
            
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={form.razonElegirInstitucion.includes('cercania')} 
                onChange={(e) => {
                  const newValue = e.target.checked 
                    ? [...form.razonElegirInstitucion, 'cercania']
                    : form.razonElegirInstitucion.filter(r => r !== 'cercania');
                  setForm({...form, razonElegirInstitucion: newValue});
                }}
                className={styles.checkboxInput}
              />
              Cercanía
            </label>
            
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={form.razonElegirInstitucion.includes('seguridad')} 
                onChange={(e) => {
                  const newValue = e.target.checked 
                    ? [...form.razonElegirInstitucion, 'seguridad']
                    : form.razonElegirInstitucion.filter(r => r !== 'seguridad');
                  setForm({...form, razonElegirInstitucion: newValue});
                }}
                className={styles.checkboxInput}
              />
              Seguridad
            </label>
            
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={RAZONES_PREDEFINIDAS.every(r => form.razonElegirInstitucion.includes(r))} 
                onChange={(e) => {
                  // "Todas las anteriores" marca/desmarca las razones predefinidas
                  // y deja "Otra razón" como estaba
                  const sinPredefinidas = form.razonElegirInstitucion.filter(r => !RAZONES_PREDEFINIDAS.includes(r));
                  setForm({
                    ...form,
                    razonElegirInstitucion: e.target.checked
                      ? [...RAZONES_PREDEFINIDAS, ...sinPredefinidas]
                      : sinPredefinidas
                  });
                }}
                className={styles.checkboxInput}
              />
              Todas las anteriores
            </label>
            
            <label className={styles.checkboxItem}>
              <input 
                type="checkbox" 
                checked={form.razonElegirInstitucion.includes('otra')} 
                onChange={(e) => {
                  const newValue = e.target.checked 
                    ? [...form.razonElegirInstitucion, 'otra']
                    : form.razonElegirInstitucion.filter(r => r !== 'otra');
                  setForm({...form, razonElegirInstitucion: newValue});
                }}
                className={styles.checkboxInput}
              />
              Otra razón
            </label>

            {/* Conditional field for "otra" reason */}
            {form.razonElegirInstitucion.includes('otra') && (
              <div className={styles.conditionalField}>
                <label className={styles.fieldLabel}>Aclarar otra razón</label>
                <input 
                  name="razonElegirInstitucionOtra" 
                  value={form.razonElegirInstitucionOtra} 
                  onChange={handleChange} 
                  required={form.razonElegirInstitucion.includes('otra')}
                  className={styles.fieldInput}
                />
              </div>
            )}
          </div>
        </div>

        {/* Kindergarten experience */}
        <Message variant="blue">
          <p><strong>Las preguntas para el niño/a son solo si el niño/a asiste a la inscripción.</strong> Si no está presente, se pueden dejar en blanco.</p>
        </Message>

        <div className={styles.alignedSelectsSection}>
          <div className={styles.fieldContainer}>
            <label className={`${styles.fieldLabel} ${styles.optional}`}>Para el niño: ¿Cómo te sentiste en el jardín?</label>
            <select 
              name="sentimientoJardin" 
              value={form.sentimientoJardin || ''} 
              onChange={handleChange} 
              className={styles.fieldSelect}
            >
              <option value="">Seleccione (opcional)</option>
              <option value="muyBien">Muy bien</option>
              <option value="bien">Bien</option>
              <option value="regular">Regular</option>
              <option value="mal">Mal</option>
              <option value="muyMal">Muy mal</option>
            </select>
          </div>

          <div className={styles.fieldContainer}>
            <label className={`${styles.fieldLabel} ${styles.optional}`}>Para el niño: ¿Qué te gusta del jardín?</label>
            <input 
              name="gustaDelJardin" 
              value={form.gustaDelJardin || ''} 
              onChange={handleChange} 
              placeholder="Respuesta del niño (opcional)"
              className={styles.fieldInput}
            />
          </div>
        </div>

        {/* Future work aspirations (legacy: only for records that already have it) */}
        {showTrabajoFuturo && (
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Para el niño: ¿En qué le gustaría trabajar cuando sea grande?</label>
          <div className={styles.futureWorkSection}>
            <div className={`${styles.fieldContainer} ${styles.futureWorkSingle}`}>
              <input 
                name="trabajoFuturo" 
                value={form.trabajoFuturo} 
                onChange={handleChange} 
                placeholder="Respuesta del niño (opcional)"
                className={styles.fieldInput}
              />
            </div>
          </div>
        </div>
        )}

        {/* Legacy selects: only for records that already have them */}
        {(showUltimoAnioCentro || showTrabajoFuturo) && (
        <div className={styles.alignedSelectsSection}>
          {showUltimoAnioCentro && (
          <div className={styles.fieldContainer}>
            <label className={`${styles.fieldLabel} ${styles.optional}`}>Para el niño: ¿Cómo se sintió el último año en su centro de estudios?</label>
            <select 
              name="ultimoAnioCentroEstudios" 
              value={form.ultimoAnioCentroEstudios} 
              onChange={handleChange} 
              className={styles.fieldSelect}
            >
              <option value="">Seleccione (opcional)</option>
              <option value="muyBien">Muy bien</option>
              <option value="bien">Bien</option>
              <option value="regular">Regular</option>
              <option value="mal">Mal</option>
              <option value="muyMal">Muy mal</option>
            </select>
          </div>
          )}
          
          {showTrabajoFuturo && (
          <div className={styles.fieldContainer}>
            <label className={`${styles.fieldLabel} ${styles.optional}`}>Tipo de trabajo</label>
            <select 
              name="trabajoFuturoTipo" 
              value={form.trabajoFuturoTipo} 
              onChange={handleChange} 
              className={styles.fieldSelect}
            >
              <option value="">Seleccione (opcional)</option>
              <option value="profesional">Profesional</option>
              <option value="tecnico">Técnico</option>
              <option value="oficio">Oficio</option>
              <option value="comercio">Comercio</option>
              <option value="servicios">Servicios</option>
              <option value="terciario">Terciario</option>
              <option value="universitario">Universitario</option>
              <option value="noUniversitario">No universitario</option>
              <option value="otro">Otro</option>
            </select>
            
            {/* Conditional field for "otro" */}
            {form.trabajoFuturoTipo === 'otro' && (
              <div className={styles.conditionalField}>
                <label className={styles.fieldLabel}>Aclarar tipo de trabajo</label>
                <input 
                  name="trabajoFuturoTipoOtro" 
                  value={form.trabajoFuturoTipoOtro} 
                  onChange={handleChange} 
                  required={form.trabajoFuturoTipo === 'otro'}
                  className={styles.fieldInput}
                  placeholder="Especificar otro tipo de trabajo"
                />
              </div>
            )}
          </div>
          )}
        </div>
        )}

        {/* Button container */}
        <div className={styles.buttonContainer}>
          {nextCardKey && (
            <button 
              type="button" 
              className="btn" 
              onClick={() => onNextSection(currentCardKey, nextCardKey)}
            >
              Siguiente
            </button>
          )}
        </div>
      </div>
    </FormCard>
  );
};

export default MotivacionesExpectativasCard; 