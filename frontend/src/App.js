import React, { useEffect } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { setAuthHeadersProvider } from './services/storageService';
import Login from './components/Login';
// Importar los componentes base (a crear)
import Home from './components/Home';
import Listado from './components/Listado';
import Formulario from './components/Formulario';
import Consultas from './components/Consultas';
import Metricas from './components/Metricas';
import UsuariosAdmin from './components/UsuariosAdmin';
import ConfiguracionAdmin from './components/ConfiguracionAdmin';
import SorteoStandalone from './components/SorteoStandalone';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import SessionGuard from './components/SessionGuard';
import './App.css';
import { IS_DEMO } from './demo/config';
import DemoBanner from './demo/DemoBanner';

// GitHub Pages no reescribe rutas: la demo usa HashRouter.
const Router = IS_DEMO ? HashRouter : BrowserRouter;

// Wrapper component to initialize storage service with auth headers
const AppContent = () => {
  const { getApiHeaders } = useAuth();

  useEffect(() => {
    // Initialize storage service with auth headers provider
    setAuthHeadersProvider(getApiHeaders);
  }, [getApiHeaders]);

  return (
    <Router>
      {IS_DEMO && <DemoBanner />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route 
          path="/sorteo" 
          element={<SorteoStandalone />} 
        />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <div className="app-layout">
                <SessionGuard />
                <Sidebar />
                <div className="app-content">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/inscriptos" element={<Listado />} />
                    <Route path="/inscriptos/nuevo" element={<Formulario />} />
                    <Route path="/inscriptos/:id" element={<Formulario />} />
                    <Route path="/consultas" element={<Consultas />} />
                    <Route
                      path="/metricas"
                      element={
                        <ProtectedRoute requiredRole="administrador">
                          <Metricas />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/usuarios"
                      element={
                        <ProtectedRoute requiredRole="administrador">
                          <UsuariosAdmin />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/configuracion"
                      element={
                        <ProtectedRoute requiredRole="administrador">
                          <ConfiguracionAdmin />
                        </ProtectedRoute>
                      }
                    />
                  </Routes>
                </div>
              </div>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
