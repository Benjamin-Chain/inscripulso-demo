import React, { useState } from 'react';
import FormCard from './FormCard';
import Message from '../common/Message';
import { validateCedulaFormat, formatCi } from '../../utils/validationUtils';
import { storageService } from '../../services/storageService';

const HermanosInscribenCard = ({ form, setForm, expanded, onExpand, onNextSection, currentCardKey, nextCardKey, soloLectura = false }) => {
  const [cedulaValidations, setCedulaValidations] = useState({});
  // Campos obligatorios por hermano cuando se carga uno. El género (sexo)
  // es especialmente importante: el sorteo lo necesita para el balance por
  // género y, si falta, el hermano queda automáticamente afuera del sorteo.
  const [camposFaltantes, setCamposFaltantes] = useState({});

  const limpiarCi = (ci) => (ci || '').replace(/[.-]/g, '');

  // Mismas validaciones que la cédula del inscripto principal (formato y
  // duplicados en la base), más duplicados contra el inscripto principal y
  // los demás hermanos cargados en este formulario.
  const validarCi = async (ci, index, hermanos = form.hermanosInscriben || []) => {
    const formato = validateCedulaFormat(ci);
    if (!formato.isValid || !ci) return formato;

    const cleanCi = limpiarCi(ci);
    if (cleanCi.length !== 8) return formato;

    if (limpiarCi(form.ci) === cleanCi) {
      return { isValid: false, message: 'Esta cédula es la misma que la del inscripto principal' };
    }
    if (hermanos.some((h, i) => i !== index && limpiarCi(h.ci) === cleanCi)) {
      return { isValid: false, message: 'Esta cédula está repetida en otro hermano' };
    }

    try {
      const inscriptos = await storageService.getAllInscriptos();
      const duplicate = inscriptos.find(i => limpiarCi(i.ci) === cleanCi && i.id !== form.id);
      if (duplicate) {
        return {
          isValid: false,
          message: `Esta cédula ya está registrada (${duplicate.nombre1} ${duplicate.apellido1})`
        };
      }
    } catch (error) {
      console.error('Error checking CI duplicate:', error);
    }

    return { isValid: true, message: '' };
  };

  const handleCantidadChange = (e) => {
    const cantidad = parseInt(e.target.value);
    const hermanosActuales = form.hermanosInscriben || [];
    const nuevosHermanos = [];

    // Mantener los hermanos existentes hasta la nueva cantidad
    for (let i = 0; i < cantidad; i++) {
      if (i < hermanosActuales.length) {
        nuevosHermanos.push(hermanosActuales[i]);
      } else {
        nuevosHermanos.push({
          nombre: '',
          nivel: '',
          ci: '',
          sexo: '',
          sentimientoJardin: '',
          gustaDelJardin: ''
        });
      }
    }

    setForm({
      ...form,
      cantidadHermanosInscriben: e.target.value,
      hermanosInscriben: nuevosHermanos
    });

    // Reset validations for new structure
    setCedulaValidations({});
  };

  const handleHermanoChange = async (index, field, value) => {
    let nuevoValor = value;
    if (field === 'ci') {
      const previous = form.hermanosInscriben?.[index]?.ci || '';
      nuevoValor = formatCi(value, value.length < previous.length);
    }

    if (camposFaltantes[index]?.includes(field)) {
      setCamposFaltantes(prev => ({
        ...prev,
        [index]: prev[index].filter(f => f !== field)
      }));
    }

    const nuevosHermanos = [...form.hermanosInscriben];
    nuevosHermanos[index] = {
      ...nuevosHermanos[index],
      [field]: nuevoValor
    };
    setForm({
      ...form,
      hermanosInscriben: nuevosHermanos
    });

    if (field === 'ci') {
      // Validación inmediata de formato; la de duplicados solo con CI completa
      const formato = validateCedulaFormat(nuevoValor);
      setCedulaValidations(prev => ({ ...prev, [index]: formato }));
      if (formato.isValid && limpiarCi(nuevoValor).length === 8) {
        const validation = await validarCi(nuevoValor, index, nuevosHermanos);
        setCedulaValidations(prev => ({ ...prev, [index]: validation }));
      }
    }
  };

  const handleNextSectionWithValidation = async () => {
    // Solo lectura: se navega entre secciones sin validar nada
    if (soloLectura) {
      onNextSection(currentCardKey, nextCardKey);
      return;
    }

    // Validate all cedulas before proceeding
    let allValid = true;
    const newValidations = {};
    const newCamposFaltantes = {};

    const hermanos = form.hermanosInscriben || [];
    for (let index = 0; index < hermanos.length; index++) {
      const hermano = hermanos[index];
      if (hermano.ci) {
        const validation = await validarCi(hermano.ci, index, hermanos);
        newValidations[index] = validation;
        if (!validation.isValid) {
          allValid = false;
        }
      }

      // Nombre, sexo y cédula son obligatorios para cada hermano cargado.
      // En particular, sexo es indispensable para el sorteo (balance por
      // género); sin este chequeo, un hermano podía quedar con sexo vacío
      // y ser excluido del sorteo sin que nadie lo notara.
      const faltantes = [];
      if (!hermano.nombre || !hermano.nombre.trim()) faltantes.push('nombre');
      if (!hermano.sexo) faltantes.push('sexo');
      if (!hermano.ci || !hermano.ci.trim()) faltantes.push('ci');

      if (faltantes.length > 0) {
        newCamposFaltantes[index] = faltantes;
        allValid = false;
      }
    }

    setCedulaValidations(newValidations);
    setCamposFaltantes(newCamposFaltantes);

    if (allValid) {
      onNextSection(currentCardKey, nextCardKey);
    }
  };

  return (
    <FormCard 
      title="9. Inscripción múltiple (opcional)" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div>
        <label>Cantidad de hermanos que se inscriben este año</label>
        <select 
          name="cantidadHermanosInscriben" 
          value={form.cantidadHermanosInscriben} 
          onChange={handleCantidadChange}
          required
        >
          <option value="0">0</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
        </select>
      </div>

      {parseInt(form.cantidadHermanosInscriben) > 0 && (
        <div style={{marginTop: '16px', padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '4px'}}>
          <label>
            <strong>Número de inscripción compartido</strong>
          </label>
          <div style={{marginTop: '8px', fontSize: '0.9em', color: '#6c757d'}}>
            Todos los hermanos que se inscriben juntos tendrán el mismo número de inscripción.
            <br />
            Número asignado: <strong>{form.numeroInscripcion || 'Se asignará al guardar'}</strong>
          </div>
        </div>
      )}
      {form.hermanosInscriben && form.hermanosInscriben.map((hermano, index) => (
        <div key={index} style={{marginTop:'16px', padding:'16px', border:'1px solid #ddd', borderRadius:'4px'}}>
          <h4>Hermano {index + 1}</h4>
          <div>
            <label>Nombre completo *</label>
            <input 
              value={hermano.nombre} 
              onChange={(e) => handleHermanoChange(index, 'nombre', e.target.value)}
              required
              style={{
                borderColor: camposFaltantes[index]?.includes('nombre') ? '#dc3545' : undefined
              }}
            />
            {camposFaltantes[index]?.includes('nombre') && (
              <div style={{ color: '#dc3545', fontSize: '0.875rem', marginTop: '4px' }}>
                El nombre completo es obligatorio
              </div>
            )}
          </div>
          {/* Nivel (legacy): solo se muestra si el hermano ya lo tenía guardado */}
          {hermano.nivel && (
          <div style={{marginTop:'8px'}}>
            <label>Nivel</label>
            <select 
              value={hermano.nivel} 
              onChange={(e) => handleHermanoChange(index, 'nivel', e.target.value)}
            >
              <option value="Inicial">Inicial</option>
              {hermano.nivel !== 'Inicial' && (
                <option value={hermano.nivel}>{hermano.nivel}</option>
              )}
            </select>
          </div>
          )}
          <div style={{marginTop:'8px'}}>
            <label>Sexo *</label>
            <select
              value={hermano.sexo}
              onChange={(e) => handleHermanoChange(index, 'sexo', e.target.value)}
              required
              style={{
                borderColor: camposFaltantes[index]?.includes('sexo') ? '#dc3545' : undefined
              }}
            >
              <option value="">Seleccione</option>
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
            </select>
            {camposFaltantes[index]?.includes('sexo') && (
              <div style={{ color: '#dc3545', fontSize: '0.875rem', marginTop: '4px' }}>
                El sexo es obligatorio (se usa para el sorteo)
              </div>
            )}
          </div>
          <div style={{marginTop:'8px'}}>
            <label>Cédula de Identidad *</label>
            <input 
              value={hermano.ci} 
              onChange={(e) => handleHermanoChange(index, 'ci', e.target.value)}
              required
              inputMode="numeric"
              placeholder="X.XXX.XXX-X"
              style={{
                borderColor: (cedulaValidations[index] && !cedulaValidations[index].isValid) || camposFaltantes[index]?.includes('ci') ? '#dc3545' : undefined
              }}
            />
            {camposFaltantes[index]?.includes('ci') && (
              <div style={{ color: '#dc3545', fontSize: '0.875rem', marginTop: '4px' }}>
                La cédula es obligatoria
              </div>
            )}
            {cedulaValidations[index] && !cedulaValidations[index].isValid && (
              <div style={{ color: '#dc3545', fontSize: '0.875rem', marginTop: '4px' }}>
                {cedulaValidations[index].message}
              </div>
            )}
            {cedulaValidations[index] && cedulaValidations[index].isValid && hermano.ci && (
              <div style={{ color: '#28a745', fontSize: '0.875rem', marginTop: '4px' }}>
                ✅ Cédula válida
              </div>
            )}
          </div>
          <div style={{marginTop:'8px'}}>
            <Message variant="blue">
              <p><strong>Las preguntas para el niño/a son solo si el niño/a asiste a la inscripción.</strong> Si no está presente, se pueden dejar en blanco.</p>
            </Message>
          </div>
          <div style={{marginTop:'8px'}}>
            <label>Para el niño/a: ¿Cómo te sentiste en el jardín? (opcional)</label>
            <select
              value={hermano.sentimientoJardin || ''}
              onChange={(e) => handleHermanoChange(index, 'sentimientoJardin', e.target.value)}
            >
              <option value="">Seleccione (opcional)</option>
              <option value="muyBien">Muy bien</option>
              <option value="bien">Bien</option>
              <option value="regular">Regular</option>
              <option value="mal">Mal</option>
              <option value="muyMal">Muy mal</option>
            </select>
          </div>
          <div style={{marginTop:'8px'}}>
            <label>Para el niño/a: ¿Qué te gusta del jardín? (opcional)</label>
            <input
              value={hermano.gustaDelJardin || ''}
              onChange={(e) => handleHermanoChange(index, 'gustaDelJardin', e.target.value)}
              placeholder="Respuesta del niño/a (opcional)"
            />
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
        {nextCardKey && (
          <button 
            type="button" 
            className="btn" 
            onClick={handleNextSectionWithValidation}
          >
            Siguiente
          </button>
        )}
      </div>
    </FormCard>
  );
};

export default HermanosInscribenCard; 