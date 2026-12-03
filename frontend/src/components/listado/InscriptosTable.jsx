import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import ConfirmationModal from '../common/ConfirmationModal';
import { useConfirmation } from '../../hooks/useConfirmation';
import FueraSorteoModal, { MOTIVOS_FUERA_DE_SORTEO } from './FueraSorteoModal';
import { urlGoogleMaps, tieneUbicacionExacta } from '../../utils/googleMaps';

const InscriptosTable = ({ currentInscriptos, loading, searchTerm, onDelete, onFueraDeSorteo, user }) => {
  const { canEdit, canDelete } = useAuth();
  const { confirmationConfig, showConfirmation, hideConfirmation } = useConfirmation();
  const [inscriptoFueraSorteo, setInscriptoFueraSorteo] = useState(null);
  const esAdmin = user?.role === 'administrador';

  // La fecha mostrada es la de creación del registro; las ediciones posteriores solo se indican en un tooltip.
  const formatDate = (inscripto) => {
    const fecha = inscripto.createdAt || inscripto.fechaInscripcion;
    return fecha ? new Date(fecha).toLocaleDateString('es-UY') : 'N/A';
  };

  const tituloModificacion = (inscripto) => {
    if (!inscripto.updatedAt) return undefined;
    const creado = new Date(inscripto.createdAt || inscripto.fechaInscripcion);
    const modificado = new Date(inscripto.updatedAt);
    // Se ignora la diferencia de unos segundos entre la creación y su primer guardado.
    if (!isNaN(creado) && modificado - creado < 60 * 1000) return undefined;
    return `Modificado por última vez el ${modificado.toLocaleDateString('es-UY')} a las ${modificado.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' })}`;
  };

  const renderEstadoBadge = (estado) => {
    const estadoActual = estado || 'pendiente';
    const badgeStyle = {
      padding: '4px 12px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: '600',
      textAlign: 'center',
      minWidth: '80px',
      display: 'inline-block'
    };

    if (estadoActual === 'finalizado') {
      return (
        <span style={{
          ...badgeStyle,
          backgroundColor: '#28a745',
          color: 'white'
        }}>
          FINALIZADO
        </span>
      );
    } else if (estadoActual === 'inconsistente') {
      return (
        <span style={{
          ...badgeStyle,
          backgroundColor: '#dc3545',
          color: 'white'
        }}>
          INCONSISTENTE
        </span>
      );
    } else {
      return (
        <span style={{
          ...badgeStyle,
          backgroundColor: '#ffc107',
          color: '#212529'
        }}>
          PENDIENTE
        </span>
      );
    }
  };

  const handleDelete = (id, inscripto) => {
    if (!canDelete(inscripto)) {
      return;
    }

    showConfirmation({
      title: "Eliminar inscripto",
      message: `¿Estás seguro de que deseas eliminar a ${inscripto.nombre1} ${inscripto.apellido1}? Esta acción no se puede deshacer.`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      type: "danger",
      onConfirm: async () => {
        try {
          await onDelete(id);
        } catch (error) {
          console.error('Error deleting inscripto:', error);
        }
      }
    });
  };

  // Lo ven todos los roles, también en solo lectura
  const renderMapaLink = (inscripto) => {
    const url = urlGoogleMaps(inscripto);
    if (!url) return null;
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="action-btn map-btn"
        title={tieneUbicacionExacta(inscripto) ? 'Ver ubicación en Google Maps' : 'Buscar el domicilio en Google Maps'}
        aria-label="Ver domicilio en Google Maps"
      >
        <i className="bi bi-geo-alt"></i>
      </a>
    );
  };

  const renderActions = (inscripto) => {
    const canEditThis = canEdit(inscripto);
    const canDeleteThis = canDelete(inscripto);

    // Si es visitado, no mostrar acciones
    if (user?.role === 'visitado') {
      return (
        <div className="actions-container">
          <span className="no-actions" title="Solo lectura">
            <i className="bi bi-eye"></i>
          </span>
          {renderMapaLink(inscripto)}
        </div>
      );
    }

    return (
      <div className="actions-container">
        {renderMapaLink(inscripto)}
        {/* Link real: permite abrir el formulario en otra pestaña con Cmd/Ctrl+click */}
        {canEditThis ? (
          <Link
            to={`/inscriptos/${inscripto.id}`}
            className="action-btn edit-btn"
            title="Editar"
            aria-label="Editar inscripción"
          >
            <i className="bi bi-pencil-square"></i>
          </Link>
        ) : (
          <button
            className="action-btn edit-btn disabled"
            title="No tienes permisos para editar"
            disabled
          >
            <i className="bi bi-pencil-square"></i>
          </button>
        )}
        {/* Fuera de sorteo: solo administradores */}
        {esAdmin && (
          <button
            onClick={() => setInscriptoFueraSorteo(inscripto)}
            className={`action-btn sorteo-btn${inscripto.fueraDeSorteo ? ' active' : ''}`}
            title={inscripto.fueraDeSorteo ? 'Fuera de sorteo (click para cambiar)' : 'Marcar fuera de sorteo'}
          >
            <i className="bi bi-slash-circle"></i>
          </button>
        )}
        {/* Only show delete button for administrators */}
        {user?.role === 'administrador' && (
          <button
            onClick={() => handleDelete(inscripto.id, inscripto)}
            className={`action-btn delete-btn ${!canDeleteThis ? 'disabled' : ''}`}
            title={canDeleteThis ? "Eliminar" : "No tienes permisos para eliminar"}
            disabled={!canDeleteThis}
          >
            <i className="bi bi-trash"></i>
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="table-container">
        <table className="data-table">
          <thead className="table-header">
            <tr>
              <th>N° Inscripción</th>
              <th>Nombre</th>
              <th>Cédula</th>
              <th>Fecha inscripción</th>
              <th className="center">Estado</th>
              <th className="center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="loading-cell">
                  <div className="loading-content">
                    <div className="loading-spinner"></div>
                    Cargando...
                  </div>
                </td>
              </tr>
            ) : currentInscriptos.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-cell">
                  {searchTerm ? 'No se encontraron inscriptos con ese nombre.' : 'No hay inscriptos.'}
                </td>
              </tr>
            ) : (
              currentInscriptos.map((inscripto) => (
                <tr key={inscripto.id} className="table-row">
                  <td className="table-cell secondary">
                    {inscripto.numeroInscripcion || 'N/A'}
                  </td>
                  <td className="table-cell">
                    {`${inscripto.nombre1 || ''} ${inscripto.nombre2 || ''} ${inscripto.apellido1 || ''} ${inscripto.apellido2 || ''}`.trim()}
                    {esAdmin && inscripto.fueraDeSorteo && (
                      <span
                        className="fuera-sorteo-badge"
                        title={inscripto.fueraDeSorteoNota || undefined}
                      >
                        Fuera de sorteo: {MOTIVOS_FUERA_DE_SORTEO[inscripto.fueraDeSorteoMotivo] || 'sin motivo'}
                      </span>
                    )}
                  </td>
                  <td className="table-cell secondary">
                    {inscripto.ci || 'N/A'}
                  </td>
                  <td className="table-cell tertiary" title={tituloModificacion(inscripto)}>
                    {formatDate(inscripto)}
                  </td>
                  <td className="table-cell center">
                    {renderEstadoBadge(inscripto.estado)}
                  </td>
                  <td className="table-cell center">
                    {renderActions(inscripto)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <FueraSorteoModal
        inscripto={inscriptoFueraSorteo}
        onClose={() => setInscriptoFueraSorteo(null)}
        onSave={onFueraDeSorteo}
      />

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
    </>
  );
};

export default InscriptosTable; 