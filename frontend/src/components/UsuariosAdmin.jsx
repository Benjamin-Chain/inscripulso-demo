import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ConfirmationModal from './common/ConfirmationModal';
import BootstrapAlert from './common/BootstrapAlert';
import { useConfirmation } from '../hooks/useConfirmation';
import { useAlert } from '../hooks/useAlert';
import './UsuariosAdmin.css';

const COLUMNAS = [
  { key: 'username', label: 'Usuario' },
  { key: 'nombre', label: 'Nombre' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Rol' },
  { key: 'fechaCreacion', label: 'Fecha Creación' },
  { key: 'activo', label: 'Estado' },
];

const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getSortValue = (usuario, key) => {
  switch (key) {
    case 'fechaCreacion':
      return new Date(usuario.fechaCreacion).getTime() || 0;
    case 'activo':
      return usuario.activo ? 1 : 0;
    default:
      return normalizar(usuario[key]);
  }
};

const UsuariosAdmin = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    nombre: '',
    email: '',
    role: 'voluntario',
    activo: true
  });
  const [showPassword, setShowPassword] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState({ key: null, direction: 'asc' });

  const { getApiHeaders, canManageUsers, user, updateUser } = useAuth();
  const { confirmationConfig, showConfirmation, hideConfirmation } = useConfirmation();
  const { showAlert, alertMessage, alertType, handleShowAlert, handleCloseAlert } = useAlert();

  useEffect(() => {
    if (canManageUsers()) {
      fetchUsuarios();
    }
  }, [canManageUsers]);

  const fetchUsuarios = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users', {
        headers: getApiHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        setUsuarios(data);
      } else {
        setError('Error al cargar usuarios');
      }
    } catch (err) {
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation: Cannot deactivate an administrator
    if (editingUser && editingUser.role === 'administrador' && !formData.activo) {
      setError('No se puede desactivar un usuario administrador');
      return;
    }

    // Validation: Cannot change an administrator to inactive
    if (formData.role === 'administrador' && !formData.activo) {
      setError('Un administrador debe estar siempre activo');
      return;
    }
    
    try {
      const url = editingUser 
        ? `/api/users/${editingUser.id}`
        : '/api/users';
      
      const method = editingUser ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: getApiHeaders(),
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchUsuarios();
        
        // If editing the current logged-in user, update sessionStorage
        if (editingUser && user) {
          // Compare IDs as strings to handle type mismatches
          const editingUserId = String(editingUser.id);
          const currentUserId = String(user.id);
          
          if (editingUserId === currentUserId) {
            const updatedData = {
              id: editingUser.id, // Keep the ID
              username: formData.username,
              nombre: formData.nombre,
              email: formData.email,
              role: formData.role,
              activo: formData.activo
            };
            updateUser(updatedData);
          }
        }
        
        handleCloseModal();
        const successMessage = editingUser 
          ? 'Usuario actualizado correctamente' 
          : 'Usuario creado correctamente';
        handleShowAlert(successMessage, 'success');
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Error al guardar usuario');
      }
    } catch (err) {
      setError('Error de conexión');
    }
  };

  const handleEdit = (usuario) => {
    setEditingUser(usuario);
    setFormData({
      username: usuario.username,
      password: '', // No prellenar password por seguridad
      nombre: usuario.nombre,
      email: usuario.email,
      role: usuario.role,
      activo: usuario.activo !== undefined ? usuario.activo : true
    });
    setShowModal(true);
  };

  const handleDelete = (usuario) => {
    showConfirmation({
      title: "Eliminar Usuario",
      message: `¿Estás seguro de que deseas eliminar al usuario ${usuario.nombre}? Esta acción no se puede deshacer.`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      type: "danger",
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/users/${usuario.id}`, {
            method: 'DELETE',
            headers: getApiHeaders(),
          });

          if (response.ok) {
            await fetchUsuarios();
            handleShowAlert('Usuario eliminado correctamente', 'success');
          } else {
            setError('Error al eliminar usuario');
            handleShowAlert('Error al eliminar usuario', 'danger');
          }
        } catch (err) {
          setError('Error de conexión');
        }
      }
    });
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      nombre: '',
      email: '',
      role: 'voluntario',
      activo: true
    });
    setError('');
  };

  // Ciclo por columna: ascendente → descendente → sin orden
  const handleSort = (key) => {
    setOrden((prev) => {
      if (prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return { key: null, direction: 'asc' };
    });
  };

  const usuariosVisibles = useMemo(() => {
    const termino = normalizar(busqueda.trim());
    const filtrados = termino
      ? usuarios.filter(
          (u) => normalizar(u.username).includes(termino) || normalizar(u.nombre).includes(termino)
        )
      : usuarios;

    if (!orden.key) return filtrados;

    const factor = orden.direction === 'asc' ? 1 : -1;
    return [...filtrados].sort((a, b) => {
      const va = getSortValue(a, orden.key);
      const vb = getSortValue(b, orden.key);
      if (typeof va === 'number') return (va - vb) * factor;
      return va.localeCompare(vb, 'es') * factor;
    });
  }, [usuarios, busqueda, orden]);

  const getRoleBadge = (role) => {
    const roleConfig = {
      administrador: { label: 'Admin', class: 'role-admin' },
      voluntario: { label: 'Voluntario', class: 'role-voluntario' },
      visitado: { label: 'Visitado', class: 'role-visitado' }
    };
    
    const config = roleConfig[role] || { label: role, class: 'role-default' };
    return <span className={`role-badge ${config.class}`}>{config.label}</span>;
  };

  if (!canManageUsers()) {
    return (
      <div className="usuarios-container">
        <div className="error-message">No tienes permisos para acceder a esta sección</div>
      </div>
    );
  }

  return (
    <div className="usuarios-container">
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

      <div className="usuarios-header">
        <h1>Gestión de Usuarios</h1>
        <button 
          className="btn-nuevo-usuario"
          onClick={() => setShowModal(true)}
        >
          + Nuevo Usuario
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="usuarios-toolbar">
        <div className="usuarios-search">
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por usuario o nombre..."
            aria-label="Buscar por usuario o nombre"
          />
          {busqueda && (
            <button
              type="button"
              className="usuarios-search-clear"
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
            >
              ×
            </button>
          )}
        </div>
        <span className="usuarios-count">
          {usuariosVisibles.length} de {usuarios.length} usuarios
        </span>
      </div>

      {loading ? (
        <div className="loading">Cargando usuarios...</div>
      ) : (
        <div className="usuarios-table-container">
          <table className="usuarios-table">
            <thead>
              <tr>
                {COLUMNAS.map(({ key, label }) => {
                  const activa = orden.key === key;
                  const indicador = activa ? (orden.direction === 'asc' ? '▲' : '▼') : '↕';
                  return (
                    <th
                      key={key}
                      className={`sortable ${activa ? 'sorted' : ''}`}
                      aria-sort={activa ? (orden.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" className="sort-button" onClick={() => handleSort(key)}>
                        {label}
                        <span className="sort-indicator">{indicador}</span>
                      </button>
                    </th>
                  );
                })}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuariosVisibles.length === 0 && (
                <tr>
                  <td colSpan={COLUMNAS.length + 1} className="usuarios-empty">
                    No se encontraron usuarios
                  </td>
                </tr>
              )}
              {usuariosVisibles.map((usuario) => (
                <tr key={usuario.id}>
                  <td>{usuario.username}</td>
                  <td>{usuario.nombre}</td>
                  <td>{usuario.email}</td>
                  <td>{getRoleBadge(usuario.role)}</td>
                  <td>{new Date(usuario.fechaCreacion).toLocaleDateString('es-ES')}</td>
                  <td>
                    <span className={`status-badge ${usuario.activo ? 'status-active' : 'status-inactive'}`}>
                      {usuario.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn-edit"
                      onClick={() => handleEdit(usuario)}
                    >
                      Editar
                    </button>
                    <button 
                      className="btn-delete"
                      onClick={() => handleDelete(usuario)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
              <button className="modal-close" onClick={handleCloseModal}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="usuario-form">
              <div className="form-group">
                <label>Nombre de Usuario:</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Contraseña:</label>
                <div className="input-group">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required={!editingUser}
                    className="password-input-form"
                    placeholder={editingUser ? 'Dejar vacío para no cambiar' : ''}
                  />
                  <button
                    type="button"
                    className="eye-button-form"
                    tabIndex={-1}
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Nombre Completo:</label>
                <input
                  type="text"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Rol:</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  required
                >
                  <option value="administrador">Administrador</option>
                  <option value="voluntario">Voluntario</option>
                  <option value="visitado">Visitado</option>
                </select>
              </div>

              <div className="form-group-checkbox">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="activo"
                    checked={formData.activo}
                    onChange={handleInputChange}
                    disabled={formData.role === 'administrador' || (editingUser && editingUser.role === 'administrador')}
                    className="checkbox-input"
                  />
                  <span className="checkbox-text">Usuario activo</span>
                </label>
                {(formData.role === 'administrador' || (editingUser && editingUser.role === 'administrador')) && (
                  <small className="checkbox-hint">Los administradores deben estar siempre activos</small>
                )}
              </div>

              <div className="form-actions">
                <button type="button" onClick={handleCloseModal} className="btn-cancel">
                  Cancelar
                </button>
                <button type="submit" className="btn-save">
                  {editingUser ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmationConfig.isOpen}
        onClose={hideConfirmation}
        onConfirm={confirmationConfig.onConfirm}
        title={confirmationConfig.title}
        message={confirmationConfig.message}
        confirmText={confirmationConfig.confirmText}
        cancelText={confirmationConfig.cancelText}
        type={confirmationConfig.type}
      />
    </div>
  );
};

export default UsuariosAdmin; 