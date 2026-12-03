import React from 'react';
import FormCard from './FormCard';

const HermanosCentroCard = ({ form, setForm, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {

  const handleDeleteHermano = (index) => {
    if (!form.hermanosPrimaria || form.hermanosPrimaria.length === 0) return;
    const nuevosHermanos = form.hermanosPrimaria.filter((_, i) => i !== index);
    setForm({ ...form, hermanosPrimaria: nuevosHermanos });
  };

  return (
    <FormCard 
      title="10. Hermanos en el centro" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div>
        <label>¿Tiene algún hermano/hermanastro en la Primaria del centro? *</label>
        <div style={{display:'flex', gap:'16px', marginTop:'8px'}}>
          <label>
            <input 
              type="radio" 
              name="tieneHermanosPrimaria" 
              required
              checked={form.tieneHermanosPrimaria === true} 
              onChange={() => setForm({
                ...form,
                tieneHermanosPrimaria: true,
                hermanosPrimaria: (form.hermanosPrimaria && form.hermanosPrimaria.length > 0)
                  ? form.hermanosPrimaria
                  : [{ nombre: '', nivel: '', grupo: '', ingreso: '' }]
              })} 
            /> Sí
          </label>
          <label>
            <input 
              type="radio" 
              name="tieneHermanosPrimaria" 
              required
              checked={form.tieneHermanosPrimaria === false} 
              onChange={() => setForm({...form, tieneHermanosPrimaria: false, hermanosPrimaria: []})} 
            /> No
          </label>
        </div>
        {form.tieneHermanosPrimaria && (
          <div style={{marginTop:'16px'}}>
            <label>Datos de los hermanos en Primaria del centro:</label>
            
            {(form.hermanosPrimaria || []).map((hermano, index) => (
              <div key={index} style={{marginTop:'16px', padding:'16px', border:'1px solid #ddd', borderRadius:'4px', position: 'relative'}}>
                <h4 style={{marginTop:0}}>Hermano {index + 1}</h4>
                
                {/* Botón de eliminar */}
                {form.hermanosPrimaria && form.hermanosPrimaria.length > 0 && (
                  <button 
                    type="button" 
                    onClick={() => handleDeleteHermano(index)}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                    title="Eliminar hermano"
                  >
                    ✕ Eliminar
                  </button>
                )}
                
                <div>
                  <label>Nombre completo</label>
                  <input
                    value={hermano.nombre}
                    onChange={(e) => {
                      const nuevosHermanos = [...form.hermanosPrimaria];
                      nuevosHermanos[index] = { ...hermano, nombre: e.target.value };
                      setForm({ ...form, hermanosPrimaria: nuevosHermanos });
                    }}
                    required
                  />
                </div>
                <div style={{marginTop:'8px'}}>
                  <label>Nivel</label>
                  <select
                    value={hermano.nivel}
                    onChange={(e) => {
                      const nuevosHermanos = [...form.hermanosPrimaria];
                      nuevosHermanos[index] = { ...hermano, nivel: e.target.value };
                      setForm({ ...form, hermanosPrimaria: nuevosHermanos });
                    }}
                    required
                  >
                    <option value="">Seleccione</option>
                    <option value="1">1º</option>
                    <option value="2">2º</option>
                    <option value="3">3º</option>
                    <option value="4">4º</option>
                    <option value="5">5º</option>
                    <option value="6">6º</option>
                  </select>
                </div>
                <div style={{marginTop:'8px'}}>
                  <label>Grupo</label>
                  <input
                    value={hermano.grupo}
                    onChange={(e) => {
                      const nuevosHermanos = [...form.hermanosPrimaria];
                      nuevosHermanos[index] = { ...hermano, grupo: e.target.value };
                      setForm({ ...form, hermanosPrimaria: nuevosHermanos });
                    }}
                    required
                  />
                </div>
                <div style={{marginTop:'8px'}}>
                  <label>Forma de ingreso al centro</label>
                  <select
                    value={hermano.ingreso || ''}
                    onChange={(e) => {
                      const nuevosHermanos = [...form.hermanosPrimaria];
                      nuevosHermanos[index] = { ...hermano, ingreso: e.target.value };
                      setForm({ ...form, hermanosPrimaria: nuevosHermanos });
                    }}
                    required
                  >
                    <option value="">Seleccione</option>
                    <option value="sorteo">Entró por sorteo</option>
                    <option value="directo">Entró directamente</option>
                  </select>
                </div>
              </div>
            ))}
            <button 
              type="button" 
              className="btn" 
              onClick={() => {
                const hermanosActuales = form.hermanosPrimaria || [];
                setForm({
                  ...form, 
                  hermanosPrimaria: [...hermanosActuales, { nombre: '', nivel: '', grupo: '', ingreso: '' }]
                });
              }}
              style={{marginTop:'8px'}}
            >
              Agregar hermano
            </button>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
        {nextCardKey && (
          <button 
            type="button" 
            className="btn" 
            onClick={() => onNextSection(currentCardKey, nextCardKey)}
          >
            Siguiente
          </button>
        )}
      </div>
    </FormCard>
  );
};

export default HermanosCentroCard; 