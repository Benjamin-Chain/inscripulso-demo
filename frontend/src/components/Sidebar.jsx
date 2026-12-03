import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Sidebar.css';
import logo from '../assets/logo.png';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, canManageUsers, canEdit } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Close mobile menu when window is resized to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const getRoleInfo = () => {
    const roleConfig = {
      administrador: { label: 'Admin', class: 'role-admin', icon: 'bi-shield-check' },
      voluntario: { label: 'Voluntario', class: 'role-voluntario', icon: 'bi-heart' },
      visitado: { label: 'Visitado', class: 'role-visitado', icon: 'bi-eye' }
    };
    
    return roleConfig[user?.role] || { label: 'Usuario', class: 'role-default', icon: 'bi-person' };
  };

  const roleInfo = getRoleInfo();

  return (
    <>
      {/* Mobile Menu Button */}
      <button 
        className="mobile-menu-toggle" 
        onClick={toggleMobileMenu}
        aria-label="Toggle menu"
      >
        <i className={`bi ${isMobileMenuOpen ? 'bi-x' : 'bi-list'}`}></i>
      </button>

      {/* Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <div className={`sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <img src={logo} alt="Logo" className="sidebar-logo" />
          {user && (
            <div className="user-info">
              <div className="user-name">{user.nombre}</div>
              <div className={`user-role ${roleInfo.class}`}>
                <i className={`bi ${roleInfo.icon}`}></i>
                {roleInfo.label}
              </div>
            </div>
          )}
        </div>
        
        <nav className="sidebar-nav">
          <Link to="/" className={location.pathname === '/' ? 'active' : ''}>
            <i className="bi bi-house-door" aria-label="Inicio"></i> Inicio
          </Link>
          
          <Link to="/inscriptos" className={location.pathname.startsWith('/inscriptos') ? 'active' : ''}>
            <i className="bi bi-people" aria-label="Inscriptos"></i> Inscriptos
          </Link>
          
          <Link to="/consultas" className={location.pathname === '/consultas' ? 'active' : ''}>
            <i className="bi bi-question-circle" aria-label="Consultas"></i> Consultas
          </Link>
          
          {/* Opciones de administración - Solo para administradores */}
          {canManageUsers() && (
            <>
              <div className="nav-separator">
                <span>Administración</span>
              </div>
              <Link to="/metricas" className={location.pathname === '/metricas' ? 'active' : ''}>
                <i className="bi bi-graph-up" aria-label="Métricas"></i> Métricas
              </Link>
              <Link to="/admin/usuarios" className={location.pathname === '/admin/usuarios' ? 'active' : ''}>
                <i className="bi bi-people-fill" aria-label="Gestión de Usuarios"></i> Usuarios
              </Link>
              <Link to="/admin/configuracion" className={location.pathname === '/admin/configuracion' ? 'active' : ''}>
                <i className="bi bi-gear-fill" aria-label="Configuración"></i> Configuración
              </Link>
            </>
          )}
        </nav>
        
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            <i className="bi bi-box-arrow-left" aria-label="Salir"></i> Salir
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar; 