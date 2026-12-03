import React from 'react';
import FormCard from './FormCard';
import styles from './NivelEducativoCard.module.css';

const NivelEducativoCard = ({ form, handleChange, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {
  return (
    <FormCard 
      title="7. Nivel educativo de los responsables" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        <div className={styles.noteText}>
          * Completar al menos uno: madre, padre, u otro responsable
        </div>
        
        {/* Row 1: Parents' education levels */}
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Nivel educativo de la madre</label>
          <select 
            name="nivelEducativoMadre" 
            value={form.nivelEducativoMadre} 
            onChange={handleChange} 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="primariaCompleta">Primaria completa</option>
            <option value="primariaIncompleta">Primaria incompleta</option>
            <option value="secundariaCompleta">Ciclo básico completo (Secundaria)</option>
            <option value="secundariaIncompleta">Ciclo básico incompleto (Secundaria)</option>
            <option value="utuCompleta">Bachillerato completo (UTU)</option>
            <option value="utuIncompleta">Bachillerato incompleto (UTU)</option>
            <option value="utecCompleta">UTEC completa</option>
            <option value="utecIncompleta">UTEC incompleta</option>
            <option value="universidadCompleta">Universidad completa</option>
            <option value="universidadIncompleta">Universidad incompleta</option>
            <option value="noAplica">No aplica</option>
          </select>
        </div>

        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Nivel educativo del padre</label>
          <select 
            name="nivelEducativoPadre" 
            value={form.nivelEducativoPadre} 
            onChange={handleChange} 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="primariaCompleta">Primaria completa</option>
            <option value="primariaIncompleta">Primaria incompleta</option>
            <option value="secundariaCompleta">Ciclo básico completo (Secundaria)</option>
            <option value="secundariaIncompleta">Ciclo básico incompleto (Secundaria)</option>
            <option value="utuCompleta">Bachillerato completo (UTU)</option>
            <option value="utuIncompleta">Bachillerato incompleto (UTU)</option>
            <option value="utecCompleta">UTEC completa</option>
            <option value="utecIncompleta">UTEC incompleta</option>
            <option value="universidadCompleta">Universidad completa</option>
            <option value="universidadIncompleta">Universidad incompleta</option>
            <option value="noAplica">No aplica</option>
          </select>
        </div>

        {/* Other responsible person section */}
        <div className={`${styles.fieldContainer} ${styles.fullWidth}`}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Otro responsable</label>
          <input 
            name="otroResponsable" 
            value={form.otroResponsable} 
            onChange={handleChange} 
            placeholder="Nombre del responsable" 
            className={styles.fieldInput}
          />
        </div>

        {/* Conditional section for other responsible person */}
        {form.otroResponsable && (
          <div className={styles.otherResponsibleSection}>
            <div className={styles.otherResponsibleTitle}>Información del otro responsable</div>
            <div className={styles.otherResponsibleGrid}>
              <div className={styles.fieldContainer}>
                <label className={styles.fieldLabel}>Nivel educativo *</label>
                <select 
                  name="otroResponsableNivel" 
                  value={form.otroResponsableNivel} 
                  onChange={handleChange} 
                  className={styles.fieldSelect}
                >
                  <option value="">Seleccione</option>
                  <option value="primariaCompleta">Primaria completa</option>
                  <option value="primariaIncompleta">Primaria incompleta</option>
                  <option value="secundariaCompleta">Ciclo básico completo (Secundaria)</option>
                  <option value="secundariaIncompleta">Ciclo básico incompleto (Secundaria)</option>
                  <option value="utuCompleta">Bachillerato completo (UTU)</option>
                  <option value="utuIncompleta">Bachillerato incompleto (UTU)</option>
                  <option value="utecCompleta">UTEC completa</option>
                  <option value="utecIncompleta">UTEC incompleta</option>
                  <option value="universidadCompleta">Universidad completa</option>
                  <option value="universidadIncompleta">Universidad incompleta</option>
                </select>
              </div>

              <div className={styles.fieldContainer}>
                <label className={`${styles.fieldLabel} ${styles.optional}`}>Aclaración</label>
                <input 
                  name="otroResponsableAclarar" 
                  value={form.otroResponsableAclarar} 
                  onChange={handleChange} 
                  placeholder="Aclaración sobre el nivel educativo" 
                  className={styles.fieldInput}
                />
              </div>
            </div>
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

export default NivelEducativoCard; 