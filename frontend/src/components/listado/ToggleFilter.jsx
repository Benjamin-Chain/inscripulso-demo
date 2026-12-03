import React from 'react';
import { useToggleIndicator } from '../../hooks/useToggleIndicator';

const ToggleFilter = ({ showMyInscriptions, setShowMyInscriptions }) => {
  const { indicatorStyle, btnLeftRef, btnRightRef } = useToggleIndicator(showMyInscriptions);

  return (
    <div className="toggle-filter">
      <div className="toggle-buttons">
        <div 
          className="toggle-indicator" 
          style={indicatorStyle}
        ></div>
        <button
          ref={btnLeftRef}
          className={`toggle-btn ${showMyInscriptions ? 'active' : ''}`}
          onClick={() => setShowMyInscriptions(true)}
        >
          Mis inscripciones
        </button>
        <button
          ref={btnRightRef}
          className={`toggle-btn ${!showMyInscriptions ? 'active' : ''}`}
          onClick={() => setShowMyInscriptions(false)}
        >
          Todos
        </button>
      </div>
    </div>
  );
};

export default ToggleFilter; 