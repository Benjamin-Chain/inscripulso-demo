import React, { useEffect, useState } from 'react';
import '../common/ConfirmationModal.css';
import './FueraSorteoModal.css';

export const MOTIVOS_FUERA_DE_SORTEO = {
  edad: 'No cumple la edad',
  sin_interes: 'Sin interés en el sorteo',
  otro: 'Otro motivo'
};

// Modal (solo admin) para marcar una inscripción como fuera de sorteo, o para
// quitarle la marca si ya la tiene.
const FueraSorteoModal = ({ inscripto, onClose, onSave }) => {
  const yaMarcado = inscripto?.fueraDeSorteo === true;
  const [motivo, setMotivo] = useState('');
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMotivo(inscripto?.fueraDeSorteoMotivo || '');
    setNota(inscripto?.fueraDeSorteoNota || '');
    setError('');
  }, [inscripto]);

  if (!inscripto) return null;

  const nombre = `${inscripto.nombre1 || ''} ${inscripto.apellido1 || ''}`.trim() || `N° ${inscripto.numeroInscripcion}`;

  const guardar = async (fueraDeSorteo) => {
    if (fueraDeSorteo && !motivo) {
      setError('Elegí un motivo.');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      await onSave(inscripto, { fueraDeSorteo, motivo: fueraDeSorteo ? motivo : '', nota });
      onClose();
    } catch (e) {
      setError(e.message || 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="confirmation-modal">
        <div className="modal-header">
          <div className="modal-icon modal-icon-warning"><i className="bi bi-slash-circle"></i></div>
          <h3 className="modal-title">{yaMarcado ? 'Fuera de sorteo' : 'Marcar fuera de sorteo'}</h3>
          <button className="modal-close" onClick={onClose}><i className="bi bi-x"></i></button>
        </div>

        <div className="modal-body fuera-sorteo-body">
          <p className="modal-message">
            {yaMarcado
              ? <>La inscripción de <strong>{nombre}</strong> no participa del sorteo.</>
              : <><strong>{nombre}</strong> no va a participar del sorteo. La inscripción se conserva.</>}
          </p>

          <label htmlFor="fuera-sorteo-motivo">Motivo</label>
          <select id="fuera-sorteo-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            <option value="">Seleccionar...</option>
            {Object.entries(MOTIVOS_FUERA_DE_SORTEO).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>

          <label htmlFor="fuera-sorteo-nota">Aclaración (opcional)</label>
          <textarea
            id="fuera-sorteo-nota"
            value={nota}
            maxLength={300}
            rows={3}
            onChange={(e) => setNota(e.target.value)}
          />

          {error && <p className="fuera-sorteo-error">{error}</p>}
        </div>

        <div className="modal-actions">
          <button className="btn btn-cancel" onClick={onClose} disabled={guardando}>Cancelar</button>
          {yaMarcado && (
            <button className="btn btn-confirm btn-info" onClick={() => guardar(false)} disabled={guardando}>
              Volver al sorteo
            </button>
          )}
          <button className="btn btn-confirm btn-warning" onClick={() => guardar(true)} disabled={guardando}>
            {yaMarcado ? 'Actualizar' : 'Marcar fuera de sorteo'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FueraSorteoModal;
