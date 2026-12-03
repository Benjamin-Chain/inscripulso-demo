import React from 'react';
import ToggleFilter from './ToggleFilter';

const FiltersSection = ({
  searchTerm,
  setSearchTerm,
  showMyInscriptions,
  setShowMyInscriptions,
  estadoFilter,
  setEstadoFilter,
  canShowMyInscriptions,
  // Filtro por "fuera de sorteo" (solo admin): si no se pasa, no se muestra.
  showSorteoFilter,
  sorteoFilter,
  setSorteoFilter,
  // Selector de año archivado (solo admin). Si no se pasan estas props,
  // el selector simplemente no se muestra (comportamiento actual intacto).
  showAnioSelector,
  anioSeleccionado,
  anioActivo,
  aniosDisponibles,
  setAnioSeleccionado
}) => {
  return (
    <div className="filters-container">
      <div className="filters-content">
        {/* Search Input */}
        <div className="search-container">
          <div className="search-input-wrapper">
            <i className="bi bi-search search-icon"></i>
            <input
              type="text"
              placeholder="Buscar por nombre o cédula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        {/* Toggle Filter - Solo mostrar para voluntarios */}
        {canShowMyInscriptions && (
          <ToggleFilter
            showMyInscriptions={showMyInscriptions}
            setShowMyInscriptions={setShowMyInscriptions}
          />
        )}

        {/* Estado Filter */}
        <div className="estado-filter">
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            className="estado-select"
          >
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="finalizado">Finalizados</option>
          </select>
        </div>

        {/* Filtro de sorteo (solo admin) */}
        {showSorteoFilter && (
          <div className="estado-filter">
            <select
              value={sorteoFilter}
              onChange={(e) => setSorteoFilter(e.target.value)}
              className="estado-select"
              title="Filtrar por participación en el sorteo"
            >
              <option value="">Todos (sorteo)</option>
              <option value="en">Participan del sorteo</option>
              <option value="fuera">Fuera de sorteo</option>
            </select>
          </div>
        )}

        {/* Selector de año (solo admin). Siempre visible para admin, aunque
            todavía no haya años archivados: apenas se cree uno nuevo
            aparece solo, sin tocar código. */}
        {showAnioSelector && (
          <div className="anio-filter">
            <select
              value={anioSeleccionado || anioActivo || ''}
              onChange={(e) => setAnioSeleccionado(parseInt(e.target.value, 10))}
              className="estado-select"
              title="Ver inscripciones de otro año"
            >
              {(aniosDisponibles && aniosDisponibles.length > 0 ? aniosDisponibles : [anioActivo].filter(Boolean)).map((anio) => (
                <option key={anio} value={anio}>
                  {anio === anioActivo ? `${anio} (activo)` : `${anio} (archivado)`}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};

export default FiltersSection;