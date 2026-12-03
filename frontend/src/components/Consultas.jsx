import React, { useState } from 'react';
import './Consultas.css';

const Consultas = () => {
  const [expandedFaq, setExpandedFaq] = useState(null);

  const faqInscriptores = [
    {
      id: 1,
      question: "Si tengo un hijo en el liceo, ¿entra automáticamente el niño?",
      answer: "Informale al referente que no: el niño va a sorteo igual. Aclarando que no nos expedimos de quién entra a sorteo."
    },
    {
      id: 2,
      question: "Si tengo un hijo en primaria (hermano), ¿entra automáticamente o por sorteo?",
      answer: "Informale al referente que no entra automáticamente: irá a sorteo, pero primero se realiza el sorteo de hermanos. En el caso de gemelos, mellizos o medio hermanos con la misma edad, ese sorteo se hace antes que cualquier otro y entran con el mismo número."
    },
    {
      id: 3,
      question: "¿Se paga algún tipo de cuota?",
      answer: "Informale al referente que no, es gratuita. El uniforme también lo entrega la institución en primera instancia de manera gratuita; en caso de pérdidas o casos semejantes, se debe abonar y retirar en los respectivos distribuidores."
    },
    {
      id: 4,
      question: "¿Hay cupos limitados?",
      answer: "Sí, los cupos son limitados: para este año son 112 cupos. Si no hay cupos disponibles, ofrecele al referente anotarse en la lista de espera. Posterior a las inscripciones se informará sobre una etapa de sorteo para asignar los cupos."
    }
  ];

  const faqAdultosReferentes = [
    {
      id: 1,
      question: "¿Cuál es la edad reglamentaria para entrar en 1er año de primaria?",
      answer: "Informale al referente que son 6 años cumplidos al 30 de abril de 2027. En caso de algún motivo excluyente de escolaridad intermitente, hablar con la coordinación."
    },
    {
      id: 2,
      question: "¿Cuáles son los requisitos necesarios para realizar la inscripción?",
      answer: "Indicale al referente que debe concurrir un adulto referente junto con la cédula del menor."
    },
    {
      id: 3,
      question: "¿Hay que hacer pruebas de aptitud o conocimiento?",
      answer: "Informale al referente que no."
    },
    {
      id: 4,
      question: "¿Se requiere formación religiosa?",
      answer: "Informale al referente que no: los centros son laicos, gratuitos y de tiempo completo, por lo que tampoco se enseña ninguna formación religiosa."
    },
    {
      id: 5,
      question: "En caso de que el menor realice actividades extracurriculares durante el año, ¿puede salir antes estos días?",
      answer: "Informale al referente que no: todas las actividades extracurriculares que no forman parte de los centros se deberían realizar fuera del turno."
    },
    {
      id: 6,
      question: "¿Hay actividades extracurriculares?",
      answer: "Sí. Informale al referente que contamos con Fútbol, Básquetbol, Tenis de mesa y coro."
    },
    {
      id: 7,
      question: "¿Cuáles son los horarios de inscripción?",
      answer: "Informale al referente que las inscripciones están abiertas de lunes a viernes de 8:00 a 18:00 horas. Durante el período de inscripciones también se atiende los sábados de 9:00 a 13:00 horas."
    },
    {
      id: 8,
      question: "¿Hay límites de zona para inscribirse?",
      answer: "Sí, existe una zonificación establecida. Consultá el Mapa de Limitantes de Zona que está más abajo en esta misma pantalla para verificar si el domicilio del referente se encuentra dentro de la zona."
    },
    {
      id: 9,
      question: "¿Cuándo comienzan las clases?",
      answer: "Informale al referente que se estima que el año lectivo comience el 15 de febrero. Las fechas específicas se comunican con anticipación a través de la app Mi Centro."
    },
    {
      id: 10,
      question: "¿Ofrecen comedor escolar?",
      answer: "Sí. Informale al referente que contamos con servicio de comedor para todos los estudiantes, y que todos los fines de semana se notifica el menú por la app Mi Centro. Es obligatorio a menos que se indique lo contrario en la inscripción médica: desayuno, almuerzo y merienda."
    },
    {
      id: 11,
      question: "¿Qué pasa si mi hijo/a tiene necesidades educativas especiales?",
      answer: "Informale al referente que contamos con un equipo especializado (psicopedagoga, maestra especializada, psicólogo y trabajadores sociales) para atender estudiantes con necesidades educativas especiales. Pedile que lo informe durante la inscripción para poder brindar el mejor acompañamiento."
    },
    {
      id: 12,
      question: "¿Tienen en cuenta los ingresos del núcleo familiar para las inscripciones?",
      answer: "Informale al referente que sí: se preguntarán ingresos y, de quedar en el sorteo, se verificarán a modo de no superar cierto monto establecido."
    },
    {
      id: 13,
      question: "¿Cómo se realiza el sorteo?",
      answer: "Informale al referente que el sorteo se realizará normalmente a fines de octubre ante un Escribano Público, quien define aleatoriamente la lista de ingresos y de suplentes. Inmediatamente después del sorteo, se difunde el resultado por todos los medios posibles."
    }
  ];

  const toggleFaq = (faqId) => {
    setExpandedFaq(expandedFaq === faqId ? null : faqId);
  };

  return (
    <div className="consultas-container">
      <div className="consultas-header">
        <h1 className="consultas-title">Consultas</h1>
        <p className="consultas-subtitle">
          Encuentra respuestas a las preguntas más frecuentes y consulta el mapa de limitantes de zona
        </p>
      </div>

      {/* FAQ Section */}
      <div className="faq-section">
        <h2 className="section-title">
          <i className="bi bi-question-circle section-icon"></i>
          Preguntas Frecuentes (FAQ)
        </h2>
        
        {/* Subsección Inscriptores */}
        <div className="faq-subsection">
          <h3 className="subsection-title">
            <i className="bi bi-pencil-square"></i> Inscriptores
          </h3>
          <div className="faq-container">
            {faqInscriptores.map((faq) => (
              <div key={`inscriptor-${faq.id}`} className="faq-item">
                <button
                  className={`faq-question ${expandedFaq === `inscriptor-${faq.id}` ? 'active' : ''}`}
                  onClick={() => toggleFaq(`inscriptor-${faq.id}`)}
                >
                  <span className="faq-question-text">{faq.question}</span>
                  <span className="faq-toggle-icon">
                    {expandedFaq === `inscriptor-${faq.id}` ? '−' : '+'}
                  </span>
                </button>
                
                {expandedFaq === `inscriptor-${faq.id}` && (
                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Subsección Adultos Referentes */}
        <div className="faq-subsection">
          <h3 className="subsection-title">
            <i className="bi bi-person-check"></i> Adultos Referentes
          </h3>
          <div className="faq-container">
            {faqAdultosReferentes.map((faq) => (
              <div key={`referente-${faq.id}`} className="faq-item">
                <button
                  className={`faq-question ${expandedFaq === `referente-${faq.id}` ? 'active' : ''}`}
                  onClick={() => toggleFaq(`referente-${faq.id}`)}
                >
                  <span className="faq-question-text">{faq.question}</span>
                  <span className="faq-toggle-icon">
                    {expandedFaq === `referente-${faq.id}` ? '−' : '+'}
                  </span>
                </button>
                
                {expandedFaq === `referente-${faq.id}` && (
                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Maps Section */}
      <div className="maps-section">
        <h2 className="section-title">
          <i className="bi bi-geo-alt section-icon"></i>
          Mapa de Limitantes de Zona
        </h2>
        
        <div className="maps-info">
          <p className="maps-description">
            Consultá en el siguiente mapa las zonas de limitantes del Centro Educativo Demo.
            Es importante verificar que el domicilio del referente se encuentre dentro de la zona correspondiente para la inscripción.
          </p>
        </div>

        <div className="maps-info">
          <p className="maps-description">
            En esta versión de demostración no se incluye el mapa original. La verificación de zona se hace
            automáticamente en el formulario, al ubicar el domicilio en el mapa de la sección 2.
          </p>
        </div>

        <div className="maps-footer">
          <div className="maps-note">
            <p>
              <strong>Nota importante:</strong> Si el domicilio del referente se encuentra fuera de la zona establecida,
              consultá con la coordinación sobre disponibilidad y opciones especiales.
            </p>
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="contact-section">
        <h2 className="section-title">
          <i className="bi bi-telephone section-icon"></i>
          ¿Necesitás más información?
        </h2>
        
        <div className="contact-grid">
          <div className="contact-card">
            <h3>Teléfono</h3>
            <p><i className="bi bi-telephone"></i> 2900 0000 (interno 100)</p>
          </div>
          
          <div className="contact-card">
            <h3>Email</h3>
            <p><i className="bi bi-envelope"></i> inscripciones@ejemplo.edu.uy</p>
          </div>
          
          <div className="contact-card">
            <h3>Horarios de Atención</h3>
            <p><i className="bi bi-clock"></i> Lunes a Viernes: 8:00 - 18:00</p>
            <p><i className="bi bi-clock"></i> Sábados: 9:00 - 13:00</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Consultas; 