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
    itemType: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.primary + '10',
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.sm,
    },
    itemTitle: {
      fontWeight: '600',
      marginTop: Spacing.xs,
    },
    itemPreview: {
      marginTop: Spacing.xs,
      lineHeight: 20,
    },
    watermarkBadge: {
      alignSelf: 'flex-start',
      marginTop: Spacing.xs,
      backgroundColor: theme.textMuted + '10',
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.sm,
    },
  });
};
