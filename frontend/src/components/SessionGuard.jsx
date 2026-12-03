import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './SessionGuard.css';

const IDLE_MS = 2 * 60 * 60 * 1000; // inactividad antes de preguntar
const COUNTDOWN_S = 60; // segundos para responder antes de cerrar sesión
const REFRESH_EVERY_MS = 30 * 60 * 1000; // renovar el token mientras haya actividad
const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];

// Pregunta "¿Sigues aquí?" tras un período de inactividad y mantiene vivo el token
// mientras el usuario trabaja. Si no responde a tiempo, cierra la sesión.
const SessionGuard = () => {
  const { logout, refreshToken } = useAuth();
  const [secondsLeft, setSecondsLeft] = useState(null);

  const lastActivity = useRef(Date.now());
  const lastRefresh = useRef(Date.now());
  const deadline = useRef(null);
  const prompting = useRef(false);
  const refreshing = useRef(false);

  // Las funciones del contexto cambian en cada render; se guardan en refs
  const logoutRef = useRef(logout);
  const refreshRef = useRef(refreshToken);
  logoutRef.current = logout;
  refreshRef.current = refreshToken;

  const renovar = async () => {
    if (refreshing.current) return false;
    refreshing.current = true;
    try {
      const ok = await refreshRef.current();
      if (ok) lastRefresh.current = Date.now();
      return ok;
    } finally {
      refreshing.current = false;
    }
  };

  const cerrarPorInactividad = () => {
    prompting.current = false;
    sessionStorage.setItem('sessionExpired', 'inactividad');
    logoutRef.current();
  };

  useEffect(() => {
    const onActivity = () => {
      // Con el aviso abierto hay que responder explícitamente
      if (!prompting.current) lastActivity.current = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const timer = setInterval(() => {
      const now = Date.now();

      if (prompting.current) {
        const restante = Math.ceil((deadline.current - now) / 1000);
        if (restante <= 0) {
          cerrarPorInactividad();
        } else {
          setSecondsLeft(restante);
        }
        return;
      }

      const inactivo = now - lastActivity.current;
      if (inactivo >= IDLE_MS) {
        prompting.current = true;
        deadline.current = now + COUNTDOWN_S * 1000;
        setSecondsLeft(COUNTDOWN_S);
      } else if (inactivo < REFRESH_EVERY_MS && now - lastRefresh.current >= REFRESH_EVERY_MS) {
        renovar();
      }
    }, 1000);

    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seguirAqui = async () => {
    const ok = await renovar();
    if (!ok) {
      // Token ya vencido o servidor inaccesible: no hay forma de seguir
      sessionStorage.setItem('sessionExpired', '1');
      logoutRef.current();
      return;
    }
    lastActivity.current = Date.now();
    prompting.current = false;
    setSecondsLeft(null);
  };

  if (secondsLeft === null) return null;

  return (
    <div className="session-guard-overlay" role="alertdialog" aria-modal="true" aria-labelledby="session-guard-title">
      <div className="session-guard-modal">
        <h5 id="session-guard-title">¿Sigues aquí?</h5>
        <p>
          Llevás un rato sin actividad. Por seguridad vamos a cerrar tu sesión en{' '}
          <strong>{secondsLeft}</strong> {secondsLeft === 1 ? 'segundo' : 'segundos'}.
        </p>
        <div className="session-guard-actions">
          <button type="button" className="btn btn-outline-secondary" onClick={cerrarPorInactividad}>
            Cerrar sesión
          </button>
          <button type="button" className="btn btn-primary" onClick={seguirAqui} autoFocus>
            Sigo aquí
          </button>
        </div>
      </div>
    </div>
  );
};

export default SessionGuard;
