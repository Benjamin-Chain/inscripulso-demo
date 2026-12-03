import React, { useEffect, useRef } from 'react';
import FormCard from './FormCard';
import Tooltip from '../common/Tooltip';
import TablaLimitesEstrato from './TablaLimitesEstrato';
import { useSystemConfig } from '../../hooks/useSystemConfig';
import styles from './ComposicionHogarCard.module.css';

const HelpIcon = () => (
  <span
    className="tooltip-help-icon"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '16px',
      height: '16px',
      borderRadius: '50%',
      background: 'linear-gradient(135deg, #2d5be3 0%, #1a3e8a 100%)',
      color: 'white',
      fontSize: '10px',
      fontWeight: '600',
      cursor: 'help'
    }}
  >
    ?
  </span>
);

const ComposicionHogarCard = ({ form, handleChange, handleCheckbox, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {
  const { config } = useSystemConfig();
  // Ref to track if auto-selection has already been performed
  const autoSelectionDoneRef = useRef(false);

  // NOTA: antes acá había un cálculo automático que recalculaba "menores" y
  // "totalIntegrantesHogar" en base a los checkboxes/números cargados, y
  // mostraba una caja con esos totales. Se sacó por completo: mezclaba
  // conteos con valores todavía vacíos (parseInt('') = NaN), lo que hacía
  // que se vieran "NaN" en pantalla y a veces pisaba silenciosamente lo que
  // el usuario ya había seleccionado a mano. Ahora "menores" y
  // "totalIntegrantesHogar" son selects 100% manuales, como cualquier otro
  // campo del formulario.

  // Calculate if household is monoparental automatically
  // Considers all adult responsibles (parents, grandparents, other adults)
  const isMonoparental = () => {
    let adultCount = 0;
    if (form.madre) adultCount++;
    if (form.padre) adultCount++;
    if (form.madrastra) adultCount++;
    if (form.padrastro) adultCount++;

    // Parse abuelos/abuelas: treat empty string or "-" as 0
    const abuelosCount = form.abuelos && form.abuelos !== '' && form.abuelos !== '-' ? parseInt(form.abuelos) : 0;
    const abuelasCount = form.abuelas && form.abuelas !== '' && form.abuelas !== '-' ? parseInt(form.abuelas) : 0;
    const otrosAdultosCount = form.otrosAdultos && form.otrosAdultos !== '' ? parseInt(form.otrosAdultos) : 0;

    adultCount += abuelosCount;
    adultCount += abuelasCount;
    adultCount += otrosAdultosCount;

    return adultCount === 1;
  };

  // Auto-update monoparental when adults change
  useEffect(() => {
    if (!expanded) return;

    const calculatedMonoparental = isMonoparental() ? 'SI' : 'NO';
    if (form.monoparental !== calculatedMonoparental) {
      handleChange({ target: { name: 'monoparental', value: calculatedMonoparental } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, form.madre, form.padre, form.madrastra, form.padrastro, form.abuelos, form.abuelas, form.otrosAdultos]);

  // Auto-select adult responsible based on parentesco from section 2
  // This should only run ONCE when the section is first expanded
  useEffect(() => {
    // Don't run if section is not expanded, no parentesco, or already auto-selected
    if (!expanded || !form.parentesco || autoSelectionDoneRef.current) return;

    // Check if ANY adult is already selected - if so, don't auto-select
    // Be strict: only consider true boolean values for checkboxes
    const hasAnyAdultSelected = form.madre === true ||
                                form.padre === true ||
                                form.madrastra === true ||
                                form.padrastro === true ||
                                (form.abuelos && form.abuelos !== '' && form.abuelos !== '0' && form.abuelos !== '-') ||
                                (form.abuelas && form.abuelas !== '' && form.abuelas !== '0' && form.abuelas !== '-') ||
                                (form.otrosAdultos && form.otrosAdultos !== '' && form.otrosAdultos !== '0');

    // Only auto-select if NO adults are selected yet
    if (hasAnyAdultSelected) {
      autoSelectionDoneRef.current = true; // Mark as done to prevent future runs
      return;
    }

    const parentesco = form.parentesco.toLowerCase().trim();

    // Map parentesco to form fields (order matters - check most specific first)
    const parentescoMap = {
      'madrastra': { field: 'madrastra', isCheckbox: true },
      'padrastro': { field: 'padrastro', isCheckbox: true },
      'madre': { field: 'madre', isCheckbox: true },
      'padre': { field: 'padre', isCheckbox: true },
      'abuelo': { field: 'abuelos', isCheckbox: false, value: '1' },
      'abuela': { field: 'abuelas', isCheckbox: false, value: '1' }
    };

    // Check if parentesco matches any of our options
    for (const [key, config] of Object.entries(parentescoMap)) {
      if (parentesco.includes(key)) {
        if (config.isCheckbox) {
          // For checkboxes (madre, padre, madrastra, padrastro)
          handleCheckbox({ target: { name: config.field, checked: true } });
        } else {
          // For selects (abuelos, abuelas)
          handleChange({ target: { name: config.field, value: config.value } });
        }
        autoSelectionDoneRef.current = true; // Mark as done to prevent future runs
        break; // Only match the first one
      }
    }
  }, [expanded, form.parentesco]); // ONLY depend on expanded and parentesco, NOT on adult fields

  return (
    <FormCard
      title="4. Composición y situación del hogar"
      expanded={expanded}
      onExpand={onExpand}
    >
      <div className={styles.fieldContainer}>
        <label className={styles.fieldLabel}>
          <Tooltip content="Se considera monoparental cuando hay un solo adulto responsable en el hogar (incluyendo padres, madres, padrastros, madrastras, abuelos, abuelas u otros adultos responsables).">
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              ¿Monoparental?
              <HelpIcon />
            </span>
          </Tooltip>
        </label>
        <span className={`${styles.monoparentalBadge} ${isMonoparental() ? styles.monoparentalSi : styles.monoparentalNo}`}>
          {isMonoparental() ? 'SÍ' : 'NO'}
        </span>
      </div>

      <div className={styles.integrantesCompact}>
        <div className={styles.integrantesTitle}>El hogar se compone de...</div>

        <div className={styles.checkboxRow}>
          <label className={styles.checkboxPill}>
            <input type="checkbox" name="madre" checked={form.madre} onChange={handleCheckbox} />
            Madre
          </label>
          <label className={styles.checkboxPill}>
            <input type="checkbox" name="padre" checked={form.padre} onChange={handleCheckbox} />
            Padre
          </label>
          <label className={styles.checkboxPill}>
            <input type="checkbox" name="madrastra" checked={form.madrastra} onChange={handleCheckbox} />
            Madrastra
          </label>
          <label className={styles.checkboxPill}>
            <input type="checkbox" name="padrastro" checked={form.padrastro} onChange={handleCheckbox} />
            Padrastro
          </label>
        </div>

        <div className={styles.numbersGroup}>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Abuelos</label>
            <select name="abuelos" value={form.abuelos} onChange={handleChange} className={styles.numberInput}>
              <option value="">-</option>
              <option value="0">0</option>
              <option value="1">1</option>
              <option value="2">2</option>
            </select>
          </div>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Abuelas</label>
            <select name="abuelas" value={form.abuelas} onChange={handleChange} className={styles.numberInput}>
              <option value="">-</option>
              <option value="0">0</option>
              <option value="1">1</option>
              <option value="2">2</option>
            </select>
          </div>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Otros adultos</label>
            <input
              type="number"
              name="otrosAdultos"
              value={form.otrosAdultos}
              min="0"
              max="10"
              onChange={handleChange}
              className={styles.numberInput}
            />
          </div>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Hermanos</label>
            <input
              type="number"
              name="hermanos"
              value={form.hermanos}
              min="0"
              max="10"
              onChange={handleChange}
              className={styles.numberInput}
            />
          </div>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Hermanas</label>
            <input
              type="number"
              name="hermanas"
              value={form.hermanas}
              min="0"
              max="10"
              onChange={handleChange}
              className={styles.numberInput}
            />
          </div>
          <div className={styles.numberField}>
            <label className={styles.numberFieldLabel}>Otros menores</label>
            <input
              type="number"
              name="otrosMenores"
              value={form.otrosMenores}
              min="0"
              max="10"
              onChange={handleChange}
              className={styles.numberInput}
            />
          </div>
        </div>

        {parseInt(form.otrosAdultos || 0) > 0 && (
          <div className={styles.clarificationGroup}>
            <label className={styles.clarificationLabel}>Aclarar otros adultos:</label>
            <input
              name="otrosAdultosAclarar"
              value={form.otrosAdultosAclarar}
              onChange={handleChange}
              className={styles.clarificationInput}
              placeholder="Especificar relación..."
            />
          </div>
        )}

        {parseInt(form.otrosMenores || 0) > 0 && (
          <div className={styles.clarificationGroup}>
            <label className={styles.clarificationLabel}>Aclarar otros menores:</label>
            <input
              name="otrosMenoresAclarar"
              value={form.otrosMenoresAclarar}
              onChange={handleChange}
              className={styles.clarificationInput}
              placeholder="Especificar relación y edades..."
            />
          </div>
        )}
      </div>

      <div className={styles.fieldContainer}>
        <label className={styles.fieldLabel}>Personas en situación de discapacidad:</label>
        <input
          name="discapacidad"
          value={form.discapacidad}
          onChange={handleChange}
          className={styles.fieldInput}
          placeholder="Especificar tipo de discapacidad y quién la tiene (opcional)"
        />
      </div>

      <div className={styles.compactGrid}>
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>
            <Tooltip content="Incluye al estudiante que se inscribe + hermanos que se inscriben (sección 9) + otros menores en el hogar.">
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                Cantidad total de menores de edad en el hogar
                <HelpIcon />
              </span>
            </Tooltip>
          </label>
          <select name="menores" value={form.menores} onChange={handleChange} className={styles.fieldSelect} required>
            <option value="">Seleccione</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="masde4">más de 4</option>
          </select>
        </div>

        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Cantidad total de personas en el hogar</label>
          <select name="totalIntegrantesHogar" value={form.totalIntegrantesHogar} onChange={handleChange} className={styles.fieldSelect} required>
            <option value="">Seleccione</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
            <option value="6">6</option>
            <option value="7">7</option>
            <option value="masde7">más de 7</option>
          </select>
          <TablaLimitesEstrato limits={config.estratoLimits} totalPersonas={form.totalIntegrantesHogar} />
        </div>
      </div>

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

export default ComposicionHogarCard;
