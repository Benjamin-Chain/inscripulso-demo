import { useState, useEffect, useMemo } from 'react';

export const useFilters = (inscriptos, currentUserUsername = null) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showMyInscriptions, setShowMyInscriptions] = useState(false);
  const [estadoFilter, setEstadoFilter] = useState('');
  // '' = todos, 'fuera' = fuera de sorteo, 'en' = participan del sorteo (solo admin)
  const [sorteoFilter, setSorteoFilter] = useState('');

  const filterInscriptos = (inscriptosList, search, showMy, estado, sorteo) => {
    let filtered = [...inscriptosList];

    if (showMy && currentUserUsername) {
      filtered = filtered.filter(inscripto => {
        const funcionarioUsername = inscripto.funcionario;
        const createdByUsername = inscripto.createdBy?.username || inscripto.createdBy;
        
        return (
          funcionarioUsername === currentUserUsername || 
          createdByUsername === currentUserUsername
        );
      });
    }

    if (estado) {
      filtered = filtered.filter(inscripto => 
        (inscripto.estado || 'pendiente') === estado
      );
    }

    if (sorteo) {
      filtered = filtered.filter(inscripto =>
        sorteo === 'fuera' ? inscripto.fueraDeSorteo === true : inscripto.fueraDeSorteo !== true
      );
    }

    if (search.trim()) {
      filtered = filtered.filter(inscripto => {
        const nombreCompleto = `${inscripto.nombre1 || ''} ${inscripto.nombre2 || ''} ${inscripto.apellido1 || ''} ${inscripto.apellido2 || ''}`.toLowerCase();
        const cedula = (inscripto.ci || '').toString();
        const searchLower = search.toLowerCase();
        
        return nombreCompleto.includes(searchLower) || 
               cedula.includes(searchLower);
      });
    }

    return filtered;
  };

  const filteredInscriptos = useMemo(() => {
    return filterInscriptos(inscriptos, searchTerm, showMyInscriptions, estadoFilter, sorteoFilter);
  }, [inscriptos, searchTerm, showMyInscriptions, estadoFilter, sorteoFilter, currentUserUsername]);

  return {
    searchTerm,
    setSearchTerm,
    showMyInscriptions,
    setShowMyInscriptions,
    estadoFilter,
    setEstadoFilter,
    sorteoFilter,
    setSorteoFilter,
    filteredInscriptos
  };
}; 