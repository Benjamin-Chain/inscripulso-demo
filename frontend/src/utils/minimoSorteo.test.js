import { contarParticipantesSorteo } from './minimoSorteo';

describe('contarParticipantesSorteo', () => {
  it('cuenta solo finalizadas que no están fuera de sorteo, por sexo', () => {
    const conteo = contarParticipantesSorteo([
      { estado: 'finalizado', sexo: 'M' },
      { estado: 'finalizado', sexo: 'F', fueraDeSorteo: false },
      { estado: 'pendiente', sexo: 'M' },
      { estado: 'finalizado', sexo: 'F', fueraDeSorteo: true }
    ]);
    expect(conteo).toEqual({ total: 2, varones: 1, ninas: 1 });
  });

  it('suma los hermanos que se inscriben juntos y descarta los sin nombre', () => {
    const conteo = contarParticipantesSorteo([
      {
        estado: 'finalizado',
        sexo: 'F',
        hermanosInscriben: [
          { nombre: 'Juan', sexo: 'M' },
          { nombre: '  ', sexo: 'M' },
          { nombre: 'Sin sexo', sexo: '' }
        ]
      }
    ]);
    expect(conteo).toEqual({ total: 3, varones: 1, ninas: 1 });
  });

  it('devuelve ceros sin inscriptos', () => {
    expect(contarParticipantesSorteo()).toEqual({ total: 0, varones: 0, ninas: 0 });
  });
});
