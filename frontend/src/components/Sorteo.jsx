import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './Sorteo.css';

const Sorteo = () => {
  const { user } = useAuth();
  const [sorteoState, setSorteoState] = useState({
    isActive: false,
    currentStage: null,
    currentIndex: 0,
    selectedCount: 0
  });
  const [participante, setParticipante] = useState(null);
  const [estadisticas, setEstadisticas] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  // Check if user is admin
  if (user?.role !== 'administrador') {
    return (
      <div className="sorteo-container">
        <div className="access-denied">
          <h2>Acceso Denegado</h2>
          <p>Solo los administradores pueden acceder al sistema de sorteo.</p>
        </div>
      </div>
    );
  }

  const startSorteo = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/sorteo/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setEstadisticas(data.estadisticas);
        setSorteoState(prev => ({ ...prev, isActive: true }));
        setMessage('Sorteo iniciado correctamente');
        // Get first participant
        await getNextParticipant();
      } else {
        setError(data.error || 'Error al iniciar el sorteo');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const getNextParticipant = async () => {
    try {
      const response = await fetch('/api/sorteo/next', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        if (data.participante) {
          setParticipante(data.participante);
          setSorteoState(prev => ({
            ...prev,
            currentStage: data.stage,
            currentIndex: data.index
          }));
        } else {
          setParticipante(null);
          setMessage('Sorteo completado');
        }
      } else {
        setError(data.error || 'Error al obtener participante');
      }
    } catch (err) {
      setError('Error de conexión');
    }
  };


  const confirmSelection = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/sorteo/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          participante: participante
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSorteoState(prev => ({ 
          ...prev, 
          selectedCount: data.selectedCount
        }));
        setMessage(`Participante seleccionado (${data.selectedCount} total)`);
        // Get next participant
        await getNextParticipant();
      } else {
        setError(data.error || 'Error al confirmar selección');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const endSorteo = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/sorteo/end', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setSorteoState(prev => ({ 
          ...prev, 
          isActive: false,
          currentStage: null,
          currentIndex: 0,
          selectedCount: 0,
          exteriorButtonPressed: false
        }));
        setParticipante(null);
        setEstadisticas(null);
        setMessage('Sorteo finalizado');
      } else {
        setError(data.error || 'Error al finalizar sorteo');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const getStageName = (stage) => {
    switch (stage) {
      case 'hermanos_juntos':
        return 'Etapa 1: Grupos de Hermanos';
      case 'hermanos_primaria':
        return 'Etapa 2: Hermanos con hermanos en Primaria';
      case 'comun':
        return 'Etapa 3: Sorteo Individual (Balanceado)';
      case 'suplentes':
        return 'Etapa 4: Suplentes';
      default:
        return 'Sorteo';
    }
  };

  return (
    <div className="sorteo-container">
      <div className="sorteo-header">
        <img 
          src="/assets/logo.png" 
          alt="Centro Educativo Demo" 
          className="sorteo-logo"
        />
        <h1>Sistema de Sorteo</h1>
        <p>Centro Educativo Demo</p>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {message && (
        <div className="alert alert-success">
          {message}
        </div>
      )}

      {!sorteoState.isActive ? (
        <div className="sorteo-start">
          <h2>Iniciar Sorteo</h2>
          <p>Presione el botón para comenzar el sorteo de inscriptos.</p>
          <button 
            className="btn btn-primary btn-lg"
            onClick={startSorteo}
            disabled={loading}
          >
            {loading ? 'Iniciando...' : 'Iniciar Sorteo'}
          </button>
        </div>
      ) : (
        <div className="sorteo-active">
          {/* Para mostrar la sección "Sorteo en Progreso", cambiar display: 'none' por display: 'block' */}
          <div className="sorteo-info" style={{display: 'none'}}>
            <h2>Sorteo en Progreso</h2>
            <div className="sorteo-stats">
              <div className="stat-item">
                <span className="stat-label">Etapa:</span>
                <span className="stat-value">{getStageName(sorteoState.currentStage)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Seleccionados:</span>
                <span className="stat-value">{sorteoState.selectedCount}</span>
              </div>
            </div>
          </div>

          {participante ? (
            <div className="participante-display">
              <div className="participante-info">
                <div className="participante-number">
                  Número de Inscripción: {participante.numeroInscripcion}
                </div>
                <div className="participante-name">
                  {participante.nombreCompleto}
                </div>
                {participante.esGrupo && (
                  <div className="participante-group">
                    <strong>Grupo de hermanos:</strong>
                    {participante.grupo.map((hermano, index) => (
                      <div key={index} className="hermano-item">
                        {hermano.nombreCompleto}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sorteo-controls">
                <button 
                  className="btn btn-success btn-lg"
                  onClick={confirmSelection}
                  disabled={loading}
                >
                  {loading ? 'Confirmando...' : 'Confirmar Selección'}
                </button>
              </div>
            </div>
          ) : (
            <div className="sorteo-completed">
              <h3>Sorteo Completado</h3>
              <p>No hay más participantes para sortear.</p>
              <button 
                className="btn btn-primary"
                onClick={endSorteo}
                disabled={loading}
              >
                {loading ? 'Finalizando...' : 'Finalizar Sorteo'}
              </button>
            </div>
          )}

        </div>
      )}

      {estadisticas && (
        <div className="sorteo-estadisticas" style={{display: 'none'}}>
          {/* Para mostrar las "Estadísticas del Sorteo", cambiar display: 'none' por display: 'block' */}
          <h3>Estadísticas del Sorteo</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">{estadisticas.hermanosPrimaria}</div>
              <div className="stat-label">Hermanos con hermanos en Primaria</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{estadisticas.gruposHermanos}</div>
              <div className="stat-label">Grupos de hermanos</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{estadisticas.comunes}</div>
              <div className="stat-label">Participantes comunes</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{estadisticas.total}</div>
              <div className="stat-label">Total de inscriptos</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sorteo;
