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
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.xl,
      gap: Spacing.md,
    },
    backButton: {
      padding: Spacing.sm,
    },
    headerContent: {
      flex: 1,
    },
    form: {
      gap: Spacing.lg,
    },
    label: {
      fontWeight: '600',
    },
    input: {
      borderWidth: 1,
      borderRadius: BorderRadius.lg,
      padding: Spacing.md,
      fontSize: 16,
      textAlignVertical: 'top',
    },
    generateButton: {
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      marginTop: Spacing.sm,
    },
    limitHint: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      justifyContent: 'center',
      padding: Spacing.sm,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.md,
    },
    limitText: {
      flex: 1,
      textAlign: 'center',
    },
    result: {
      marginTop: Spacing.xl,
      gap: Spacing.md,
    },
    resultTitle: {
      fontWeight: '600',
    },
    scriptCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.lg,
    },
    duration: {
      marginTop: Spacing.xs,
    },
    section: {
      padding: Spacing.md,
      backgroundColor: theme.backgroundTertiary,
      borderRadius: BorderRadius.md,
      gap: Spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    sectionType: {
      fontWeight: '600',
    },
    sectionText: {
      lineHeight: 22,
    },
  });
};
