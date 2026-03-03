import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      paddingTop: Spacing.xl,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
      gap: Spacing.md,
    },
    backButton: {
      padding: Spacing.sm,
    },
    orderInfo: {
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
    },
    orderAmount: {
      alignItems: 'center',
      marginBottom: Spacing.xl,
      paddingBottom: Spacing.xl,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderLight,
    },
    amount: {
      fontSize: 36,
      fontWeight: 'bold',
      marginTop: Spacing.sm,
    },
    orderDetails: {
      gap: Spacing.md,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    paymentMethods: {
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
    },
    sectionTitle: {
      marginBottom: Spacing.lg,
    },
    paymentOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: BorderRadius.lg,
      marginBottom: Spacing.md,
    },
    paymentOptionLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    paymentIcon: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.lg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    bottomActions: {
      paddingHorizontal: Spacing.lg,
      paddingBottom: Spacing.xl,
      gap: Spacing.md,
    },
    payButton: {
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
    },
    cancelButton: {
      paddingVertical: Spacing.md,
      alignItems: 'center',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    modalContent: {
      width: '100%',
      padding: Spacing.xl,
      borderRadius: BorderRadius.xl,
      alignItems: 'center',
    },
    successIcon: {
      width: 80,
      height: 80,
      borderRadius: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: Spacing.lg,
    },
    modalTitle: {
      marginBottom: Spacing.sm,
    },
    modalText: {
      marginBottom: Spacing.xl,
      textAlign: 'center',
    },
    loadingContainer: {
      marginBottom: Spacing.lg,
    },
    loadingSpinner: {
      width: 50,
      height: 50,
      borderRadius: 25,
      borderWidth: 4,
      borderBottomColor: 'transparent',
      // 旋转动画
      transform: [{ rotate: '0deg' }],
    },
    countdownContainer: {
      width: '100%',
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      marginBottom: Spacing.lg,
    },
    qrCodeContainer: {
      width: 250,
      marginBottom: Spacing.md,
    },
    qrCode: {
      width: '100%',
      height: 250,
    },
    payUrlContainer: {
      width: '100%',
      padding: Spacing.lg,
      gap: Spacing.lg,
    },
    payUrlText: {
      textAlign: 'center',
    },
    modalButton: {
      width: '100%',
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
    },
  });
};
