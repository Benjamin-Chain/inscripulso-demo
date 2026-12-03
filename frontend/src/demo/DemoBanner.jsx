import React, { useEffect, useState } from 'react';
import { DEMO_NOTICE_EVENT } from './backend';
import { resetDb } from './store';
import './DemoBanner.css';

// Aviso fijo de la demo: deja claro que los datos son ficticios y permite volver a empezar.
export default function DemoBanner() {
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const onNotice = (event) => setAviso(event.detail);
    window.addEventListener(DEMO_NOTICE_EVENT, onNotice);
    return () => window.removeEventListener(DEMO_NOTICE_EVENT, onNotice);
  }, []);

  const restablecer = () => {
    resetDb();
    sessionStorage.clear();
    window.location.reload();
  };

  return (
    <div className="demo-banner" role="note">
      <div className="demo-banner-row">
        <i className="bi bi-info-circle" aria-hidden="true"></i>
        <span>Demo con datos ficticios: todo se guarda solo en tu navegador.</span>
        <button type="button" onClick={restablecer}>Restablecer datos</button>
      </div>
      {aviso && (
        <div className="demo-banner-aviso">
          <span>{aviso}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setAviso('')}>
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
      )}
    </div>
  );
}
