import { useState, useEffect } from 'react';
import { storageService } from '../services/storageService';

// anio (opcional): si se pasa, consulta ese año archivado en vez del año
// activo (solo tiene efecto real para administradores; ver storageService).
export const useInscriptos = (anio) => {
  const [inscriptos, setInscriptos] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInscriptos = async () => {
    try {
      setLoading(true);
      const data = await storageService.getAllInscriptos(anio);
      setInscriptos(data);
    } catch (error) {
      console.error('Error loading inscriptos:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const deleteInscripto = async (id) => {
    try {
      await storageService.deleteInscripto(id);
      const updatedInscriptos = inscriptos.filter(i => i.id !== id);
      setInscriptos(updatedInscriptos);
      return true;
    } catch (error) {
      console.error('Error deleting inscripto:', error);
      throw error;
    }
  };

  // Aplica cambios a un inscripto ya cargado sin volver a pedir toda la lista
  const actualizarInscripto = (id, cambios) => {
    setInscriptos(prev => prev.map(i => (i.id === id ? { ...i, ...cambios } : i)));
  };

  useEffect(() => {
    loadInscriptos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anio]);

  return {
    inscriptos,
    loading,
    deleteInscripto,
    actualizarInscripto,
    refreshInscriptos: loadInscriptos
  };
};