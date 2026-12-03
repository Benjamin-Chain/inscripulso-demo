import React, { useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { zonaToleranciaDesde } from '../../utils/zonaCentro';
import { urlGoogleMaps, primeraLineaDomicilio, tieneUbicacionExacta, conEnlaceMapa, quitarEnlacesMapa } from '../../utils/googleMaps';
import FormCard from './FormCard';
import Message from '../common/Message';
import DireccionMapa from './DireccionMapa';
import AutocompletarOtroInput from './AutocompletarOtroInput';
import styles from './DomicilioContactoCard.module.css';

const BARRIOS = [
  'Unidad Casavalle',
  'Unidad Misiones',
  'Cerrito',
  'Bonomi',
  'Coppola',
  'Marconi',
  'Municipal Instrucciones',
  'Nuevo Ellauri',
  'Plácido Ellauri',
  'Plácido Ellauri Norte',
  'Santa María',
  'Jardines del Hipódromo',
  'Cuchilla de Legris',
  'Borro',
  'Campos de Trapani',
  'Ituzaingo',
  'Lavalleja Sur',
  'Joanicó',
  'Los Reyes',
  'El Milagro',
  'Nuevo Amanecer',
  'Tercer Milenio',
  '24 de Enero',
  'Puente Batlle',
  'La Humedad',
];

const DomicilioContactoCard = ({ form, handleChange, handleChangeMultiple, handleCheckbox, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {
  const { user } = useAuth();
  const ultimoDomicilioAutomatico = useRef('');

  // El mapa completa la zona y, si eligió una dirección, el domicilio. La zona
  // sigue siendo editable en el select; fuera de zona se deja vacía a propósito.
  const handleUbicacion = ({ direccion, clasificacion, coordenadas }) => {
    const cambios = { zonaTolerancia: zonaToleranciaDesde(clasificacion) };
    if (coordenadas) {
      cambios.domicilioLat = coordenadas.lat;
      cambios.domicilioLng = coordenadas.lng;
      cambios.domicilioUbicacion = coordenadas.origen;
    }

    // El enlace anterior (pegado a mano o de otra ubicación) se saca para poner el nuevo
    const actual = quitarEnlacesMapa(form.domicilio || '');
    let domicilio = actual;
    if (direccion) {
      const anterior = ultimoDomicilioAutomatico.current;
      if (!actual.trim()) {
        domicilio = direccion;
      } else if (actual.split('\n')[0].trim() === direccion) {
        // Ya figura como primera línea (domicilio guardado antes con el mapa): no se repite
      } else if (anterior && (actual === anterior || actual.startsWith(`${anterior}\n`))) {
        // La primera línea la había puesto el mapa: se reemplaza y se conserva el resto
        domicilio = direccion + actual.slice(anterior.length);
      } else {
        // Texto propio de la persona: no se pisa, la dirección va arriba
        domicilio = `${direccion}\n${actual}`;
      }
      ultimoDomicilioAutomatico.current = direccion;
    }
    if (coordenadas) {
      domicilio = conEnlaceMapa(domicilio, urlGoogleMaps({ domicilioLat: coordenadas.lat, domicilioLng: coordenadas.lng }));
    }
    if (domicilio !== (form.domicilio || '')) cambios.domicilio = domicilio;
    handleChangeMultiple(cambios);
  };

  // Si la persona reescribe la dirección a mano, el punto guardado ya no le corresponde y
  // se descarta (el enlace pasa a armarse con el texto). Un punto marcado a mano en el
  // mapa se respeta: no depende del texto.
  const handleDomicilioChange = (e) => {
    const { value } = e.target;
    const tienePunto = form.domicilioLat !== undefined && form.domicilioLat !== null && form.domicilioLat !== '';
    const cambioLaDireccion = primeraLineaDomicilio(value) !== primeraLineaDomicilio(form.domicilio);
    if (tienePunto && cambioLaDireccion && form.domicilioUbicacion !== 'manual') {
      // El enlace guardado en el texto pertenecía a la dirección anterior: también se saca
      handleChangeMultiple({ domicilio: quitarEnlacesMapa(value), domicilioLat: null, domicilioLng: null, domicilioUbicacion: null });
    } else {
      handleChange(e);
    }
  };

  const urlMapa = urlGoogleMaps(form);

  // Handler for phone/mobile fields - only allow numeric input
  const handlePhoneChange = (e) => {
    const { name, value } = e.target;
    // Remove any non-numeric characters
    const numericValue = value.replace(/[^0-9]/g, '');
    // Create a synthetic event with the filtered value
    handleChange({
      target: {
        name,
        value: numericValue
      }
    });
  };

  return (
    <FormCard 
      title="2. Domicilio y contacto" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        <div className={`${styles.fieldContainer} ${styles.fullWidth}`}>
          <DireccionMapa
            onUbicacion={handleUbicacion}
            domicilio={form.domicilio}
            domicilioLat={form.domicilioLat}
            domicilioLng={form.domicilioLng}
          />
        </div>

        {/* Row 1: Address and neighborhood */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Domicilio</label>
          <textarea 
            name="domicilio" 
            value={form.domicilio} 
            onChange={handleDomicilioChange} 
            required 
            className={styles.fieldTextarea}
            rows="3"
            placeholder="Ingrese la dirección completa (calle, número, esquina, referencias)"
          />
          {urlMapa && (
            <a
              href={urlMapa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.enlaceMapa}
              title={
                tieneUbicacionExacta(form)
                  ? 'Abre el punto elegido en el mapa'
                  : 'Abre Google Maps buscando la primera línea del domicilio'
              }
            >
              <i className="bi bi-geo-alt-fill" aria-hidden="true"></i>
              Ver en Google Maps
            </a>
          )}
        </div>
        
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Barrio</label>
          <AutocompletarOtroInput
            id="barrio"
            valor={form.barrio}
            aclarar={form.barrioOtro}
            opciones={BARRIOS}
            valorOtro="otro"
            onChange={(barrio, barrioOtro) => handleChangeMultiple({ barrio, barrioOtro })}
            required
            placeholder="Escriba el barrio"
            className={styles.fieldInput}
          />
        </div>

        {/* Row 2: Zone and phone */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>¿Está en zona de tolerancia?</label>
          <select 
            name="zonaTolerancia" 
            value={form.zonaTolerancia} 
            onChange={handleChange} 
            required={!form.fueraDeZonaAutorizado}
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="Sí">Sí</option>
            <option value="No">No</option>
          </select>
        </div>

        {/* Admin-only field: Fuera de zona autorizado */}
        {user?.role === 'administrador' && (
          <div className={styles.fieldContainer}>
            <label className={styles.fieldLabel}>
              <span style={{ color: '#dc3545', fontWeight: 'bold' }}>🔒 ADMIN:</span> Fuera de zona autorizado
            </label>
            <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
              <label>
                <input 
                  type="radio" 
                  name="fueraDeZonaAutorizado" 
                  checked={form.fueraDeZonaAutorizado === true} 
                  onChange={() => handleCheckbox({ target: { name: 'fueraDeZonaAutorizado', checked: true } })}
                /> Sí
              </label>
              <label>
                <input 
                  type="radio" 
                  name="fueraDeZonaAutorizado" 
                  checked={form.fueraDeZonaAutorizado === false} 
                  onChange={() => handleCheckbox({ target: { name: 'fueraDeZonaAutorizado', checked: false } })}
                /> No
              </label>
            </div>
            {form.fueraDeZonaAutorizado && (
              <div style={{ 
                marginTop: '8px', 
                padding: '8px', 
                backgroundColor: '#d1ecf1', 
                border: '1px solid #bee5eb', 
                borderRadius: '4px',
                fontSize: '0.9em',
                color: '#0c5460'
              }}>
                ✅ <strong>Autorización especial:</strong> Esta inscripción está autorizada para zona fuera de tolerancia
              </div>
            )}
          </div>
        )}

        {form.zonaTolerancia === 'Sí' && 
        <div style={{ 
          marginTop: '12px', 
          paddingTop: '12px', 
          borderTop: '1px solid rgba(0,0,0,0.1)',
          backgroundColor: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '6px',
          padding: '12px'
        }}>
          <strong style={{ color: '#92400e' }}>⚠️ INSCRIPCIÓN CONDICIONAL</strong>
          <div style={{ marginTop: '8px', fontSize: '0.95em', color: '#92400e' }}>
            Razones:
            <ul style={{ marginTop: '4px', marginBottom: '0', paddingLeft: '20px' }}>
                <li>Al estar en zona de tolerancia lo tomamos como inscripción condicional</li>
            </ul>
          </div>
        </div>
        }

        <div className={styles.fullWidth}>
          <Message variant="blue">
            <p><strong>¿Es una situación especial que amerita supervisión de un referente y están fuera de zona?</strong> Contactá con un voluntario referente o con la coordinación para continuar con la inscripción.</p>
          </Message>
        </div>

        <div className={styles.fullWidth}>
          <Message variant="blue">
            <p><strong>Adulto referente:</strong> es el adulto con quien el niño/a pasa más tiempo o con quien vive. No necesariamente es la persona que asiste a realizar la inscripción.</p>
          </Message>
        </div>

        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Teléfono fijo</label>
          <input 
            name="tel" 
            value={form.tel} 
            onChange={handlePhoneChange} 
            placeholder="XXXX XXXX" 
            className={styles.fieldInput}
            inputMode="numeric"
          />
        </div>

        {/* Row 3: Mobile phones */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Celular 1 (del adulto referente)</label>
          <input 
            name="cel1" 
            value={form.cel1} 
            onChange={handleChange} 
            placeholder="09X XXX XXX (y de quién es, ej.: madre)" 
            required 
            className={styles.fieldInput}
            maxLength={50}
          />
        </div>

        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Celular 2</label>
          <input 
            name="cel2" 
            value={form.cel2} 
            onChange={handleChange} 
            placeholder="09X XXX XXX (y de quién es, ej.: madre)" 
            className={styles.fieldInput}
            maxLength={50}
          />
        </div>

        {/* Row 4: Third mobile and inscriptor */}
        <div className={styles.fieldContainer}>
          <label className={`${styles.fieldLabel} ${styles.optional}`}>Celular 3</label>
          <input 
            name="cel3" 
            value={form.cel3} 
            onChange={handleChange} 
            placeholder="09X XXX XXX (y de quién es, ej.: madre)" 
            className={styles.fieldInput}
            maxLength={50}
          />
        </div>

        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>Nombre del adulto que viene a inscribir</label>
          <input 
            name="inscriptor" 
            value={form.inscriptor} 
            onChange={handleChange} 
            placeholder="Nombre y apellido del adulto que viene a inscribir"
            required 
            className={styles.fieldInput}
          />
        </div>

        {/* Row 5: Relationship - full width */}
        <div className={`${styles.fieldContainer} ${styles.fullWidth}`}>
          <label className={styles.fieldLabel}>Parentesco del adulto que asiste a inscribir</label>
          <input 
            name="parentesco" 
            value={form.parentesco} 
            onChange={handleChange} 
            placeholder="Ej: madre, padre, abuela, tío"
            required 
            className={styles.fieldInput}
          />
        </div>

        {/* Button container */}
        <div className={styles.buttonContainer}>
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
      </div>
    </FormCard>
  );
};

export default DomicilioContactoCard; 