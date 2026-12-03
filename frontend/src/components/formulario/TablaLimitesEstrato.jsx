import React from 'react';
import styles from './TablaLimitesEstrato.module.css';

const CANTIDADES = [1, 2, 3, 4, 5, 6];

/**
 * Desplegable opcional con la tabla de límites de ingresos por cantidad de
 * personas del hogar. Es solo una ayuda para el inscriptor: que los ingresos
 * estén por debajo del límite NO genera condicionalidad; superarlo sí.
 *
 * Funciona sin estado propio si no se pasan `abierta`/`onToggle`.
 */
const TablaLimitesEstrato = ({ limits, totalPersonas, abierta, onToggle }) => {
  const controlado = abierta !== undefined;
  const actual = parseInt(totalPersonas) || 0;

  return (
    <details
      className={styles.contenedor}
      {...(controlado ? { open: abierta } : {})}
      onToggle={controlado ? (e) => onToggle?.(e.currentTarget.open) : undefined}
    >
      <summary className={styles.resumen}>
        Ver tabla de límites por cantidad de personas (opcional)
      </summary>
      <div className={styles.cuerpo}>
        <table className={styles.tabla}>
          <thead>
            <tr>
              <th>Personas en el hogar</th>
              <th>Límite de estrato bajo (mensual)</th>
            </tr>
          </thead>
          <tbody>
            {CANTIDADES.map((n) => (
              <tr key={n} className={n === actual ? styles.filaActual : undefined}>
                <td>{n}</td>
                <td>{limits[n] !== undefined ? `$${Number(limits[n]).toLocaleString('es-UY')}` : '—'}</td>
              </tr>
            ))}
            <tr className={actual >= 7 ? styles.filaActual : undefined}>
              <td>7 o más</td>
              <td>Sin límite</td>
            </tr>
          </tbody>
        </table>
        <p className={styles.nota}>
          Ayuda para identificar estrato socioeconómico bajo. Si los ingresos líquidos superan el
          límite, la inscripción es condicional.
        </p>
      </div>
    </details>
  );
};

export default TablaLimitesEstrato;
