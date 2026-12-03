import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ModeloVehiculoInput from './ModeloVehiculoInput';

const opcionesDe = (container) => [...container.querySelectorAll('datalist option')].map((o) => o.value);

const renderizar = (props) => {
  const onChange = jest.fn();
  const onElegirMarcaModelo = jest.fn();
  const vista = render(<ModeloVehiculoInput id="modelo-auto" modelo="" onChange={onChange} onElegirMarcaModelo={onElegirMarcaModelo} {...props} />);
  return { ...vista, onChange, onElegirMarcaModelo, input: screen.getByRole('combobox') };
};

test('con marca elegida sugiere solo los modelos de esa marca', () => {
  const { container } = renderizar({ marca: 'TOYOTA' });
  const opciones = opcionesDe(container);
  expect(opciones).toContain('HILUX');
  expect(opciones).not.toContain('GOL');
});

test('sin marca sugiere "MODELO (MARCA)" y al elegir una completa marca y modelo', () => {
  const { container, input, onChange, onElegirMarcaModelo } = renderizar({ marca: '' });
  expect(opcionesDe(container)).toContain('GOL (VOLKSWAGEN)');
  fireEvent.change(input, { target: { value: 'GOL (VOLKSWAGEN)' } });
  expect(onElegirMarcaModelo).toHaveBeenCalledWith('VOLKSWAGEN', 'GOL');
  expect(onChange).not.toHaveBeenCalled();
});

test('un modelo que no está en el catálogo se escribe como texto libre', () => {
  const { input, onChange, onElegirMarcaModelo } = renderizar({ marca: '' });
  fireEvent.change(input, { target: { value: 'Modelo raro' } });
  expect(onChange).toHaveBeenCalledWith('Modelo raro');
  expect(onElegirMarcaModelo).not.toHaveBeenCalled();
});

test('con una marca fuera del catálogo no sugiere modelos', () => {
  const { container } = renderizar({ marca: 'Otro' });
  expect(opcionesDe(container)).toEqual([]);
});
