import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { storageService } from '../services/storageService';
import { useInscriptos } from '../hooks/useInscriptos';
import { useFilters } from '../hooks/useFilters';
import { usePagination } from '../hooks/usePagination';
import { useAlert } from '../hooks/useAlert';
import BootstrapAlert from './common/BootstrapAlert';
import FiltersSection from './listado/FiltersSection';
import InscriptosTable from './listado/InscriptosTable';
import PaginationComponent from './listado/PaginationComponent';
import EstadoSummary from './listado/EstadoSummary';
import MinimoSorteoBanner from './listado/MinimoSorteoBanner';
import './FormStyles.css';
import './Listado.css';

const Listado = () => {
  const { user, canEdit } = useAuth();

  // State for actions dropdown
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  // Selector de año archivado (solo tiene efecto para administradores)
  const [anioSeleccionado, setAnioSeleccionado] = useState(null);
  const [aniosInfo, setAniosInfo] = useState(null); // { anios: [...], anioActivo }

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

  // Custom hooks
  // Si el admin eligió un año distinto al activo, se lo pasamos al hook
  // para que pida ese año archivado; si no, undefined = año activo (default).
  const anioParaConsulta = user?.role === 'administrador' && anioSeleccionado && anioSeleccionado !== aniosInfo?.anioActivo
    ? anioSeleccionado
    : undefined;
  const { inscriptos, loading, deleteInscripto, actualizarInscripto } = useInscriptos(anioParaConsulta);
  const { 
    searchTerm, 
    setSearchTerm, 
    showMyInscriptions, 
    setShowMyInscriptions, 
    estadoFilter, 
    setEstadoFilter, 
    sorteoFilter,
    setSorteoFilter,
    filteredInscriptos 
  } = useFilters(inscriptos, user?.username);
  
  const { 
    currentPage, 
    setCurrentPage, 
    totalPages, 
    currentItems, 
    startIndex, 
    endIndex, 
    resetPage, 
    getPageNumbers 
  } = usePagination(filteredInscriptos);
  
  const { showAlert, alertMessage, alertType, handleShowAlert, handleCloseAlert } = useAlert();

  const prevFilters = useRef({ searchTerm, showMyInscriptions, estadoFilter, sorteoFilter });
  const dropdownRef = useRef(null);

  useEffect(() => {
    // Solo resetea la página si alguno de los filtros cambió realmente
    if (
      prevFilters.current.searchTerm !== searchTerm ||
      prevFilters.current.showMyInscriptions !== showMyInscriptions ||
      prevFilters.current.estadoFilter !== estadoFilter ||
      prevFilters.current.sorteoFilter !== sorteoFilter
    ) {
      resetPage();
    }
    prevFilters.current = { searchTerm, showMyInscriptions, estadoFilter, sorteoFilter };
  }, [searchTerm, showMyInscriptions, estadoFilter, sorteoFilter, resetPage]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowActionsDropdown(false);
      }
    };

    if (showActionsDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsDropdown]);

  const handleDelete = async (id) => {
    try {
      await deleteInscripto(id);
      handleShowAlert('Inscripto eliminado correctamente.', 'success');
    } catch (error) {
      const errorMessage = error.message || 'Error al eliminar el inscripto.';
      handleShowAlert(errorMessage, 'danger');
    }
  };

  // Marcar / desmarcar "fuera de sorteo" (solo admin; el backend lo valida).
  // Si falla, el modal muestra el error y no se toca la lista.
  const handleFueraDeSorteo = async (inscripto, datos) => {
    const resultado = await storageService.setFueraDeSorteo(inscripto.id, datos, anioParaConsulta);
    actualizarInscripto(inscripto.id, {
      fueraDeSorteo: resultado.fueraDeSorteo,
      fueraDeSorteoMotivo: resultado.fueraDeSorteoMotivo,
      fueraDeSorteoNota: resultado.fueraDeSorteoNota
    });
    handleShowAlert(
      resultado.fueraDeSorteo ? 'Inscripción marcada fuera de sorteo.' : 'La inscripción vuelve a participar del sorteo.',
      'success'
    );
  };

  const canCreateNew = () => {
    // No tiene sentido "crear nueva inscripción" mientras se está viendo
    // un año archivado: el backend igual la crearía en el año activo, así
    // que ocultamos el botón para no confundir.
    if (anioParaConsulta) return false;
    return user && (user.role === 'administrador' || user.role === 'voluntario' || user.role === 'visitado');
  };

  // Agrega ?anio= a las URLs de export cuando se está viendo un año
  // archivado, para que el export coincida con lo que se ve en pantalla.
  const buildExportUrl = (path) => anioParaConsulta ? `${path}?anio=${anioParaConsulta}` : path;

  const handleExportExcel = async () => {
    setShowActionsDropdown(false);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(buildExportUrl('/api/inscriptos/export/excel'), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al exportar a Excel');
      }

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inscriptos_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      handleShowAlert('Excel descargado correctamente', 'success');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      handleShowAlert('Error al exportar a Excel', 'danger');
    }
  };

  const handleExportPDFZip = async () => {
    setShowActionsDropdown(false);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(buildExportUrl('/api/inscriptos/export/pdf-zip'), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al exportar PDFs a ZIP');
      }

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inscripciones_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      handleShowAlert('ZIP con PDFs descargado correctamente', 'success');
    } catch (error) {
      console.error('Error exporting to PDF ZIP:', error);
      handleShowAlert('Error al exportar PDFs a ZIP', 'danger');
    }
  };

  const handleExportPDFAll = async () => {
    setShowActionsDropdown(false);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(buildExportUrl('/api/inscriptos/export/pdf-all'), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al exportar PDF masivo');
      }

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `todas_las_inscripciones_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      handleShowAlert('PDF masivo descargado correctamente', 'success');
    } catch (error) {
      console.error('Error exporting to combined PDF:', error);
      handleShowAlert('Error al exportar PDF masivo', 'danger');
    }
  };

  const handleExportSQL = async () => {
    setShowActionsDropdown(false);
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(buildExportUrl('/api/inscriptos/export/sql'), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al exportar SQL');
      }

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inscriptos_backup_${new Date().toISOString().split('T')[0]}.sql`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      handleShowAlert('Archivo SQL descargado correctamente', 'success');
    } catch (error) {
      console.error('Error exporting to SQL:', error);
      handleShowAlert('Error al exportar archivo SQL', 'danger');
    }
  };

  const handleImportExcel = () => {
    setShowActionsDropdown(false);
    setShowImportModal(true);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        handleShowAlert('Por favor selecciona un archivo Excel (.xlsx o .xls)', 'danger');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleImportSubmit = async () => {
    if (!selectedFile) {
      handleShowAlert('Por favor selecciona un archivo Excel', 'danger');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('excelFile', selectedFile);

      const token = sessionStorage.getItem('token');
      const response = await fetch('/api/inscriptos/import/excel', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Error al importar archivo Excel');
      }

      handleShowAlert(`Importación exitosa: ${result.imported} registros importados, ${result.skipped} registros omitidos`, 'success');
      setShowImportModal(false);
      setSelectedFile(null);
      
      // Refresh the page to show new data
      window.location.reload();
    } catch (error) {
      console.error('Error importing Excel:', error);
      handleShowAlert(`Error al importar: ${error.message}`, 'danger');
    }
  };

  const handleCloseImportModal = () => {
    setShowImportModal(false);
    setSelectedFile(null);
  };

  return (
    <div className="listado-container">
      {showAlert && (
        <div className="alert-container-fixed">
          <BootstrapAlert 
            message={alertMessage} 
            type={alertType} 
            onClose={handleCloseAlert} 
            duration={2000} 
          />
        </div>
      )}

      {/* Header */}
      <div className="listado-header">
        <h2 className="listado-title">
          Listado de inscriptos
          {user && (
            <span className="user-role-indicator">
              ({user.role === 'administrador' && 'Admin'} 
               {user.role === 'voluntario' && 'Voluntario'}
               {user.role === 'visitado' && 'Solo lectura'})
            </span>
          )}
        </h2>
        <div className="header-actions">
          {/* Actions Dropdown - Only visible for administrators */}
          {user?.role === 'administrador' && (
            <div className="export-dropdown" ref={dropdownRef}>
              <button 
                onClick={() => setShowActionsDropdown(!showActionsDropdown)}
                className="export-dropdown-btn"
                title="Acciones de datos"
              >
                <i className="bi bi-gear"></i> Acciones
                <i className={`bi bi-chevron-${showActionsDropdown ? 'up' : 'down'}`}></i>
              </button>
              {showActionsDropdown && (
                <div className="export-dropdown-menu">
                  <button onClick={handleImportExcel} className="export-dropdown-item">
                    <i className="bi bi-upload"></i>
                    <span>
                      <strong>Importar desde Excel</strong>
                      <small>Subir registros desde archivo Excel</small>
                    </span>
                  </button>
                  <div className="export-dropdown-divider"></div>
                  <button onClick={handleExportExcel} className="export-dropdown-item">
                    <i className="bi bi-file-earmark-spreadsheet"></i>
                    <span>
                      <strong>Exportar a Excel</strong>
                      <small>Tabla con todos los datos</small>
                    </span>
                  </button>
                  <button onClick={handleExportPDFZip} className="export-dropdown-item">
                    <i className="bi bi-file-zip"></i>
                    <span>
                      <strong>PDFs Individuales (ZIP)</strong>
                      <small>Un PDF por cada inscripto</small>
                    </span>
                  </button>
                  <button onClick={handleExportPDFAll} className="export-dropdown-item">
                    <i className="bi bi-file-pdf"></i>
                    <span>
                      <strong>PDF Masivo</strong>
                      <small>Todos los inscriptos en un solo archivo</small>
                    </span>
                  </button>
                  <button onClick={handleExportSQL} className="export-dropdown-item">
                    <i className="bi bi-file-code"></i>
                    <span>
                      <strong>Exportar a SQL</strong>
                      <small>Respaldo completo de la base de datos</small>
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
          
          {canCreateNew() && (
            <Link
              to="/inscriptos/nuevo"
              className="new-inscription-btn"
            >
              <i className={`bi ${user?.role === 'visitado' ? 'bi-eye' : 'bi-plus-circle'}`}></i>{' '}
              {user?.role === 'visitado' ? 'Ver formulario' : 'Nueva inscripción'}
            </Link>
          )}
        </div>

        {/* Solo admin (ve las "fuera de sorteo") y solo en el año activo,
            que es el que se sortea. */}
        {user?.role === 'administrador' && !anioParaConsulta && (
          <MinimoSorteoBanner inscriptos={inscriptos} />
        )}
      </div>

      {/* Filters */}
      <FiltersSection
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        showMyInscriptions={showMyInscriptions}
        setShowMyInscriptions={setShowMyInscriptions}
        estadoFilter={estadoFilter}
        setEstadoFilter={setEstadoFilter}
        canShowMyInscriptions={user?.role !== 'visitado'}
        showSorteoFilter={user?.role === 'administrador'}
        sorteoFilter={sorteoFilter}
        setSorteoFilter={setSorteoFilter}
        showAnioSelector={user?.role === 'administrador'}
        anioSeleccionado={anioSeleccionado}
        anioActivo={aniosInfo?.anioActivo}
        aniosDisponibles={aniosInfo?.anios}
        setAnioSeleccionado={setAnioSeleccionado}
      />

      {/* Aviso cuando se está viendo un año archivado (no el activo) */}
      {anioParaConsulta && (
        <div className="permission-notice">
          <i className="bi bi-archive"></i>
          <span>
            Estás viendo el año archivado {anioParaConsulta}. Las inscripciones nuevas se siguen creando en el año activo ({aniosInfo?.anioActivo}).
          </span>
        </div>
      )}

      {/* Table */}
      <InscriptosTable 
        currentInscriptos={currentItems}
        loading={loading}
        searchTerm={searchTerm}
        onDelete={handleDelete}
        onFueraDeSorteo={handleFueraDeSorteo}
        user={user}
      />

      {/* Results info */}
      <div className="results-info">
        <span>
          Mostrando {startIndex + 1}-{Math.min(endIndex, filteredInscriptos.length)} de {filteredInscriptos.length} inscriptos
          {showMyInscriptions && ' (mis inscripciones)'}
          {estadoFilter && ` (${estadoFilter})`}
        </span>
        <span>
          Página {currentPage} de {totalPages}
        </span>
      </div>

      {/* Estado summary */}
      <EstadoSummary inscriptos={inscriptos} mostrarFueraDeSorteo={user?.role === 'administrador'} />

      {/* Pagination */}
      <PaginationComponent 
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        totalPages={totalPages}
        getPageNumbers={getPageNumbers}
      />

      {/* Info sobre permisos para usuario visitado */}
      {user?.role === 'visitado' && (
        <div className="permission-notice">
          <i className="bi bi-info-circle"></i>
          <span>Modo solo lectura: no podés crear, editar o eliminar inscripciones. Podés ver el formulario para conocer los campos.</span>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Importar desde Excel</h3>
              <button 
                className="modal-close-btn" 
                onClick={handleCloseImportModal}
              >
                <i className="bi bi-x"></i>
              </button>
            </div>
            <div className="modal-body">
              <p>Selecciona un archivo Excel para importar registros. Los números de inscripción duplicados serán omitidos.</p>
              <div className="file-input-container">
                <input
                  type="file"
                  id="excelFile"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="file-input"
                />
                <label htmlFor="excelFile" className="file-input-label">
                  <i className="bi bi-upload"></i>
                  {selectedFile ? selectedFile.name : 'Seleccionar archivo Excel'}
                </label>
              </div>
              {selectedFile && (
                <div className="selected-file-info">
                  <i className="bi bi-file-earmark-spreadsheet"></i>
                  <span>{selectedFile.name}</span>
                  <span className="file-size">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={handleCloseImportModal}
              >
                Cancelar
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleImportSubmit}
                disabled={!selectedFile}
              >
                <i className="bi bi-upload"></i> Importar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Listado;
