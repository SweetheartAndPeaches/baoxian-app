import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      backgroundColor: theme.backgroundRoot,
    },
    header: {
      padding: Spacing.lg,
      paddingTop: Spacing['2xl'],
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: Spacing.md,
    },
    profileButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      overflow: 'hidden',
    },
    subscriptionBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.backgroundTertiary,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.md,
      alignSelf: 'flex-start',
    },
    section: {
      padding: Spacing.lg,
      marginTop: Spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: Spacing.md,
    },
    sectionTitle: {
      fontWeight: '600',
    },
    quickActionsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.md,
    },
    actionCard: {
      width: '48%',
      backgroundColor: theme.backgroundDefault,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
    },
    actionIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: Spacing.md,
    },
    actionTitle: {
      fontWeight: '600',
      textAlign: 'center',
      marginBottom: Spacing.xs,
    },
    actionDesc: {
      textAlign: 'center',
    },
    taskList: {
      gap: Spacing.md,
    },
    loadingContainer: {
      padding: Spacing.xl,
      alignItems: 'center',
    },
    emptyContainer: {
      padding: Spacing['2xl'],
      alignItems: 'center',
      gap: Spacing.md,
    },
    emptyText: {
      marginTop: Spacing.xs,
    },
    taskItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.backgroundDefault,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      gap: Spacing.md,
    },
    taskIcon: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      justifyContent: 'center',
      alignItems: 'center',
    },
    taskInfo: {
      flex: 1,
      gap: 4,
    },
    upgradeBanner: {
      margin: Spacing.lg,
      marginTop: 0,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    upgradeContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    upgradeText: {
      gap: 4,
    },
  });
};
