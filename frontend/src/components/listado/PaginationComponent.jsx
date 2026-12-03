import React from 'react';

const PaginationComponent = ({ 
  currentPage, 
  setCurrentPage, 
  totalPages, 
  getPageNumbers 
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination-container">
      {currentPage !== 1 && (
      <button
        onClick={() => setCurrentPage(currentPage - 1)}
        disabled={currentPage === 1}
        className="pagination-btn"
      >
        ← Anterior
      </button>
      )}

      {getPageNumbers().map((number, index) => (
        <button
          key={index}
          onClick={() => typeof number === 'number' && setCurrentPage(number)}
          disabled={typeof number === 'string'}
          className={`pagination-btn number ${number === currentPage ? 'active' : ''}`}
        >
          {number}
        </button>
      ))}

      {currentPage !== totalPages && (
      <button
        onClick={() => setCurrentPage(currentPage + 1)}
        className="pagination-btn"
        >
          Siguiente →
        </button>
      )}
    </div>
  );
};

export default PaginationComponent; 