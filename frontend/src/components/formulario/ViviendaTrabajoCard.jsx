import React from 'react';
import FormCard from './FormCard';
import MarcaVehiculoInput from './MarcaVehiculoInput';
import ModeloVehiculoInput from './ModeloVehiculoInput';
import { CATALOGO_AUTOS, CATALOGO_MOTOS } from '../../data/catalogoVehiculos';
import { validateAnioVehiculo } from '../../utils/validationUtils';
import styles from './ViviendaTrabajoCard.module.css';

const ViviendaTrabajoCard = ({ form, handleChange, handleChangeMultiple, expanded, onExpand, onNextSection, currentCardKey, nextCardKey }) => {
  const anioAutoError = validateAnioVehiculo(form.anioAuto, 'Año del auto/camioneta');
  const anioMotoError = validateAnioVehiculo(form.anioMoto, 'Año de la moto');

  return (
    <FormCard 
      title="6. Vivienda, trabajo y bienes" 
      expanded={expanded} 
      onExpand={onExpand}
    >
      <div className={styles.compactGrid}>
        {/* Work situation */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>La persona a cargo del niño/a que proporciona mayores ingresos al hogar...</label>
          <select 
            name="trabajo" 
            value={form.trabajo} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="fijoMayor8">Tiene un trabajo fijo y trabaja al menos 8 horas por día</option>
            <option value="fijoMenor8">Tiene un trabajo fijo y trabaja menos de 8 horas por día</option>
            <option value="jubilado">Es jubilado</option>
            <option value="pensionista">Es pensionista</option>
            <option value="ocasionales">No tiene trabajo fijo, pero hace trabajos ocasionales (changas)</option>
            <option value="buscando">No trabaja y está buscando trabajo</option>
            <option value="noBuscando">No trabaja y no está buscando trabajo</option>
            <option value="otro">Otro</option>
          </select>

          {/* Conditional field for "otro" */}
          {form.trabajo === 'otro' && (
            <div className={styles.conditionalField}>
              <label className={styles.fieldLabel}>Aclarar tipo de trabajo</label>
              <input 
                name="trabajoOtroAclarar" 
                value={form.trabajoOtroAclarar} 
                onChange={handleChange} 
                required={form.trabajo === 'otro'} 
                className={styles.fieldInput}
                placeholder="Especificar tipo de trabajo o situación laboral"
              />
            </div>
          )}
        </div>

        {/* Housing situation */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>¿Cuál es la situación de la vivienda en la que viven?</label>
          <select 
            name="vivienda" 
            value={form.vivienda} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="viviendaTerreno">Es propietario de la vivienda y el terreno</option>
            <option value="viviendaSolo">Es propietario de la vivienda solamente</option>
            <option value="alquila">Alquila</option>
            <option value="cedida">Vive con el niño en una casa cedida por el propietario</option>
            <option value="viviendaFamiliar">Vive con el niño en la casa de un familiar</option>
            <option value="ocupaTerreno">Ocupa el terreno</option>
            <option value="ocupaVivienda">Ocupa la vivienda</option>
            <option value="viviendaOtro">Otros</option>
          </select>

          {/* Conditional field for "viviendaOtro" */}
          {form.vivienda === 'viviendaOtro' && (
            <div className={styles.conditionalField}>
              <label className={styles.fieldLabel}>Aclarar</label>
              <input 
                name="viviendaOtroAclarar" 
                value={form.viviendaOtroAclarar} 
                onChange={handleChange} 
                required={form.vivienda === 'viviendaOtro'} 
                className={styles.fieldInput}
              />
            </div>
          )}
        </div>

        {/* Monthly housing expense: rent, mortgage/loan installment, property taxes, etc. */}
        {form.vivienda && (
          <div className={styles.fieldContainer}>
            <label className={`${styles.fieldLabel} ${styles.optional}`}>
              {form.vivienda === 'alquila'
                ? 'Monto mensual del alquiler (opcional)'
                : 'Gastos mensuales de la vivienda (opcional)'}
            </label>
            <input
              name="gastoVivienda"
              value={form.gastoVivienda || ''}
              onChange={(e) => handleChange({
                target: { name: 'gastoVivienda', value: e.target.value.replace(/[^0-9.]/g, '') }
              })}
              className={styles.fieldInput}
              placeholder="Ej: 15000"
              inputMode="numeric"
            />
            <div className={styles.fieldHint}>
              Monto mensual en pesos de alquiler, cuota de la vivienda, contribución u otros gastos de la vivienda
              (no incluye comida, luz, agua ni otros servicios). Dejar vacío si no tiene.
            </div>
          </div>
        )}

        {/* Vehicle situation */}
        <div className={styles.fieldContainer}>
          <label className={styles.fieldLabel}>¿Tienen algún vehículo a disposición?</label>
          <select 
            name="vehiculo" 
            value={form.vehiculo} 
            onChange={handleChange} 
            required 
            className={styles.fieldSelect}
          >
            <option value="">Seleccione</option>
            <option value="autoymoto">Auto/camioneta y moto</option>
            <option value="auto">Auto/Camioneta</option>
            <option value="moto">Moto</option>
            <option value="no">No tiene</option>
            <option value="vehiculoOtro">Otro</option>
          </select>

          {/* Conditional field for "vehiculoOtro" */}
          {form.vehiculo === 'vehiculoOtro' && (
            <div className={styles.conditionalField}>
              <label className={styles.fieldLabel}>Aclarar</label>
              <input 
                name="vehiculoOtroAclarar" 
                value={form.vehiculoOtroAclarar} 
                onChange={handleChange} 
                required={form.vehiculo === 'vehiculoOtro'} 
                className={styles.fieldInput}
              />
            </div>
          )}

          {/* Vehicle details for auto/autoymoto */}
          {(form.vehiculo === 'auto' || form.vehiculo === 'autoymoto') && (
            <div className={styles.vehicleDetails}>
              <div className={styles.vehicleDetailsTitle}>Detalles del Auto/Camioneta</div>
              
              {/* Brand selection */}
              <div className={styles.vehicleRowSingle}>
                <label className={styles.fieldLabel}>Marca</label>
                <MarcaVehiculoInput
                  id="marca-auto"
                  catalogo={CATALOGO_AUTOS}
                  marca={form.marcaAuto}
                  aclarar={form.marcaAutoOtroAclarar}
                  onChange={(marca, aclarar) => handleChangeMultiple({ marcaAuto: marca, marcaAutoOtroAclarar: aclarar })}
                  required
                  className={styles.fieldInput}
                />
              </div>

              {/* Model and year */}
              <div className={styles.inlineFields}>
                <div className={styles.inlineField}>
                  <label className={styles.fieldLabel}>Modelo</label>
                  <ModeloVehiculoInput
                    id="modelo-auto"
                    catalogo={CATALOGO_AUTOS}
                    marca={form.marcaAuto}
                    modelo={form.modeloAuto}
                    onChange={(modelo) => handleChangeMultiple({ modeloAuto: modelo })}
                    onElegirMarcaModelo={(marca, modelo) => handleChangeMultiple({ marcaAuto: marca, marcaAutoOtroAclarar: '', modeloAuto: modelo })}
                    required
                    className={styles.fieldInput}
                  />
                </div>
                <div className={styles.inlineField}>
                  <label className={styles.fieldLabel}>Año</label>
                  <input 
                    name="anioAuto" 
                    value={form.anioAuto} 
                    onChange={handleChange} 
                    required 
                    inputMode="numeric"
                    maxLength={4}
                    className={`${styles.fieldInput} ${styles.smallInput}`}
                  />
                  {!anioAutoError.isValid && (
                    <div className={styles.errorMessage}>{anioAutoError.message}</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Motorcycle details for moto/autoymoto */}
          {(form.vehiculo === 'moto' || form.vehiculo === 'autoymoto') && (
            <div className={styles.vehicleDetails}>
              <div className={styles.vehicleDetailsTitle}>Detalles de la Moto</div>
              
              {/* Brand selection */}
              <div className={styles.vehicleRowSingle}>
                <label className={styles.fieldLabel}>Marca</label>
                <MarcaVehiculoInput
                  id="marca-moto"
                  catalogo={CATALOGO_MOTOS}
                  marca={form.marcaMoto}
                  aclarar={form.marcaMotoOtroAclarar}
                  onChange={(marca, aclarar) => handleChangeMultiple({ marcaMoto: marca, marcaMotoOtroAclarar: aclarar })}
                  required
                  className={styles.fieldInput}
                />
              </div>

              {/* Model and year */}
              <div className={styles.inlineFields}>
                <div className={styles.inlineField}>
                  <label className={styles.fieldLabel}>Modelo</label>
                  <ModeloVehiculoInput
                    id="modelo-moto"
                    catalogo={CATALOGO_MOTOS}
                    marca={form.marcaMoto}
                    modelo={form.modeloMoto}
                    onChange={(modelo) => handleChangeMultiple({ modeloMoto: modelo })}
                    onElegirMarcaModelo={(marca, modelo) => handleChangeMultiple({ marcaMoto: marca, marcaMotoOtroAclarar: '', modeloMoto: modelo })}
                    required
                    className={styles.fieldInput}
                  />
                </div>
                <div className={styles.inlineField}>
                  <label className={styles.fieldLabel}>Año</label>
                  <input 
                    name="anioMoto" 
                    value={form.anioMoto} 
                    onChange={handleChange} 
                    required 
                    inputMode="numeric"
                    maxLength={4}
                    className={`${styles.fieldInput} ${styles.smallInput}`}
                  />
                  {!anioMotoError.isValid && (
                    <div className={styles.errorMessage}>{anioMotoError.message}</div>
                  )}
                </div>
              </div>
            </div>
          )}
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

export default ViviendaTrabajoCard; 