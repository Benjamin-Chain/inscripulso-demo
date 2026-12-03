import React, { useMemo } from 'react';
import { CATALOGO_AUTOS, modelosDe, opcionesMarcaModelo, parseMarcaModelo } from '../../data/catalogoVehiculos';

/**
 * Modelo de vehículo con sugerencias. Con la marca elegida sugiere sus modelos; sin
 * marca sugiere "MODELO (MARCA)" de todo el catálogo, y al elegir una completa también
 * la marca (para quien conoce el modelo pero no la marca). Lo que no esté en el
 * catálogo se escribe igual como texto libre.
 */
const ModeloVehiculoInput = ({ id, catalogo = CATALOGO_AUTOS, marca, modelo, onChange, onElegirMarcaModelo, required, className }) => {
  const combinaciones = useMemo(() => opcionesMarcaModelo(catalogo), [catalogo]);
  const sinMarca = !marca;
  const opciones = sinMarca ? combinaciones : modelosDe(catalogo, marca);

  const handleInput = (e) => {
    const escrito = e.target.value;
    const combinacion = sinMarca ? parseMarcaModelo(catalogo, escrito) : null;
    if (combinacion) {
      onElegirMarcaModelo(combinacion.marca, combinacion.modelo);
    } else {
      onChange(escrito);
    }
  };

  return (
    <>
      <input
        id={id}
        name={id}
        list={`${id}-opciones`}
        value={modelo || ''}
        onChange={handleInput}
        required={required}
        autoComplete="off"
        placeholder={sinMarca ? 'Escriba el modelo o la marca' : 'Escriba el modelo'}
        className={className}
      />
      <datalist id={`${id}-opciones`}>
        {opciones.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
};

export default ModeloVehiculoInput;
