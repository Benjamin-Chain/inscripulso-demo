import { Link } from 'react-router-dom';
import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();
  return (
    <div className="home-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      {/* Welcome Header */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ 
          color: '#2c3e50', 
          fontSize: '2.5rem', 
          fontWeight: 'bold',
          marginBottom: '0.5rem'
        }}>
          Bienvenido a Centro Educativo Demo
        </h1>
      </div>

      {/* Information Box */}
      <div style={{
        backgroundColor: '#f8f9fa',
        border: '1px solid #dee2e6',
        borderRadius: '8px',
        padding: '2rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        marginBottom: '2rem'
      }}>
        <p style={{
          fontSize: '1.1rem',
          lineHeight: '1.6',
          color: '#495057',
          margin: '0',
          textAlign: 'justify'
        }}>
          Para realizar una inscripción, dirígete al apartado correspondiente de inscripciones. 
          Si tienes consultas sobre direcciones, por favor accede a la sección de consultas 
          con información sobre la zona y preguntas frecuentes.
        </p>
        
        <div style={{ marginTop: '1.5rem' }}>
          <Link 
            to="/consultas" 
            style={{
              color: '#007bff',
              textDecoration: 'none',
              fontSize: '1rem',
              fontWeight: '500'
            }}
            onMouseOver={(e) => e.target.style.textDecoration = 'underline'}
            onMouseOut={(e) => e.target.style.textDecoration = 'none'}
          >
            FAQ (Preguntas frecuentes)
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1rem',
        marginTop: '2rem'
      }}>
        <div style={{
          backgroundColor: '#e3f2fd',
          border: '1px solid #bbdefb',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center',
          transition: 'transform 0.2s ease',
          cursor: 'pointer'
        }}
        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        onClick={() => navigate('/inscriptos')}
        >
          <i className="bi bi-people" style={{ fontSize: '2rem', marginBottom: '0.5rem', display: 'block', color: '#1976d2' }}></i>
          <h3 style={{ color: '#1976d2', margin: '0.5rem 0' }}>Inscripciones</h3>
          <p style={{ color: '#424242', fontSize: '0.9rem', margin: '0' }}>
            Gestiona y consulta las inscripciones de estudiantes
          </p>
        </div>

        <div style={{
          backgroundColor: '#f3e5f5',
          border: '1px solid #e1bee7',
          borderRadius: '8px',
          padding: '1.5rem',
          textAlign: 'center',
          transition: 'transform 0.2s ease',
          cursor: 'pointer'
        }}
        onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        onClick={() => navigate('/consultas')}
        >
          <i className="bi bi-question-circle" style={{ fontSize: '2rem', marginBottom: '0.5rem', display: 'block', color: '#7b1fa2' }}></i>
          <h3 style={{ color: '#7b1fa2', margin: '0.5rem 0' }}>Consultas</h3>
          <p style={{ color: '#424242', fontSize: '0.9rem', margin: '0' }}>
            Información y ubicaciones de los centros educativos
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home; 