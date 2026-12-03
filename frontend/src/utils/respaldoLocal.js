// Respaldo local de inscripciones: descarga un .json con todos los datos
// en la carpeta de descargas del dispositivo. El servidor corre en
// DigitalOcean y no tiene acceso al disco del dispositivo, así que el
// archivo lo genera el navegador (por eso sigue funcionando aunque el
// backend o la base de datos no respondan).

const limpiarParaNombre = (valor) => String(valor).replace(/[^0-9A-Za-z_-]/g, '');

const marcaDeTiempoLocal = (fecha) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}` +
    `_${pad(fecha.getHours())}-${pad(fecha.getMinutes())}-${pad(fecha.getSeconds())}`;
};

const descargarJson = (filename, contenido) => {
  const blob = new Blob([JSON.stringify(contenido, null, 2)], { type: 'application/json' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Fallback SIN CONEXIÓN: descarga el estado completo del formulario hasta la
 * sección indicada. Solo se usa cuando el guardado falla por falta de
 * conexión; con conexión no se genera ningún archivo por sección.
 * Nunca lanza: devuelve null si la descarga falla.
 * @param {Object} inscripcion - Datos del formulario hasta el momento
 * @param {string} seccion - Clave de la sección guardada (ej. 'card2')
 * @returns {string|null} Nombre del archivo descargado
 */
export const descargarRespaldoSeccionSinConexion = (inscripcion, seccion) => {
  try {
    const ahora = new Date();
    const ci = inscripcion.ci ? limpiarParaNombre(inscripcion.ci) : 'sin-ci';
    const filename = `inscripcion_${limpiarParaNombre(seccion)}_${ci}_${marcaDeTiempoLocal(ahora)}_SIN-CONEXION.json`;

    descargarJson(filename, {
      respaldo: {
        generadoEn: ahora.toISOString(),
        guardadoEnBaseDeDatos: false,
        seccion,
        error: 'Sin conexión con el servidor'
      },
      inscripcion
    });

    return filename;
  } catch (e) {
    console.error('Error descargando respaldo de la sección sin conexión:', e);
    return null;
  }
};

/**
 * Descarga la inscripción como .json en la carpeta de descargas. Se usa solo
 * al finalizar la inscripción.
 * Nunca lanza: si la descarga falla devuelve null, para no romper el
 * guardado principal.
 * @param {Object} inscripcion - Datos completos de la inscripción
 * @param {Object} opciones
 * @param {boolean} opciones.guardadoEnBaseDeDatos - Si el backend confirmó el guardado
 * @param {string} [opciones.error] - Mensaje de error del backend, si falló
 * @returns {string|null} Nombre del archivo descargado
 */
export const descargarRespaldoInscripcion = (inscripcion, { guardadoEnBaseDeDatos, error = null }) => {
  try {
    const ahora = new Date();
    const numero = inscripcion.numeroInscripcion
      ? limpiarParaNombre(inscripcion.numeroInscripcion)
      : 'sin-numero';
    const ci = inscripcion.ci ? limpiarParaNombre(inscripcion.ci) : 'sin-ci';
    const sufijo = guardadoEnBaseDeDatos ? '' : '_NO-GUARDADA';
    const filename = `inscripcion_${numero}_${ci}_${marcaDeTiempoLocal(ahora)}${sufijo}.json`;

    const contenido = {
      respaldo: {
        generadoEn: ahora.toISOString(),
        guardadoEnBaseDeDatos,
        error
      },
      inscripcion
    };

    descargarJson(filename, contenido);

    return filename;
  } catch (e) {
    console.error('Error descargando respaldo local de la inscripción:', e);
    return null;
  }
};
