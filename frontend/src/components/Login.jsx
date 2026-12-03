import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Login.css';
import logo from '../assets/logo.png';
import { IS_DEMO, DEMO_USERS } from '../demo/config';

// Usuario de solo lectura para el botón "Acceder como visitante". Se configura por entorno.
const GUEST_USER = process.env.REACT_APP_GUEST_USER || 'visitante';
const GUEST_PASSWORD = process.env.REACT_APP_GUEST_PASSWORD || 'demo1234';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState(() => {
    try {
      const motivo = sessionStorage.getItem('sessionExpired');
      if (motivo === 'inactividad') {
        return 'Cerramos tu sesión por inactividad. Iniciá sesión nuevamente.';
      }
      if (motivo) {
        return 'Tu sesión expiró. Iniciá sesión nuevamente.';
      }
    } catch (e) {}
    return '';
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    try { sessionStorage.removeItem('sessionExpired'); } catch (e) {}
  }, []);

  // Si ya está autenticado, redirigir al home
  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const result = await login(credentials.username, credentials.password);
      
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message || 'Error de autenticación');
      }
    } catch (err) {
      setError('Error de conexión con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setLoading(true);
    
    try {
      // Acceso directo como visitante sin requerir credenciales del usuario
      const result = await login(GUEST_USER, GUEST_PASSWORD);
      
      if (result.success) {
        navigate('/');
      } else {
        setError('Error al acceder como visitante. Por favor, intenta nuevamente.');
      }
    } catch (err) {
      setError('Error de conexión con el servidor');
      console.error('Guest login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <img src={logo} alt="Centro Educativo Demo" className="logo" />
        <h2>Iniciar sesión</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <input
              type="text"
              name="username"
              placeholder="Nombre de usuario"
              value={credentials.username}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          <div className="input-group">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Contraseña"
              value={credentials.password}
              onChange={handleChange}
              required
              disabled={loading}
              className="password-input"
            />
            <button
              type="button"
              className="eye-button"
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
            </button>
          </div>
          {error && <div className="error-message">{error}</div>}
          {IS_DEMO && (
            <div className="demo-credenciales">
              <strong>Usuarios de la demo</strong> (contraseña <code>demo1234</code>):
              {DEMO_USERS.map((u) => (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => setCredentials({ username: u.username, password: u.password })}
                >
                  {u.rol}: <code>{u.username}</code>
                </button>
              ))}
            </div>
          )}
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Iniciando sesión...' : 'Ingresar'}
          </button>
        </form>
        
        <div className="guest-access">
          <hr/>
          <div className="guest-info">
            <p>¿Solo querés explorar el sistema?</p>
          </div>
          <button 
            type="button" 
            className="guest-button" 
            onClick={handleGuestLogin}
            disabled={loading}
          >
            <i className="bi bi-eye"></i>
            {loading ? 'Accediendo...' : 'Acceder como visitante'}
          </button>
          <div className="guest-description">
            <small>Acceso de solo lectura - No se requieren credenciales</small>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login; 