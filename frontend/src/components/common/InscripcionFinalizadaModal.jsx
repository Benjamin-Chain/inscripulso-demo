import React from 'react';
import './InscripcionFinalizadaModal.css';

// "viernes 23 de octubre" (con mayúscula inicial) y "15:30" a partir de la
// fecha configurada en Admin -> Configuración.
const formatearFechaSorteo = (fechaSorteo) => {
  const fecha = fechaSorteo ? new Date(fechaSorteo) : null;
  if (!fecha || Number.isNaN(fecha.getTime())) return null;
  const dia = fecha.toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  const hora = fecha.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false });
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora };
};

const InscripcionFinalizadaModal = ({ 
  isOpen, 
  numeroInscripcion,
  sinConexion = false,
  archivoRespaldo = null,
  fechaSorteo = null,
  simulacion = false,
  onClose
}) => {
  if (!isOpen) return null;

  const fechaFormateada = formatearFechaSorteo(fechaSorteo);

  const handleBackdropClick = (e) => {
    // Don't allow closing by clicking backdrop - force to click OK
    e.stopPropagation();
  };

  return (
    <div className="inscripcion-modal-backdrop" onClick={handleBackdropClick}>
      <div className="inscripcion-finalizada-modal">
        <div className="inscripcion-modal-header">
          <div className={`inscripcion-modal-icon${sinConexion ? ' sin-conexion' : ''}`}>
            <i className={sinConexion ? 'bi bi-wifi-off' : 'bi bi-check-circle-fill'}></i>
          </div>
          <h2 className="inscripcion-modal-title">
            {sinConexion ? 'Inscripción sin conexión' : '¡Inscripción Finalizada!'}
          </h2>
        </div>
        
        <div className="inscripcion-modal-body">
          {simulacion && (
            <div className="inscripcion-aviso-sin-conexion">
              <p>
                <i className="bi bi-eye"></i> <strong>Simulación:</strong> no se guardó ninguna
                inscripción. Así se verá el cierre de una inscripción real.
              </p>
            </div>
          )}

          {sinConexion ? (
            <div className="inscripcion-aviso-sin-conexion">
              <p className="inscripcion-aviso-titulo">
                <i className="bi bi-exclamation-triangle-fill"></i> AVISO
              </p>
              <p>
                <strong>Esperá a que un administrador te notifique el número de inscripción o contactá a un administrador.</strong>
              </p>
              <p>
                No hay conexión, por lo que la inscripción todavía no se guardó en la base de datos
                {archivoRespaldo ? <> y se descargó el archivo <strong>{archivoRespaldo}</strong> con todos los datos</> : ''}.
              </p>
            </div>
          ) : (
            <div className="numero-inscripcion-container">
              <p className="numero-inscripcion-label">Tu número de inscripción es:</p>
              <div className="numero-inscripcion-valor">
                {numeroInscripcion}
              </div>
            </div>
          )}

          <div className="inscripcion-sorteo-info">
            <h3 className="inscripcion-sorteo-titulo">
              <i className="bi bi-calendar-event"></i>
              Información del Sorteo
            </h3>
            <div className="inscripcion-sorteo-detalles">
              <div className="inscripcion-sorteo-detalle">
                <i className="bi bi-calendar3"></i>
                <span><strong>Fecha:</strong> {fechaFormateada ? fechaFormateada.dia : 'A confirmar'}</span>
              </div>
              {fechaFormateada && (
                <div className="inscripcion-sorteo-detalle">
                  <i className="bi bi-clock"></i>
                  <span><strong>Hora:</strong> {fechaFormateada.hora} horas</span>
                </div>
              )}
              <div className="inscripcion-sorteo-detalle">
                <i className="bi bi-geo-alt"></i>
                <span><strong>Lugar:</strong> Comedor de Secundaria (únicamente presencial)</span>
              </div>
            </div>
          </div>

          <div className="inscripcion-nota">
            <i className="bi bi-info-circle"></i>
            <p>{sinConexion ? 'Cuando tengas el número de inscripción, guardalo para el día del sorteo.' : simulacion ? 'En una inscripción real, acá se muestra el número que hay que guardar para el día del sorteo.' : 'Guardá este número de inscripción para el día del sorteo.'}</p>
          </div>
        </div>
        
        <div className="inscripcion-modal-actions">
          <button 
            className="btn btn-inscripcion-ok"
            onClick={onClose}
          >
            <i className="bi bi-check-lg"></i> Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

export default InscripcionFinalizadaModal;


