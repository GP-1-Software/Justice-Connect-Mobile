import { CustomAlert } from '@/components/CustomAlert';
import { useTheme } from '@/contexts/ThemeContext';
import { useState } from 'react';

interface AlertConfig {
  title: string;
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info' | 'confirm';
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}

export const useCustomAlert = () => {
  const { isDark } = useTheme();
  const [alertConfig, setAlertConfig] = useState<AlertConfig | null>(null);

  const showAlert = (config: AlertConfig) => {
    setAlertConfig(config);
  };

  const hideAlert = () => {
    setAlertConfig(null);
  };

  const AlertComponent = alertConfig ? (
    <CustomAlert
      visible={!!alertConfig}
      title={alertConfig.title}
      message={alertConfig.message}
      type={alertConfig.type}
      isDark={isDark}
      onConfirm={() => {
        alertConfig.onConfirm?.();
        hideAlert();
      }}
      onCancel={
        alertConfig.onCancel
          ? () => {
              alertConfig.onCancel?.();
              hideAlert();
            }
          : undefined
      }
      confirmText={alertConfig.confirmText}
      cancelText={alertConfig.cancelText}
    />
  ) : null;

  return {
    showAlert,
    hideAlert,
    AlertComponent,
  };
};
