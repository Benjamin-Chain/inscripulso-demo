import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const AUTH_CHANNEL = 'centro-auth';
const SESSION_SHARE_TIMEOUT_MS = 300;

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;
    let canal = null;
    let timer = null;

    const terminar = () => {
      if (!cancelado) setLoading(false);
    };

    const aplicarSesion = (storedToken, parsedUser) => {
      setToken(storedToken);
      setUser(parsedUser);
    };

    const limpiar = () => {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
    };

    // Cargar datos de sesión desde sessionStorage al inicializar
    try {
      const storedToken = sessionStorage.getItem('token');
      const storedUser = sessionStorage.getItem('user');

      if (storedToken && storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        aplicarSesion(storedToken, JSON.parse(storedUser));
        terminar();
        return () => { cancelado = true; };
      }
      // Limpiar sessionStorage si hay datos corruptos
      limpiar();
    } catch (error) {
      console.error('Error loading session data:', error);
      // Limpiar sessionStorage si hay errores de parsing
      limpiar();
    }

    // sessionStorage es propio de cada pestaña, así que una pestaña nueva (por ejemplo
    // abierta con Cmd/Ctrl+click) llega sin sesión. Se la pedimos a otra pestaña abierta.
    if (typeof BroadcastChannel === 'undefined') {
      terminar();
      return () => { cancelado = true; };
    }

    canal = new BroadcastChannel(AUTH_CHANNEL);
    canal.onmessage = (event) => {
      const msg = event.data;
      if (!msg || msg.type !== 'session' || !msg.token || !msg.user) return;
      if (cancelado || sessionStorage.getItem('token')) return;
      try {
        sessionStorage.setItem('token', msg.token);
        sessionStorage.setItem('user', JSON.stringify(msg.user));
        aplicarSesion(msg.token, msg.user);
      } catch (error) {
        console.error('Error compartiendo la sesión entre pestañas:', error);
      }
      clearTimeout(timer);
      terminar();
    };
    canal.postMessage({ type: 'request' });
    // Si ninguna pestaña responde, no hay sesión que compartir
    timer = setTimeout(terminar, SESSION_SHARE_TIMEOUT_MS);

    return () => {
      cancelado = true;
      clearTimeout(timer);
      canal.close();
    };
  }, []);

  // Responder a las pestañas nuevas que piden la sesión
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const canal = new BroadcastChannel(AUTH_CHANNEL);
    canal.onmessage = (event) => {
      if (!event.data || event.data.type !== 'request') return;
      try {
        const storedToken = sessionStorage.getItem('token');
        const storedUser = sessionStorage.getItem('user');
        if (storedToken && storedUser) {
          canal.postMessage({ type: 'session', token: storedToken, user: JSON.parse(storedUser) });
        }
      } catch (error) {
        console.error('Error compartiendo la sesión entre pestañas:', error);
      }
    };
    return () => canal.close();
  }, []);

  const login = async (username, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (data.success) {
        setToken(data.token);
        
        // Verificar si el backend devuelve el objeto user o solo role
        let userData;
        if (data.user) {
          userData = data.user;
        } else {
          // Fallback para compatibilidad con respuesta antigua
          userData = {
            id: data.id || '1',
            username: username,
            role: data.role,
            nombre: data.nombre || username,
            email: data.email || `${username}@ejemplo.edu.uy`
          };
        }
        
        setUser(userData);
        
        // Guardar en sessionStorage
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('user', JSON.stringify(userData));
        
        return { success: true, user: userData };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Error de conexión' };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  };

  // Pide un token nuevo al servidor; devuelve true si se renovó
  const refreshToken = async () => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: getApiHeaders(),
      });
      if (!response.ok) return false;

      const data = await response.json();
      if (!data.success || !data.token) return false;

      setToken(data.token);
      sessionStorage.setItem('token', data.token);
      return true;
    } catch (error) {
      console.error('Error al renovar el token:', error);
      return false;
    }
  };

  // Si el servidor responde 401 (token vencido o inválido), cerrar sesión.
  // ProtectedRoute redirige al login al quedar sin sesión.
  useEffect(() => {
    const originalFetch = window.fetch;

    window.fetch = async (input, init) => {
      const response = await originalFetch(input, init);

      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      const esApi = /^(https?:\/\/[^/]+)?\/api\//.test(url);
      const esLogin = url.includes('/api/auth/login');

      if (response.status === 401 && esApi && !esLogin && sessionStorage.getItem('token')) {
        sessionStorage.setItem('sessionExpired', '1');
        logout();
      }

      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const hasRole = (requiredRole) => {
    if (!user) return false;
    return user.role === requiredRole;
  };

  const hasAnyRole = (requiredRoles) => {
    if (!user) return false;
    return requiredRoles.includes(user.role);
  };

  const canEdit = (resource) => {
    if (!user) return false;
    
    if (user.role === 'administrador') return true;
    
    if (user.role === 'voluntario') {
      if (resource) {
        const createdByUsername = resource.createdBy?.username || resource.createdBy;
        const funcionarioUsername = resource.funcionario;
        
        return (
          createdByUsername === user.username || 
          funcionarioUsername === user.username
        );
      }
      return true;
    }
    
    return false;
  };

  const canDelete = (resource) => {
    if (!user) return false;

    if (user.role === 'administrador') return true;
    
    return false;
  };

  const canManageUsers = () => {
    return hasRole('administrador');
  };

  const getApiHeaders = () => {
    const headers = {
      'Content-Type': 'application/json',
    };
    
    // Get token from sessionStorage as fallback
    const currentToken = token || sessionStorage.getItem('token');
    
    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    } else {
      console.warn('No token available for API request');
    }
    
    if (user) {
      headers['x-user-role'] = user.role;
      headers['x-user-id'] = user.id;
    }
    
    return headers;
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    refreshToken,
    isAuthenticated,
    hasRole,
    hasAnyRole,
    canEdit,
    canDelete,
    canManageUsers,
    getApiHeaders,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 