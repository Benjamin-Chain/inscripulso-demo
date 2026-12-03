// Modo demo: se activa al compilar con REACT_APP_DEMO_MODE=true (lo hace el workflow de GitHub Pages).
// En ese modo no hace falta backend: las llamadas a /api las resuelve demo/backend.js en el navegador.
export const IS_DEMO = process.env.REACT_APP_DEMO_MODE === 'true';

// Credenciales de la demo (datos ficticios, sin valor fuera de esta versión).
export const DEMO_USERS = [
  { username: 'admin', password: 'demo1234', rol: 'Administración' },
  { username: 'voluntario', password: 'demo1234', rol: 'Voluntario' },
];
