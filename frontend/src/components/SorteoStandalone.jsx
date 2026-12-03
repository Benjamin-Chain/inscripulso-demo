import React, { useState, useEffect } from 'react';
import './Sorteo.css';
import logo from '../assets/logo.png';

const SorteoStandalone = () => {
  const [sorteoState, setSorteoState] = useState({
    isActive: false,
    currentStage: null,
    currentIndex: 0,
    selectedCount: 0,
    suplentesCount: 0
  });
  const [participante, setParticipante] = useState(null);
  const [estadisticas, setEstadisticas] = useState(null);
  const [selectedParticipantes, setSelectedParticipantes] = useState([]);
  const [participantesData, setParticipantesData] = useState({
    principales: [],
    suplentes: { varones: [], nenas: [] },
    totales: { principales: 0, suplentes: 0, total: 0 }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  const loadSorteoStatus = async () => {
    try {
      const response = await fetch('/api/sorteo/status');
      const data = await response.json();
      
      if (response.ok) {
        setSorteoState(data);
        // Solo cargar datos si hay un sorteo activo
        if (data.isActive) {
          loadParticipantesData();
        }
      }
    } catch (err) {
      console.error('Error loading sorteo status:', err);
    }
  };

  useEffect(() => {
    loadSorteoStatus();
  }, []);

  const startSorteo = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/sorteo/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        setEstadisticas(data.estadisticas);
        setSorteoState(prev => ({ ...prev, isActive: true }));
        setMessage('');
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
      const response = await fetch('/api/sorteo/next');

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
        }
        // Refresh participants data
        await loadParticipantesData();
      } else {
        setError(data.error || 'Error al obtener participante');
      }
    } catch (err) {
      setError('Error de conexión');
    }
  };

  const loadParticipantesData = async () => {
    try {
      const response = await fetch('/api/sorteo/participants');
      const data = await response.json();
      
      if (response.ok) {
        setParticipantesData(data);
        // Update selectedParticipantes for backward compatibility
        setSelectedParticipantes(data.participantes);
      }
    } catch (err) {
      console.error('Error loading participants data:', err);
    }
  };


  const confirmSelection = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/sorteo/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          participante: participante
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSorteoState(prev => ({ 
          ...prev, 
          selectedCount: data.selectedCount,
          suplentesCount: data.suplentesCount || 0
        }));
                
        // Load updated participants data from backend
        await loadParticipantesData();
        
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
          'Content-Type': 'application/json'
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
          suplentesCount: 0
        }));
        setParticipante(null);
        setEstadisticas(null);
        setSelectedParticipantes([]);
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
    <div className="sorteo-standalone">
      <div className="sorteo-container">

        {/* Lista completa de participantes sorteados - AHORA ARRIBA */}
        {participantesData.totales.total > 0 && (
          <div className="sorteo-resultados-completos">
            <div className="resultados-header">
              <h2>Bienvenidos</h2>
              <div className="resultados-subtitle">Ingresos 2026</div>
              <div className="resultados-total">{participantesData.totales.total}</div>
            </div>
            
            <div className="resultados-categorias">
              {/* Principales - Lado a lado */}
              <div className="resultados-categorias-principales">
                {/* Niñas Titulares */}
                {participantesData.principales.filter(p => p.sexo === 'F').length > 0 && (
                  <div className="categoria-ninas">
                    <div className="categoria-header">
                      <h3>Tenemos {participantesData.principales.filter(p => p.sexo === 'F').length} Niñas Titulares</h3>
                    </div>
                    <div className="lista-participantes">
                      {participantesData.principales
                        .filter(p => p.sexo === 'F')
                        .map((participante, index) => (
                          <div key={index} className="participante-item">
                            {String(participante.numeroInscripcion).padStart(3, '0')} - {participante.nombreCompleto}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Varones Titulares */}
                {participantesData.principales.filter(p => p.sexo === 'M').length > 0 && (
                  <div className="categoria-varones">
                    <div className="categoria-header">
                      <h3>Tenemos {participantesData.principales.filter(p => p.sexo === 'M').length} Varones Titulares</h3>
                    </div>
                    <div className="lista-participantes">
                      {participantesData.principales
                        .filter(p => p.sexo === 'M')
                        .map((participante, index) => (
                          <div key={index} className="participante-item">
                            {String(participante.numeroInscripcion).padStart(3, '0')} - {participante.nombreCompleto}
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Suplentes - Lado a lado */}
              {(participantesData.suplentes.nenas.length > 0 || participantesData.suplentes.varones.length > 0) && (
                <div className="resultados-categorias-suplentes">
                  {/* Niñas Suplentes */}
                  {participantesData.suplentes.nenas.length > 0 && (
                    <div className="categoria-ninas-suplentes">
                      <div className="categoria-header">
                        <h3>Tenemos {participantesData.suplentes.nenas.length} Niñas Suplentes</h3>
                      </div>
                      <div className="lista-participantes">
                        {participantesData.suplentes.nenas.map((participante, index) => (
                          <div key={index} className="participante-item">
                            {String(participante.numeroInscripcion).padStart(3, '0')} - {participante.nombreCompleto}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Varones Suplentes */}
                  {participantesData.suplentes.varones.length > 0 && (
                    <div className="categoria-varones-suplentes">
                      <div className="categoria-header">
                        <h3>Tenemos {participantesData.suplentes.varones.length} Varones Suplentes</h3>
                      </div>
                      <div className="lista-participantes">
                        {participantesData.suplentes.varones.map((participante, index) => (
                          <div key={index} className="participante-item">
                            {String(participante.numeroInscripcion).padStart(3, '0')} - {participante.nombreCompleto}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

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
                  <span className="stat-label">Principales:</span>
                  <span className="stat-value">{sorteoState.selectedCount}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Suplentes:</span>
                  <span className="stat-value">{sorteoState.suplentesCount}</span>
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
                <div className="stat-number">{estadisticas.gruposHermanos}</div>
                <div className="stat-label">Grupos de hermanos</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{estadisticas.hermanosPrimaria}</div>
                <div className="stat-label">Hermanos con hermanos en Primaria</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{estadisticas.comunes}</div>
                <div className="stat-label">Participantes individuales</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{estadisticas.total}</div>
                <div className="stat-label">Total de inscriptos</div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default SorteoStandalone;
