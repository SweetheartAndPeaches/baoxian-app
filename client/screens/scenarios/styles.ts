import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    header: {
      padding: Spacing.lg,
      paddingTop: Spacing['2xl'],
      gap: Spacing.xs,
    },
    aiBanner: {
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.md,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    aiBannerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    aiIcon: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.md,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: Spacing.md,
    },
    aiBannerText: {
      flex: 1,
    },
    aiBannerTitle: {
      fontWeight: '600',
    },
    categoryScroll: {
      paddingHorizontal: Spacing.lg,
      paddingBottom: Spacing.md,
      gap: Spacing.sm,
    },
    categoryChip: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.full,
      backgroundColor: theme.backgroundDefault,
    },
    scenarioList: {
      padding: Spacing.lg,
      gap: Spacing.md,
      paddingBottom: Spacing['5xl'],
    },
    loadingText: {
      textAlign: 'center',
      paddingVertical: Spacing.xl,
    },
    emptyText: {
      textAlign: 'center',
      paddingVertical: Spacing.xl,
    },
    scenarioCard: {
      backgroundColor: theme.backgroundDefault,
      borderWidth: 1,
      borderRadius: BorderRadius.lg,
      padding: Spacing.lg,
      gap: Spacing.sm,
    },
    scenarioHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    scenarioCategory: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    premiumBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 4,
      backgroundColor: '#F59E0B15',
      borderRadius: BorderRadius.sm,
    },
    scenarioTitle: {
      fontWeight: '600',
    },
    scenarioDesc: {
      marginTop: Spacing.xs,
      lineHeight: 20,
    },
    scenarioFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: theme.borderLight,
    },
  });
};
