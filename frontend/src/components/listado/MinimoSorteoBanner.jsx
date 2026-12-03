import React from 'react';
import {
  MINIMO_SORTEO,
  MINIMO_SORTEO_POR_GENERO,
  contarParticipantesSorteo
} from '../../utils/minimoSorteo';

// Cartel amarillo que avisa que ya se alcanzó el mínimo de participantes
// para hacer el sorteo. No se muestra mientras no se llegue al mínimo.
const MinimoSorteoBanner = ({ inscriptos }) => {
  const { total, varones, ninas } = contarParticipantesSorteo(inscriptos);

  if (total < MINIMO_SORTEO) return null;

  return (
    <div className="minimo-sorteo-banner" role="status">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
      <div>
        <strong>Ya llegamos al mínimo de inscriptos para el sorteo</strong>
        <span>
          {total} participantes (mínimo {MINIMO_SORTEO}): {varones} varones y {ninas} niñas
          {' '}(objetivo: {MINIMO_SORTEO_POR_GENERO} y {MINIMO_SORTEO_POR_GENERO}, más o menos).
        </span>
      </div>
    </div>
  );
};

export default MinimoSorteoBanner;
