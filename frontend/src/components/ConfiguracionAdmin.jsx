import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import BootstrapAlert from './common/BootstrapAlert';
import ConfirmationModal from './common/ConfirmationModal';
import { useAlert } from '../hooks/useAlert';
import { useConfirmation } from '../hooks/useConfirmation';
import './ConfiguracionAdmin.css';

const ESTRATO_LABELS = {
  1: '1 integrante',
  2: '2 integrantes',
  3: '3 integrantes',
  4: '4 integrantes',
  5: '5 integrantes',
  6: '6 integrantes'
};

const SORTEO_LABELS = {
  maxSorteadosPrincipales: 'Total de principales seleccionados',
  maxVaronesPrincipales: 'Máximo de varones (principales)',
  maxNenasPrincipales: 'Máximo de nenas (principales)',
  maxSuplentesVarones: 'Suplentes varones',
  maxSuplentesNenas: 'Suplentes nenas'
};

const EDAD_LABELS = {
  edadMinima: 'Edad mínima permitida',
  edadMaxima: 'Edad máxima permitida'
};

// El input datetime-local trabaja con "YYYY-MM-DDTHH:mm" en hora local del
// navegador; el servidor guarda un instante ISO (UTC).
const isoAInputLocal = (iso) => {
  const fecha = iso ? new Date(iso) : null;
  if (!fecha || Number.isNaN(fecha.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
};

const inputLocalAIso = (valor) => {
  if (!valor) return null;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
};

const formatearValorHistorial = (entrada, valor) => {
  if (valor === null || valor === undefined) return '—';
  if (entrada.seccion === 'fechaSorteo') return new Date(valor).toLocaleString('es-UY');
  return valor;
};

const ConfiguracionAdmin = () => {
  const { getApiHeaders, canManageUsers } = useAuth();
  const [estratoLimits, setEstratoLimits] = useState({});
  const [sorteoConfig, setSorteoConfig] = useState({});
  const [edadConfig, setEdadConfig] = useState({});
  const [fechaSorteo, setFechaSorteo] = useState('');
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [anioActivo, setAnioActivo] = useState(null);
  const [resetting, setResetting] = useState(false);

  const { showAlert, alertMessage, alertType, handleShowAlert, handleCloseAlert } = useAlert();
  const { confirmationConfig, showConfirmation, hideConfirmation } = useConfirmation();

  useEffect(() => {
    if (canManageUsers()) {
      fetchConfig();
      fetchHistorial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/config', { headers: getApiHeaders() });
      if (response.ok) {
        const data = await response.json();
        setEstratoLimits(data.config.estratoLimits || {});
        setSorteoConfig(data.config.sorteoConfig || {});
        setEdadConfig(data.config.edadConfig || {});
        setFechaSorteo(isoAInputLocal(data.config.fechaSorteo));
        setAnioActivo(data.config.anioActivo || null);
      } else {
        setError('Error al cargar la configuración');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistorial = async () => {
    try {
      const response = await fetch('/api/config/historial', { headers: getApiHeaders() });
      if (response.ok) {
        const data = await response.json();
        setHistorial(data.historial || []);
      }
    } catch (err) {
      // El historial es informativo; si falla, no bloqueamos la pantalla
      console.warn('No se pudo cargar el historial de configuración', err);
    }
  };

  const handleEstratoChange = (key, value) => {
    setEstratoLimits({ ...estratoLimits, [key]: value });
  };

  const handleSorteoChange = (key, value) => {
    setSorteoConfig({ ...sorteoConfig, [key]: value });
  };

  const handleEdadChange = (key, value) => {
    setEdadConfig({ ...edadConfig, [key]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const response = await fetch('/api/config', {
        method: 'PUT',
        headers: getApiHeaders(),
        body: JSON.stringify({ estratoLimits, sorteoConfig, edadConfig, fechaSorteo: inputLocalAIso(fechaSorteo) }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setEstratoLimits(data.config.estratoLimits);
        setSorteoConfig(data.config.sorteoConfig);
        setEdadConfig(data.config.edadConfig);
        setFechaSorteo(isoAInputLocal(data.config.fechaSorteo));
        handleShowAlert(data.message || 'Configuración actualizada correctamente', 'success');
        fetchHistorial();
      } else {
        setError(data.message || 'Error al guardar la configuración');
        handleShowAlert(data.message || 'Error al guardar la configuración', 'danger');
      }
    } catch (err) {
      setError('Error de conexión');
      handleShowAlert('Error de conexión', 'danger');
    } finally {
      setSaving(false);
    }
  };

  // Borra TODAS las inscripciones del año activo y reinicia el contador.
  // Doble confirmación: primero se confirma la cantidad concreta que se va
  // a borrar, y después se recuerda que esto es solo para pruebas previas
  // al período real de inscripciones.
  const handleResetPruebas = async () => {
    setError('');
    let cantidad;
    try {
      const response = await fetch('/api/inscriptos', { headers: getApiHeaders() });
      if (!response.ok) {
        handleShowAlert('No se pudo obtener la cantidad de inscripciones actuales', 'danger');
        return;
      }
      const data = await response.json();
      cantidad = Array.isArray(data) ? data.length : 0;
    } catch (err) {
      handleShowAlert('Error de conexión al consultar las inscripciones', 'danger');
      return;
    }

    if (cantidad === 0) {
      handleShowAlert(`No hay inscripciones cargadas en el año activo${anioActivo ? ` (${anioActivo})` : ''}.`, 'info');
      return;
    }

    // Confirmación 1: cantidad concreta a borrar
    showConfirmation({
      title: 'Confirmar cantidad a borrar',
      message: `Vas a borrar ${cantidad} inscripción${cantidad === 1 ? '' : 'es'} del año activo${anioActivo ? ` (${anioActivo})` : ''} y a reiniciar el número de inscripción a 0. Se genera un backup automático antes de borrar, pero la acción no se puede deshacer desde la app. ¿Continuar?`,
      confirmText: 'Sí, continuar',
      cancelText: 'Cancelar',
      type: 'danger',
      onConfirm: () => {
        // El modal de confirmación cierra el diálogo actual (onClose) justo
        // después de llamar a este onConfirm, en el mismo ciclo de render.
        // Si abriéramos el segundo modal acá directo, ese onClose lo pisaría
        // y nunca se vería. Por eso se difiere con un setTimeout, igual que
        // useAlert hace para encadenar alertas.
        setTimeout(() => {
          showConfirmation({
            title: 'Esto es solo para pruebas',
            message: 'Esta función está pensada únicamente para el período de pruebas, antes de que arranque la inscripción real. Si ya hay inscripciones reales cargadas para este año, NO la uses. ¿Confirmás que estás en período de pruebas y querés borrar todo igual?',
            confirmText: 'Sí, es período de pruebas, borrar todo',
            cancelText: 'Cancelar',
            type: 'danger',
            onConfirm: () => ejecutarResetPruebas(cantidad)
          });
        }, 50);
      }
    });
  };

  const ejecutarResetPruebas = async (cantidadConfirmada) => {
    setResetting(true);
    try {
      const response = await fetch('/api/inscriptos/pruebas/reset', {
        method: 'DELETE',
        headers: getApiHeaders(),
        body: JSON.stringify({ confirmar: 'BORRAR_TODO_PRUEBAS', cantidadEsperada: cantidadConfirmada })
      });
      const data = await response.json();

      if (response.ok && data.success) {
        handleShowAlert(data.message, 'success');
      } else if (response.status === 409) {
        // La cantidad cambió entre que se mostró el conteo y se confirmó
        handleShowAlert(data.message || 'La cantidad de inscripciones cambió, volvé a intentar', 'warning');
      } else {
        handleShowAlert(data.message || 'Error al borrar las inscripciones de prueba', 'danger');
      }
    } catch (err) {
      handleShowAlert('Error de conexión al borrar las inscripciones de prueba', 'danger');
    } finally {
      setResetting(false);
    }
  };

  if (!canManageUsers()) {
    return (
      <div className="config-container">
        <div className="error-message">No tienes permisos para acceder a esta sección</div>
      </div>
    );
  }

  return (
    <div className="config-container">
      {showAlert && (
        <div className="alert-container-fixed">
          <BootstrapAlert
            message={alertMessage}
            type={alertType}
            onClose={handleCloseAlert}
            duration={2500}
          />
        </div>
      )}

      <div className="config-header">
        <h1>Configuración del sistema</h1>
        <p>
          Los límites de ingresos se aplican de inmediato: al guardar, se recalcula el estrato
          socioeconómico y la condicionalidad de <strong>todas</strong> las inscripciones del año
          activo. Las inscripciones de años archivados no se tocan, quedan con la clasificación
          que tenían.
        </p>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Cargando configuración...</div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="config-section">
            <h2>Límites de ingresos por estrato socioeconómico</h2>
            <p className="config-section-hint">
              Monto mensual máximo de ingresos líquidos del hogar que se considera "estrato bajo",
              según la cantidad de integrantes. Si lo superan, la inscripción queda condicional.
              Para 7 o más integrantes no aplica límite.
            </p>
            <div className="config-grid">
              {Object.keys(ESTRATO_LABELS).map((key) => (
                <div className="config-field" key={key}>
                  <label>{ESTRATO_LABELS[key]}</label>
                  <input
                    type="number"
                    min="0"
                    value={estratoLimits[key] ?? ''}
                    onChange={(e) => handleEstratoChange(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="config-section">
            <h2>Rango de edad permitido</h2>
            <p className="config-section-hint">
              Edad (en años, a la fecha de inscripción) permitida para el estudiante. Se usa para
              limitar las fechas seleccionables en el formulario de inscripción.
            </p>
            <div className="config-grid">
              {Object.keys(EDAD_LABELS).map((key) => (
                <div className="config-field" key={key}>
                  <label>{EDAD_LABELS[key]}</label>
                  <input
                    type="number"
                    min="0"
                    value={edadConfig[key] ?? ''}
                    onChange={(e) => handleEdadChange(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="config-section">
            <h2>Cupos del sorteo</h2>
            <p className="config-section-hint">
              Cantidad máxima de seleccionados y suplentes por género. Un sorteo ya iniciado
              conserva los cupos vigentes al momento de arrancar, aunque se cambien acá.
            </p>
            <div className="config-grid">
              {Object.keys(SORTEO_LABELS).map((key) => (
                <div className="config-field" key={key}>
                  <label>{SORTEO_LABELS[key]}</label>
                  <input
                    type="number"
                    min="0"
                    value={sorteoConfig[key] ?? ''}
                    onChange={(e) => handleSorteoChange(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="config-section">
            <h2>Fecha y hora del sorteo</h2>
            <p className="config-section-hint">
              Se muestra a cada persona al finalizar su inscripción. Si la dejás vacía, se
              informa como "A confirmar".
            </p>
            <div className="config-grid">
              <div className="config-field">
                <label htmlFor="fechaSorteo">Fecha y hora</label>
                <input
                  id="fechaSorteo"
                  type="datetime-local"
                  value={fechaSorteo}
                  onChange={(e) => setFechaSorteo(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="config-actions">
            <button type="submit" className="btn-guardar-config" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      )}

      <div className="config-section">
        <h2>Historial de cambios</h2>
        {historial.length === 0 ? (
          <p className="config-historial-empty">Todavía no se registraron cambios de configuración.</p>
        ) : (
          <table className="config-historial-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Sección</th>
                <th>Campo</th>
                <th>Valor anterior</th>
                <th>Valor nuevo</th>
              </tr>
            </thead>
            <tbody>
              {historial.map((h, index) => (
                <tr key={index}>
                  <td>{new Date(h.fecha).toLocaleString('es-UY')}</td>
                  <td>{h.modificadoPor?.username || '—'}</td>
                  <td>{h.seccion}</td>
                  <td>{h.campo}</td>
                  <td>{formatearValorHistorial(h, h.valorAnterior)}</td>
                  <td>{formatearValorHistorial(h, h.valorNuevo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="config-section config-section-danger">
        <h2>⚠️ Zona de pruebas</h2>
        <p className="config-section-hint">
          Borra <strong>todas</strong> las inscripciones del año activo{anioActivo ? ` (${anioActivo})` : ''} y
          reinicia el número de inscripción a 0. Pensado únicamente para limpiar datos de prueba antes
          de que arranque el período real de inscripciones. Los años archivados nunca se tocan.
        </p>
        <button
          type="button"
          className="btn-peligro"
          onClick={handleResetPruebas}
          disabled={resetting}
        >
          {resetting ? 'Borrando...' : 'Borrar todas las inscripciones y reiniciar contador'}
        </button>
      </div>

      <ConfirmationModal
        isOpen={confirmationConfig.isOpen}
        onClose={hideConfirmation}
        onConfirm={confirmationConfig.onConfirm}
        title={confirmationConfig.title}
        message={confirmationConfig.message}
        confirmText={confirmationConfig.confirmText}
        cancelText={confirmationConfig.cancelText}
        type={confirmationConfig.type}
      />
    </div>
  );
};

export default ConfiguracionAdmin;
