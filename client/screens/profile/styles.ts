import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      backgroundColor: theme.backgroundRoot,
    },
    header: {
      alignItems: 'center',
      padding: Spacing.xl,
      paddingTop: Spacing['2xl'],
      gap: Spacing.md,
    },
    avatarContainer: {
      marginBottom: Spacing.sm,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: theme.backgroundDefault,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: theme.border,
    },
    subscriptionBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.full,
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
    loadingContainer: {
      padding: Spacing.xl,
      alignItems: 'center',
    },
    limits: {
      gap: Spacing.md,
    },
    limitItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    limitIcon: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.backgroundDefault,
      justifyContent: 'center',
      alignItems: 'center',
    },
    limitInfo: {
      flex: 1,
      gap: 4,
    },
    limitBar: {
      width: 60,
      height: 6,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.full,
      overflow: 'hidden',
    },
    limitProgress: {
      height: '100%',
      borderRadius: BorderRadius.full,
    },
    menuList: {
      gap: Spacing.xs,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.sm,
    },
    menuLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    menuIcon: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      justifyContent: 'center',
      alignItems: 'center',
    },
    menuRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    badge: {
      backgroundColor: '#EF4444',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      borderRadius: BorderRadius.sm,
    },
    footer: {
      alignItems: 'center',
      paddingVertical: Spacing.xl,
      marginTop: Spacing.lg,
    },
  });
};
