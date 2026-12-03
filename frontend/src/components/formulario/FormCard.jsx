import React, { useRef, useEffect } from 'react';

const FormCard = ({ title, expanded, onExpand, children }) => {
  const cardRef = useRef(null);

  useEffect(() => {
    if (expanded && cardRef.current) {
      // Esperar a que el contenido se renderice completamente
      setTimeout(() => {
        const cardElement = cardRef.current;
        if (cardElement) {
          // Calcular la posición del elemento
          const rect = cardElement.getBoundingClientRect();
          const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
          
          // Offset para dejar espacio arriba (navbar + margen)
          const offset = 80; // Ajusta este valor según tu diseño
          const targetPosition = rect.top + scrollTop - offset;
          
          // Scroll suave a la posición calculada
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          });
        }
      }, 150); // Aumentado el delay para dar tiempo a la animación de fadeIn
    }
  }, [expanded]);

  return (
    <div className="card" ref={cardRef}>
      <div className="card-header" onClick={onExpand} style={{cursor:'pointer'}}>
        <h3>{title}</h3>
        <span>{expanded ? '▼' : '►'}</span>
      </div>
      {expanded && (
        <div className="card-content">
          {children}
        </div>
      )}
    </div>
  );
};

export default FormCard; 