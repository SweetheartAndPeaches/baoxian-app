import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/hooks/useTheme';

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons?: Array<{
    text: string;
    style?: 'default' | 'cancel' | 'destructive';
    onPress?: () => void;
  }>;
  onClose?: () => void;
}

export default function CustomAlert({
  visible,
  title,
  message,
  buttons,
  onClose,
}: CustomAlertProps) {
  const { theme, isDark } = useTheme();

  console.log('[CustomAlert] Render:', { visible, title, message, buttonsCount: buttons?.length || 0 });

  const defaultButtons = [
    { text: '确定', style: 'default' as const, onPress: onClose },
  ];

  const alertButtons = buttons || defaultButtons;

  if (!visible) {
    return null;
  }

  console.log('[CustomAlert] Rendering modal with:', { title, message });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.backgroundDefault }]}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.textSecondary }]}>
            {message}
          </Text>
          <View style={styles.buttonContainer}>
            {alertButtons.map((button, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.button,
                  button.style === 'destructive' && { backgroundColor: theme.error },
                  button.style === 'cancel' && { backgroundColor: theme.backgroundTertiary },
                  button.style === 'default' && { backgroundColor: theme.primary },
                ]}
                onPress={() => {
                  console.log('[CustomAlert] Button pressed:', button.text);
                  if (button.onPress) {
                    button.onPress();
                  } else if (onClose) {
                    onClose();
                  }
                }}
              >
                <Text
                  style={[
                    styles.buttonText,
                    {
                      color:
                        button.style === 'destructive'
                          ? '#fff'
                          : button.style === 'cancel'
                          ? theme.textPrimary
                          : '#fff',
                    },
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 9999,
  },
  container: {
    borderRadius: 12,
    padding: 24,
    width: Math.min(320, Dimensions.get('window').width - 40),
    maxHeight: Dimensions.get('window').height * 0.8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10000,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonContainer: {
    gap: 8,
  },
  button: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
