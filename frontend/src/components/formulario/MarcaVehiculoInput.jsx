import React from 'react';
import AutocompletarOtroInput from './AutocompletarOtroInput';
import { CATALOGO_AUTOS, marcasDe } from '../../data/catalogoVehiculos';

/** Marca de vehículo: las que no están en la lista se guardan como 'Otro' + aclaración. */
const MarcaVehiculoInput = ({ marca, catalogo = CATALOGO_AUTOS, ...props }) => (
  <AutocompletarOtroInput
    {...props}
    valor={marca}
    opciones={marcasDe(catalogo)}
    valorOtro="Otro"
    placeholder="Escriba la marca"
  />
);

export default MarcaVehiculoInput;
