import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import FormCard from './FormCard';
import styles from './ObservacionesFuncionarioCard.module.css';

const ObservacionesFuncionarioCard = ({ form, handleChange, expanded, onExpand, onSaveSection, currentCardKey, soloLectura = false }) => {
  const { user, getApiHeaders } = useAuth();
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Load users for administrators
  useEffect(() => {
    if (user?.role === 'administrador' && users.length === 0 && !loadingUsers) {
      loadUsers();
    }
  }, [user, users.length, loadingUsers]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await fetch('/api/users', {
        headers: getApiHeaders()
      });
      if (response.ok) {
        const usersData = await response.json();
        setUsers(usersData);
      } else {
        console.error('Error loading users:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    // Only auto-fill funcionario for new inscriptions (when there's no existing funcionario)
    // For administrators editing existing inscriptions, preserve the original funcionario
    if (user && user.username && !form.funcionario && user.role !== 'administrador') {
      const event = {
        target: {
          name: 'funcionario',
          value: user.username
        }
      };
      handleChange(event);
    }
  }, [user, form.funcionario, handleChange]);

  // Solo voluntarios activos. Si la inscripción ya tiene asignado uno que hoy está
  // inactivo, se mantiene en la lista (marcado) para no perder la selección al editar.
  const voluntariosVisibles = users.filter(
    (u) => u.activo !== false || u.username === form.funcionario
  );

  return (
    <FormCard 
      title="11. Observaciones" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        {/* Funcionario field - hidden for non-admins, select for admins */}
        {user?.role === 'administrador' ? (
          <div className={styles.fieldContainer}>
            <label className={styles.fieldLabel}>Voluntario/a que inscribe</label>
            <select 
              name="funcionario" 
              value={form.funcionario || ''} 
              onChange={handleChange}
              className={styles.fieldSelect}
              disabled={loadingUsers}
            >
              <option value="">Seleccionar voluntario/a...</option>
              {voluntariosVisibles.map(userOption => (
                <option key={userOption.id} value={userOption.username}>
                  {userOption.nombre} ({userOption.username}){userOption.activo === false ? ' - inactivo' : ''}
                </option>
              ))}
            </select>
            {loadingUsers && <small>Cargando usuarios...</small>}
          </div>
        ) : (
          <input 
            type="hidden"
            name="funcionario" 
            value={form.funcionario || user?.username || ''} 
          />
        )}

        {user && (
          <div className={styles.infoText}>
            <i className="bi bi-person-badge"></i> 
            {user.role === 'administrador' && form.funcionario ? (
              <>Voluntario/a seleccionado/a: <strong>{form.funcionario}</strong> (Editando como administrador)</>
            ) : (
              <>Inscripción realizada por: <strong>{user.nombre || user.username}</strong></>
            )}
          </div>
        )}

        {/* Observaciones field */}
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Observaciones del voluntario/a</label>
          <textarea 
            name="observaciones" 
            value={form.observaciones} 
            onChange={handleChange}
            className={styles.fieldTextarea}
            placeholder="Ingrese cualquier observación relevante sobre la inscripción..."
          />
        </div>

        {/* Button container: en solo lectura no hay nada para guardar */}
        {!soloLectura && (
          <div className={styles.buttonContainer}>
            <button 
              type="button" 
              className="btn" 
              onClick={() => onSaveSection(currentCardKey, form)}
            >
              Guardar Sección
            </button>
          </div>
        )}
      </div>
    </FormCard>
  );
};

export default ObservacionesFuncionarioCard; 