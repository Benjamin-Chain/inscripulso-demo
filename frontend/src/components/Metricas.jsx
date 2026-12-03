import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { storageService } from '../services/storageService';
import './Metricas.css';

// Fecha local en formato YYYY-MM-DD (el que esperan los <input type="date">
// y el backend). No se usa toISOString porque convierte a UTC.
const toInputDate = (date) => {
  const mes = String(date.getMonth() + 1).padStart(2, '0');
  const dia = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mes}-${dia}`;
};

const INGRESO_HERMANO_ETIQUETAS = { sorteo: 'Por sorteo', directo: 'Directamente' };

const Metricas = () => {
  const { getApiHeaders, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [voluntariosMetricas, setVoluntariosMetricas] = useState([]);
  const [inscripcionesPorDia, setInscripcionesPorDia] = useState([]);
  const [inscripcionesAdicionales, setInscripcionesAdicionales] = useState({ totalAdicionales: 0, detalles: [], conHermanosCentro: [], conHermanosCentroCount: 0, hermanosCentroPorIngreso: { sorteo: 0, directo: 0, sinDato: 0 } });
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  // Selector de año archivado (solo tiene efecto para administradores).
  const [anioSeleccionado, setAnioSeleccionado] = useState(null);
  const [aniosInfo, setAniosInfo] = useState(null); // { anios: [...], anioActivo }

  const esAdmin = user?.role === 'administrador';
  const anioActivo = aniosInfo?.anioActivo;
  const viendoArchivado = Boolean(anioSeleccionado && anioActivo && anioSeleccionado !== anioActivo);

  useEffect(() => {
    // Rango por defecto: ultimos 30 dias, en fecha local (toISOString usa UTC
    // y a la noche adelanta un dia).
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 30);

    const desde = toInputDate(startDate);
    const hasta = toInputDate(endDate);

    setFechaInicio(desde);
    setFechaFin(hasta);

    // Se pasan explicitamente: el state todavia no se actualizo en este render.
    fetchMetricas(desde, hasta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Años disponibles para el selector. Solo admin: /inscriptos/anios y el
  // filtro ?anio= son admin-only. No se vuelve a pedir metricas aca porque
  // el año activo es justamente lo que ya trajo el fetch inicial.
  useEffect(() => {
    if (user?.role !== 'administrador') return;
    let cancelado = false;
    storageService.getAniosDisponibles().then((info) => {
      if (!cancelado && info?.success) {
        setAniosInfo(info);
        setAnioSeleccionado((actual) => actual ?? info.anioActivo);
      }
    });
    return () => { cancelado = true; };
  }, [user]);

  // Al cambiar de año se limpia el rango de fechas y se consulta todo ese
  // año, sin tener que apretar Actualizar.
  //
  // Ojo: el año de la coleccion es el año de CAMPAÑA, no el de la fecha de
  // inscripcion (las inscripciones de la campaña 2027 se cargaron en 2026).
  // Por eso no se puede reencuadrar a "1/1 al 31/12 del año elegido": el
  // filtro correcto por defecto es no filtrar por fecha.
  const handleAnioChange = (nuevoAnio) => {
    setAnioSeleccionado(nuevoAnio);
    setFechaInicio('');
    setFechaFin('');
    fetchMetricas('', '', nuevoAnio);
  };

  const fetchMetricas = async (desde = fechaInicio, hasta = fechaFin, anio = anioSeleccionado) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (desde) params.append('fechaInicio', desde);
      if (hasta) params.append('fechaFin', hasta);
      // El backend ignora ?anio= si el usuario no es administrador.
      if (anio) params.append('anio', anio);

      const [voluntariosResponse, inscripcionesResponse, adicionalesResponse] = await Promise.all([
        fetch(`/api/metricas/voluntarios?${params.toString()}`, {
          headers: getApiHeaders()
        }),
        fetch(`/api/metricas/inscripciones-por-dia?${params.toString()}`, {
          headers: getApiHeaders()
        }),
        fetch(`/api/metricas/inscripciones-adicionales?${params.toString()}`, {
          headers: getApiHeaders()
        })
      ]);

      if (!voluntariosResponse.ok || !inscripcionesResponse.ok || !adicionalesResponse.ok) {
        throw new Error('Error al cargar las métricas');
      }

      const voluntariosData = await voluntariosResponse.json();
      const inscripcionesData = await inscripcionesResponse.json();
      const adicionalesData = await adicionalesResponse.json();

      setVoluntariosMetricas(voluntariosData);
      setInscripcionesPorDia(inscripcionesData);
      setInscripcionesAdicionales(adicionalesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltroChange = () => {
    fetchMetricas();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';

    // 'YYYY-MM-DD' se parsea como UTC y al mostrarlo en UTC-3 retrocede un
    // dia. Se arma la fecha en hora local en vez de sumarle un dia a mano.
    const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(dateString);
    const date = soloFecha
      ? new Date(...dateString.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))))
      : new Date(dateString);

    return date.toLocaleDateString('es-UY');
  };

  const getVoluntarioEficiencia = (voluntario) => {
    const totalInscripciones = voluntario.totalInscripciones;
    const diasActivos = voluntario.diasActivos;
    
    // Si no hay días activos, retornar solo el total
    if (!diasActivos || diasActivos === 0) return totalInscripciones.toFixed(0);
    return (totalInscripciones / diasActivos).toFixed(2);
  };

  const getTotalInscripciones = () => {
    return inscripcionesPorDia.reduce((total, dia) => total + dia.cantidad, 0);
  };

  const getPromedioDiario = () => {
    if (inscripcionesPorDia.length === 0) return 0;
    return (getTotalInscripciones() / inscripcionesPorDia.length).toFixed(2);
  };

  if (loading) {
    return (
      <div className="metricas-container">
        <div className="metricas-header">
          <h1><i className="bi bi-graph-up"></i> Métricas del Sistema</h1>
        </div>
        <div className="loading-container">
          <div className="metricas-spinner" role="status" aria-label="Cargando"></div>
          <p>Cargando métricas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="metricas-container">
        <div className="metricas-header">
          <h1><i className="bi bi-graph-up"></i> Métricas del Sistema</h1>
        </div>
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle"></i>
          Error: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="metricas-container">
      <div className="metricas-header">
        <h1><i className="bi bi-graph-up"></i> Métricas del Sistema</h1>
        <p>Análisis de rendimiento y estadísticas de inscripciones</p>
      </div>

      {/* Filtros de fecha */}
      <div className="metricas-filtros">
        <div className="filtros-row">
          <div className="filtro-item">
            <label htmlFor="fechaInicio">Fecha Inicio:</label>
            <input
              type="date"
              id="fechaInicio"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="form-control"
            />
          </div>
          <div className="filtro-item">
            <label htmlFor="fechaFin">Fecha Fin:</label>
            <input
              type="date"
              id="fechaFin"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="form-control"
            />
          </div>
          {/* Selector de año (solo admin). Aunque todavia no haya años
              archivados se muestra: apenas se cree uno aparece solo. */}
          {esAdmin && anioActivo && (
            <div className="filtro-item">
              <label htmlFor="anioMetricas">Año:</label>
              <select
                id="anioMetricas"
                value={anioSeleccionado || anioActivo}
                onChange={(e) => handleAnioChange(parseInt(e.target.value, 10))}
                className="form-control"
                title="Ver métricas de otro año"
              >
                {(aniosInfo?.anios?.length ? aniosInfo.anios : [anioActivo]).map((anio) => (
                  <option key={anio} value={anio}>
                    {anio === anioActivo ? `${anio} (activo)` : `${anio} (archivado)`}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button 
            onClick={handleFiltroChange}
            className="btn btn-primary"
          >
            <i className="bi bi-search"></i> Actualizar
          </button>
        </div>
        {viendoArchivado && (
          <div className="alert alert-warning mt-2 mb-0">
            <i className="bi bi-archive"></i> Estás viendo las métricas del año archivado {anioSeleccionado} (el año activo es {anioActivo}).
            Al cambiar de año se limpia el rango de fechas para mostrar la campaña completa: tené en cuenta que las
            inscripciones de una campaña se cargan durante el año anterior.
          </div>
        )}
      </div>

      {/* Resumen general */}
      <div className="metricas-resumen">
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-people-fill"></i>
          </div>
          <div className="resumen-content">
            <h3>{voluntariosMetricas.length}</h3>
            <p>Usuarios que Cargaron</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-file-earmark-plus"></i>
          </div>
          <div className="resumen-content">
            <h3>{getTotalInscripciones()}</h3>
            <p>Total Inscripciones</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-graph-up-arrow"></i>
          </div>
          <div className="resumen-content">
            <h3>{getPromedioDiario()}</h3>
            <p>Promedio Diario</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-plus-circle-fill"></i>
          </div>
          <div className="resumen-content">
            <h3>{inscripcionesAdicionales.totalAdicionales}</h3>
            <p>Inscripciones Adicionales</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-people-fill"></i>
          </div>
          <div className="resumen-content">
            <h3>{inscripcionesAdicionales.conHermanosCentroCount || 0}</h3>
            <p>Con Hermanos en el centro</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-shuffle"></i>
          </div>
          <div className="resumen-content">
            <h3>{inscripcionesAdicionales.hermanosCentroPorIngreso?.sorteo || 0}</h3>
            <p>Hermanos en el centro que entraron por sorteo</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-door-open-fill"></i>
          </div>
          <div className="resumen-content">
            <h3>{inscripcionesAdicionales.hermanosCentroPorIngreso?.directo || 0}</h3>
            <p>Hermanos en el centro que entraron directamente</p>
          </div>
        </div>
        <div className="resumen-card">
          <div className="resumen-icon">
            <i className="bi bi-question-circle-fill"></i>
          </div>
          <div className="resumen-content">
            <h3>{inscripcionesAdicionales.hermanosCentroPorIngreso?.sinDato || 0}</h3>
            <p>Hermanos en el centro sin forma de ingreso</p>
          </div>
        </div>
      </div>

      {/* Métricas de voluntarios */}
      <div className="metricas-section">
        <h2><i className="bi bi-person-check"></i> Usuarios con Más Inscripciones</h2>
        <div className="metricas-table-container">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Total Inscripciones</th>
                <th>Eficiencia (inscripciones/día)</th>
                <th>Primera Inscripción</th>
                <th>Última Inscripción</th>
              </tr>
            </thead>
            <tbody>
              {voluntariosMetricas.map((voluntario, index) => (
                <tr key={voluntario._id}>
                  <td>
                    <div className="voluntario-info">
                      <strong>{voluntario.nombre}</strong>
                      <small className="text-muted d-block">{voluntario.username}</small>
                    </div>
                  </td>
                  <td>
                    <span className="metricas-badge metricas-badge--primary">{voluntario.totalInscripciones}</span>
                  </td>
                  <td>
                    <span className="eficiencia-badge">
                      {getVoluntarioEficiencia(voluntario)}
                    </span>
                  </td>
                  <td>{new Date(voluntario.primerInscripcion).toLocaleDateString('es-UY')}</td>
                  <td>{new Date(voluntario.ultimaInscripcion).toLocaleDateString('es-UY')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Métricas de inscripciones por día */}
      <div className="metricas-section">
        <h2><i className="bi bi-calendar-check"></i> Inscripciones por Día</h2>
        <div className="metricas-chart-container">
          <div className="chart-container">
            {inscripcionesPorDia.map((dia, index) => {
              const maxInscripciones = Math.max(...inscripcionesPorDia.map(d => d.cantidad));
              const proporcion = maxInscripciones > 0 ? dia.cantidad / maxInscripciones : 0;

              return (
                <div key={index} className="chart-bar">
                  <div className="bar-track">
                    <div className="bar-value">{dia.cantidad}</div>
                    <div
                      className="bar"
                      style={{ height: `calc((100% - 1.75rem) * ${proporcion})` }}
                      title={`${formatDate(dia.fecha)}: ${dia.cantidad} inscripciones`}
                    >
                    </div>
                  </div>
                  <div className="bar-label">{formatDate(dia.fecha)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabla detallada de inscripciones por día */}
      <div className="metricas-section">
        <h3>Detalle por Día</h3>
        <div className="metricas-table-container">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cantidad de Inscripciones</th>
                <th>Porcentaje del Total</th>
              </tr>
            </thead>
            <tbody>
              {inscripcionesPorDia.map((dia, index) => {
                const porcentaje = getTotalInscripciones() > 0 
                  ? ((dia.cantidad / getTotalInscripciones()) * 100).toFixed(1)
                  : 0;
                
                return (
                  <tr key={index}>
                    <td>{formatDate(dia.fecha)}</td>
                    <td>
                      <span className="metricas-badge metricas-badge--success">{dia.cantidad}</span>
                    </td>
                    <td>{porcentaje}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla de inscripciones adicionales */}
      <div className="metricas-section">
        <h2><i className="bi bi-list-check"></i> Inscripciones Adicionales (Dobles, Triples, etc.)</h2>
        <div className="metricas-table-container">
          <table className="table table-striped">
            <thead>
              <tr>
                <th># Inscripción</th>
                <th>Nombre</th>
                <th>Cantidad Hermanos</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {inscripcionesAdicionales.detalles.map((inscripcion, index) => (
                <tr key={index}>
                  <td>
                    <span className="metricas-badge metricas-badge--primary">{inscripcion.numeroInscripcion}</span>
                  </td>
                  <td>{inscripcion.nombreCompleto}</td>
                  <td>
                    <span className="metricas-badge metricas-badge--info">{inscripcion.cantidadHermanos}</span>
                  </td>
                  <td>{formatDate(inscripcion.fechaInscripcion)}</td>
                </tr>
              ))}
              {inscripcionesAdicionales.detalles.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center text-muted">
                    No hay inscripciones adicionales en el período seleccionado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla de inscripciones con hermanos en el centro */}
      <div className="metricas-section">
        <h2><i className="bi bi-people-fill"></i> Con Hermanos en Primaria del centro</h2>
        <div className="metricas-table-container">
          <table className="table table-striped">
            <thead>
              <tr>
                <th># Inscripción</th>
                <th>Nombre</th>
                <th>Cantidad Hermanos</th>
                <th>Hermanos</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {inscripcionesAdicionales.conHermanosCentro.map((inscripcion, index) => (
                <tr key={index}>
                  <td>
                    <span className="metricas-badge metricas-badge--primary">{inscripcion.numeroInscripcion}</span>
                  </td>
                  <td>{inscripcion.nombreCompleto}</td>
                  <td>
                    <span className="metricas-badge metricas-badge--success">{inscripcion.cantidadHermanos}</span>
                  </td>
                  <td>
                    {inscripcion.hermanosInscriben && inscripcion.hermanosInscriben.length > 0 ? (
                      <div>
                        {inscripcion.hermanosInscriben.map((hermano, idx) => (
                          <div key={idx} className="text-muted small">
                            • {hermano.nombre} ({hermano.nivel || 'N/A'}°{hermano.grupo || 'N/A'})
                            {INGRESO_HERMANO_ETIQUETAS[hermano.ingreso] && ` · ${INGRESO_HERMANO_ETIQUETAS[hermano.ingreso]}`}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td>{formatDate(inscripcion.fechaInscripcion)}</td>
                </tr>
              ))}
              {inscripcionesAdicionales.conHermanosCentro.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-muted">
                    No hay inscripciones con hermanos en Primaria del centro en el período seleccionado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Metricas;
