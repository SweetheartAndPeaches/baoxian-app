import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      padding: Spacing.lg,
      backgroundColor: theme.backgroundRoot,
    },
    header: {
      marginBottom: Spacing.xl,
      gap: Spacing.sm,
    },
    plans: {
      gap: Spacing.lg,
    },
    planCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.xl,
      gap: Spacing.md,
      position: 'relative',
    },
    popularCard: {
      borderWidth: 2,
      borderColor: theme.primary,
    },
    disabledCard: {
      opacity: 0.6,
    },
    popularBadge: {
      position: 'absolute',
      top: -1,
      right: Spacing.lg,
      paddingHorizontal: Spacing.md,
      paddingVertical: 4,
      borderRadius: BorderRadius.full,
    },
    price: {
      fontWeight: 'bold',
      marginTop: Spacing.xs,
    },
    yearlyPrice: {
      marginTop: Spacing.xs,
    },
    features: {
      gap: Spacing.sm,
      marginVertical: Spacing.md,
    },
    feature: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    upgradeButton: {
      paddingVertical: Spacing.md,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
    },
  });
};
