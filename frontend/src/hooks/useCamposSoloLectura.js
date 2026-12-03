import { useEffect } from 'react';

const SELECTOR_CAMPOS = 'input, select, textarea';

const deshabilitarCampos = (contenedor) => {
  contenedor.querySelectorAll(SELECTOR_CAMPOS).forEach((campo) => {
    if (!campo.disabled) campo.disabled = true;
  });
};

/**
 * Deja todos los campos (input/select/textarea) del contenedor deshabilitados
 * mientras `activo` sea true. Se usa un observer porque las cards montan y
 * desmontan campos solas (secciones que se expanden, hermanos que se agregan),
 * y así los botones de navegación entre secciones siguen funcionando.
 */
export const useCamposSoloLectura = (contenedorRef, activo) => {
  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!activo || !contenedor) return undefined;

    deshabilitarCampos(contenedor);
    const observer = new MutationObserver(() => deshabilitarCampos(contenedor));
    observer.observe(contenedor, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [contenedorRef, activo]);
};
