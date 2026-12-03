import React from 'react';

const EstadoSummary = ({ inscriptos, mostrarFueraDeSorteo = false }) => {
  // Las inscripciones fuera de sorteo cuentan en el total pero no como pendientes ni finalizadas.
  const totalFueraDeSorteo = inscriptos.filter(i => i.fueraDeSorteo === true).length;
  const enSorteo = inscriptos.filter(i => i.fueraDeSorteo !== true);
  const totalPendientes = enSorteo.filter(i => (i.estado || 'pendiente') === 'pendiente').length;
  const totalFinalizadas = enSorteo.filter(i => i.estado === 'finalizado').length;

  return (
    <div className="estado-summary" style={{ 
      marginTop: '10px', 
      padding: '10px', 
      backgroundColor: '#f8f9fa', 
      borderRadius: '8px',
      display: 'flex',
      gap: '20px',
      fontSize: '14px'
    }}>
      <span>
        <strong>Total:</strong> {inscriptos.length} inscripciones
      </span>
      <span>
        <strong>Pendientes:</strong> {totalPendientes}
      </span>
      <span>
        <strong>Finalizadas:</strong> {totalFinalizadas}
      </span>
      {mostrarFueraDeSorteo && (
        <span>
          <strong>Fuera de sorteo:</strong> {totalFueraDeSorteo}
        </span>
      )}
    </div>
  );
};

export default EstadoSummary; 