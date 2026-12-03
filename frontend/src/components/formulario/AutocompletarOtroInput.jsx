import React, { useEffect, useState } from 'react';

// Lo que se muestra en el input a partir de lo guardado: la opción, o lo que
// se escribió si no estaba en la lista (se guarda como valorOtro + aclaración).
const textoGuardado = (valor, aclarar, valorOtro) => (valor === valorOtro ? aclarar || '' : valor || '');

/**
 * Campo con autocompletado: se escribe y se sugieren las opciones de la lista.
 * Si lo escrito coincide con una opción se guarda esa opción; si no, se guarda
 * `valorOtro` y lo escrito va a la aclaración. Así no hace falta un campo
 * "Otro" aparte (los datos guardados son los mismos que con un select + otro).
 */
const AutocompletarOtroInput = ({ id, opciones, valorOtro, valor, aclarar, onChange, required, className, placeholder }) => {
  const [texto, setTexto] = useState(textoGuardado(valor, aclarar, valorOtro));

  // Si el valor cambia desde afuera (ej. al cargar la inscripción), se resincroniza
  useEffect(() => {
    const guardado = textoGuardado(valor, aclarar, valorOtro);
    setTexto((actual) => (actual.trim().toLowerCase() === guardado.trim().toLowerCase() ? actual : guardado));
  }, [valor, aclarar, valorOtro]);

  const handleInput = (e) => {
    const escrito = e.target.value;
    setTexto(escrito);
    const limpio = escrito.trim();
    if (!limpio) {
      onChange('', '');
      return;
    }
    const coincidencia = opciones.find((o) => o.toLowerCase() === limpio.toLowerCase());
    if (coincidencia) {
      onChange(coincidencia, '');
    } else {
      onChange(valorOtro, limpio);
    }
  };

  return (
    <>
      <input
        id={id}
        list={`${id}-opciones`}
        value={texto}
        onChange={handleInput}
        onBlur={() => setTexto(textoGuardado(valor, aclarar, valorOtro))}
        required={required}
        autoComplete="off"
        placeholder={placeholder}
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

export default AutocompletarOtroInput;
