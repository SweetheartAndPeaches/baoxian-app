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
    contentTypes: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    contentType: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: BorderRadius.full,
      gap: Spacing.sm,
    },
    input: {
      borderWidth: 1,
      borderRadius: BorderRadius.lg,
      padding: Spacing.md,
      fontSize: 16,
      height: 48,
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
    copyCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.md,
    },
    copyTitle: {
      fontWeight: 'bold',
    },
    copyTags: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    copyContent: {
      lineHeight: 24,
      paddingVertical: Spacing.sm,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
      marginTop: Spacing.sm,
    },
    tag: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: 4,
      borderRadius: BorderRadius.sm,
    },
  });
};
