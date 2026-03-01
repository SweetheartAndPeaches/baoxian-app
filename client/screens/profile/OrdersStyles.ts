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
    },
    content: {
      padding: Spacing.xl,
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.lg,
      minHeight: 200,
    },
    loadingContainer: {
      padding: Spacing.xl,
      alignItems: 'center',
    },
    emptyContainer: {
      padding: Spacing.xl,
      alignItems: 'center',
      gap: Spacing.md,
    },
    emptyText: {
      marginTop: Spacing.md,
    },
    emptyHint: {
      marginTop: Spacing.sm,
      textAlign: 'center',
    },
    list: {
      gap: Spacing.md,
    },
    item: {
      marginBottom: Spacing.sm,
    },
    itemContent: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.md,
      gap: Spacing.sm,
    },
    itemHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    itemTitle: {
      fontWeight: '600',
    },
    statusBadge: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.sm,
    },
    itemDetails: {
      marginTop: Spacing.sm,
      gap: Spacing.xs,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    price: {
      fontWeight: '600',
      fontSize: 18,
    },
    transactionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: theme.borderLight,
    },
  });
};
