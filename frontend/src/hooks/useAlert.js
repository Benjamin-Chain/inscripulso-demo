import { useState } from 'react';

export const useAlert = () => {
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState('info');

  const handleShowAlert = (message, type = 'info') => {
    setShowAlert(false);
    setTimeout(() => {
      setAlertMessage(message);
      setAlertType(type);
      setShowAlert(true);
    }, 10);
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
    setAlertMessage('');
    setAlertType('info');
  };

  return {
    showAlert,
    alertMessage,
    alertType,
    handleShowAlert,
    handleCloseAlert
  };
}; 