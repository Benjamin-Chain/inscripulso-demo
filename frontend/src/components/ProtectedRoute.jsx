import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, requiredRole, requiredRoles }) => {
  const { isAuthenticated, hasRole, hasAnyRole, loading } = useAuth();

  // Mostrar loading mientras se carga el estado de autenticación
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '18px',
        color: '#666'
      }}>
        Cargando...
      </div>
    );
  }

  // Si no está autenticado, redirigir al login
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }

  // Si se requiere un rol específico, verificar
  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/" />;
  }

  // Si se requiere alguno de varios roles, verificar
  if (requiredRoles && !hasAnyRole(requiredRoles)) {
    return <Navigate to="/" />;
  }

  return children;
};

export default ProtectedRoute; 