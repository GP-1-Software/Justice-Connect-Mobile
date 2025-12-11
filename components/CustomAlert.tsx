import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info' | 'confirm';
  onConfirm?: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
  isDark?: boolean;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  type = 'info',
  onConfirm,
  onCancel,
  confirmText = 'حسناً',
  cancelText = 'إلغاء',
  isDark = false,
}) => {
  const getIconAndColor = () => {
    switch (type) {
      case 'success':
        return { icon: 'checkmark-circle', color: '#10b981', bg: isDark ? '#064e3b' : '#d1fae5' };
      case 'error':
        return { icon: 'close-circle', color: '#ef4444', bg: isDark ? '#7f1d1d' : '#fee2e2' };
      case 'warning':
        return { icon: 'warning', color: '#f59e0b', bg: isDark ? '#78350f' : '#fef3c7' };
      case 'confirm':
        return { icon: 'help-circle', color: '#3b82f6', bg: isDark ? '#1e3a8a' : '#dbeafe' };
      default:
        return { icon: 'information-circle', color: '#3b82f6', bg: isDark ? '#1e3a8a' : '#dbeafe' };
    }
  };

  const { icon, color, bg } = getIconAndColor();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel || onConfirm}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: isDark ? '#1f2937' : '#ffffff' }]}>
          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: bg }]}>
            <Ionicons name={icon as any} size={48} color={color} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: isDark ? '#f9fafb' : '#111827' }]}>
            {title}
          </Text>

          {/* Message */}
          <Text style={[styles.message, { color: isDark ? '#d1d5db' : '#6b7280' }]}>
            {message}
          </Text>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            {onCancel && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                onPress={onCancel}
              >
                <Text style={[styles.buttonText, { color: isDark ? '#f9fafb' : '#374151' }]}>
                  {cancelText}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.button, styles.confirmButton, { backgroundColor: color }]}
              onPress={onConfirm || onCancel}
            >
              <Text style={[styles.buttonText, { color: '#ffffff' }]}>
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  buttonContainer: {
    flexDirection: 'row-reverse',
    gap: 12,
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  confirmButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
});
