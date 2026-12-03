import { useState } from 'react';

export const useConfirmation = () => {
  const [confirmationConfig, setConfirmationConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    type: 'danger',
    onConfirm: () => {}
  });

  const showConfirmation = ({
    title = "Confirmar acción",
    message = "¿Estás seguro de que deseas continuar?",
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    type = "danger",
    onConfirm = () => {}
  }) => {
    setConfirmationConfig({
      isOpen: true,
      title,
      message,
      confirmText,
      cancelText,
      type,
      onConfirm
    });
  };

  const hideConfirmation = () => {
    setConfirmationConfig(prev => ({
      ...prev,
      isOpen: false
    }));
  };

  return {
    confirmationConfig,
    showConfirmation,
    hideConfirmation
  };
}; 