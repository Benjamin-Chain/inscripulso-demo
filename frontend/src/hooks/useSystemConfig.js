import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

// Valores por default: son EXACTAMENTE los que estaban hardcodeados antes
// de que existiera el panel de Admin -> Configuración. Se usan únicamente
// como fallback si la llamada a /api/config falla (ej. sin conexión), para
// que el formulario nunca se rompa por completo.
export const DEFAULT_ESTRATO_LIMITS = {
  1: 19706,
  2: 35696,
  3: 50623,
  4: 65550,
  5: 80477,
  6: 95404
};

// OJO: replica el comportamiento actual de DatosPersonalesCard.jsx
// (currentYear-8 a currentYear-4), que en la práctica permite hasta ~8
// años. Si la regla real es "máximo 7 años", ajustar desde el panel de
// Admin -> Configuración.
export const DEFAULT_EDAD_CONFIG = {
  edadMinima: 4,
  edadMaxima: 8
};

export const DEFAULT_SORTEO_CONFIG = {
  maxSorteadosPrincipales: 100,
  maxVaronesPrincipales: 50,
  maxNenasPrincipales: 50,
  maxSuplentesVarones: 10,
  maxSuplentesNenas: 10
};

// Fecha y hora del sorteo (ISO). Replica lo que estaba escrito a mano en el
// modal de inscripción finalizada: viernes 23 de octubre de 2026, 15:30
// (hora de Uruguay, UTC-3).
export const DEFAULT_FECHA_SORTEO = '2026-10-23T15:30:00-03:00';

const DEFAULT_CONFIG = {
  estratoLimits: DEFAULT_ESTRATO_LIMITS,
  sorteoConfig: DEFAULT_SORTEO_CONFIG,
  edadConfig: DEFAULT_EDAD_CONFIG,
  fechaSorteo: DEFAULT_FECHA_SORTEO
};

/**
 * Hook para obtener la configuración del sistema (montos de estrato, cupos
 * de sorteo y rango de edad) editable desde el panel de Admin. Si la
 * llamada falla, devuelve los valores default (los mismos que estaban
 * hardcodeados antes), para que el formulario siga funcionando.
 */
export const useSystemConfig = () => {
  const { getApiHeaders } = useAuth();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchConfig = async () => {
      try {
        const response = await fetch('/api/config', {
          headers: getApiHeaders(),
        });

        if (!response.ok) {
          throw new Error('Error obteniendo configuración');
        }

        const data = await response.json();

        if (isMounted && data.success && data.config) {
          setConfig({
            estratoLimits: { ...DEFAULT_ESTRATO_LIMITS, ...data.config.estratoLimits },
            sorteoConfig: { ...DEFAULT_SORTEO_CONFIG, ...data.config.sorteoConfig },
            edadConfig: { ...DEFAULT_EDAD_CONFIG, ...data.config.edadConfig },
            // null significa "sin definir" (el admin la borró a propósito);
            // solo se usa el default si el servidor no manda el campo.
            fechaSorteo: data.config.fechaSorteo === undefined ? DEFAULT_FECHA_SORTEO : data.config.fechaSorteo
          });
        }
      } catch (error) {
        console.warn('No se pudo obtener la configuración del sistema, usando valores default:', error);
        // Se mantiene DEFAULT_CONFIG (ya seteado como estado inicial)
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchConfig();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { config, loading };
};
