import React, { useState } from 'react';
import { useSystemConfig } from '../../hooks/useSystemConfig';
import FormCard from './FormCard';
import Message from '../common/Message';
import TablaLimitesEstrato from './TablaLimitesEstrato';
import { validateIngresosHogar } from '../../utils/validationUtils';
import styles from './IngresosBeneficiosCard.module.css';

const IngresosBeneficiosCard = ({ form, handleChange, handleCheckbox, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {
  // Límites de estrato configurables desde el panel de Admin (con fallback
  // a los valores default si la config no se pudo cargar)
  const { config } = useSystemConfig();
  const [tablaAbierta, setTablaAbierta] = useState(false);

  // El monto va solo con dígitos: un punto de miles ("35.000") se leería como 35.
  // Se deja escribir igual y se muestra el error, que además impide avanzar
  // de sección (ver validateSection en utils/validationUtils.js).
  const ingresosError = validateIngresosHogar(form.ingresosAclarar);

  // Calculate contribution limit based on household size, usando los
  // montos vigentes configurados por el Admin (antes estaban hardcodeados
  // acá y duplicados en el backend; ver models/Inscripto.js)
  const getContributionLimit = () => {
    const totalPersonas = parseInt(form.totalIntegrantesHogar) || 0;

    if (totalPersonas >= 1 && totalPersonas <= 6) {
      const limit = config.estratoLimits[totalPersonas];
      return limit !== undefined ? Number(limit) : null;
    }

    return null; // Sin límite para 7+ personas
  };

  const ingresos = parseFloat(form.ingresosAclarar?.replace(/[^\d.]/g, '')) || 0;
  const tieneBeneficios = !!form.tarjetaUruguaySocial;
  const limit = getContributionLimit();

  // Es condicional por ingresos si EXCEDEN el límite de estrato bajo. Quien
  // recibe Tarjeta Uruguay Social (MIDES) es estrato bajo por
  // definición, así que nunca es condicional por ingresos (misma regla que el
  // backend, ver models/Inscripto.js). La Asignación Familiar no implica
  // estrato bajo: es solo informativa y no cambia nada. Sin límite (7+
  // personas) tampoco aplica.
  const superaLimite = !tieneBeneficios && limit !== null && ingresos > limit;
  const enZonaTolerancia = form.zonaTolerancia === 'Sí';
  const condicional = superaLimite || enZonaTolerancia;

  return (
    <FormCard 
      title="5. Ingresos y beneficios" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={`${styles.fieldContainer} ${styles.specialSection}`}>
        <label className={styles.specialLabel}>
          Declaración jurada *
        </label>
        <p className={styles.specialQuestion}>
          ¿Cuál es el monto total que se recibe en mano de todos los familiares del hogar, contando todos los conceptos?
        </p>
        <Message variant="red">
          <p><strong>⚠️ ES IMPORTANTE SABER SI:</strong></p>
          <div className={styles.beneficiosSection}>
            <div className={styles.beneficiosTitle}>
              Reciben algún tipo de beneficio, sea:
            </div>
            <div className={styles.checkboxGroup}>
              <label className={styles.checkboxLabel}>
                <input 
                  type="checkbox" 
                  name="pension" 
                  checked={form.pension} 
                  onChange={handleCheckbox}
                  className={styles.checkboxInput}
                />
                Pensión (discapacidad, militar, fallecimiento, etc)
              </label>
              <label className={styles.checkboxLabel}>
                <input 
                  type="checkbox" 
                  name="tarjetaUruguaySocial" 
                  checked={form.tarjetaUruguaySocial} 
                  onChange={handleCheckbox}
                  className={styles.checkboxInput}
                />
                Tarjeta Uruguay Social (MIDES)
              </label>
              <label className={styles.checkboxLabel}>
                <input 
                  type="checkbox" 
                  name="asignacionFamiliar" 
                  checked={form.asignacionFamiliar} 
                  onChange={handleCheckbox}
                  className={styles.checkboxInput}
                />
                Asignación Familiar
              </label>
            </div>
          </div>
          <p>ESTO ES IMPORTANTE DEBIDO A QUE SI SE CONSTATA QUE LA INFORMACIÓN ES ERRÓNEA, AUNQUE SALGAN SORTEADOS NO PODRÁN INGRESAR O CONTINUAR EN CENTRO.</p>
          <p style={{ marginBottom: 0 }}><strong>Por lo tanto, declare únicamente los ingresos reales y verificables del hogar, en mano.</strong></p>
        </Message>
        <input
          name="ingresosAclarar"
          value={form.ingresosAclarar}
          onChange={handleChange}
          className={`${styles.fieldInput} ${styles.specialInput}`}
          placeholder="Ej: 35000"
          required
          inputMode="numeric"
        />
        <div className={styles.montoHint}>
          Monto mensual líquido (en mano, no nominal): sume a todos los familiares del hogar y todos los conceptos. Solo números, sin puntos ni comas
        </div>
        {!ingresosError.isValid && (
          <div className={styles.errorMessage}>{ingresosError.message}</div>
        )}
        <div className={styles.justificacion}>
          <label className={styles.fieldLabel} htmlFor="ingresosJustificacion">
            Aclaración sobre el monto (opcional)
          </label>
          <textarea
            id="ingresosJustificacion"
            name="ingresosJustificacion"
            value={form.ingresosJustificacion || ''}
            onChange={handleChange}
            className={styles.fieldTextarea}
            placeholder="Ej: presenta recibos de sueldo de ambos adultos / trabajo informal, sin recibos, monto según lo que declara la familia"
          />
          <div className={styles.montoHint}>
            Sirve para dejar constancia de cómo se justifica el monto declarado. Lo ideal es respaldarlo con recibos, pero no siempre se puede: se evalúa con criterio según cada situación. Si no hay recibos, aclarar de dónde sale el monto.
          </div>
        </div>
        <TablaLimitesEstrato
          limits={config.estratoLimits}
          totalPersonas={form.totalIntegrantesHogar}
          abierta={tablaAbierta}
          onToggle={setTablaAbierta}
        />
      </div>

      {/* Alert de condicionalidad: lo ven todos los roles */}
      {form.ingresosAclarar && ingresosError.isValid && form.totalIntegrantesHogar && condicional && (
        <div style={{
          marginTop: '16px',
          padding: '16px',
          backgroundColor: '#fff3cd',
          border: '1px solid #ffc107',
          borderRadius: '4px',
          color: '#856404'
        }}>
          <strong>⚠️ INSCRIPCIÓN CONDICIONAL</strong>
          <div style={{ marginTop: '8px', fontSize: '0.95em' }}>
            {superaLimite ? (
              <>
                Los ingresos superan el estrato bajo establecido
                (${limit.toLocaleString('es-UY')}) para {form.totalIntegrantesHogar} {form.totalIntegrantesHogar === '1' ? 'persona' : 'personas'}.{' '}
                <button
                  type="button"
                  onClick={() => setTablaAbierta(true)}
                  style={{ background: 'none', border: 'none', padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}
                >
                  (Ver más en tabla)
                </button>
              </>
            ) : (
              'Está en zona de tolerancia (sección 2).'
            )}
          </div>
        </div>
      )}

      {form.ingresosAclarar && ingresosError.isValid && form.totalIntegrantesHogar && !condicional && (
        <div style={{
          marginTop: '16px',
          padding: '16px',
          backgroundColor: '#d1ecf1',
          border: '1px solid #bee5eb',
          borderRadius: '4px',
          color: '#0c5460'
        }}>
          ✅ Inscripción sin observaciones especiales
          {tieneBeneficios && (
            <div style={{ marginTop: '4px', fontSize: '0.9em' }}>
              Recibe Tarjeta Uruguay Social (MIDES): se considera estrato bajo.
            </div>
          )}
        </div>
      )}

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
    </FormCard>
  );
};

export default IngresosBeneficiosCard; 