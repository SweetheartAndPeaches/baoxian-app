import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      padding: Spacing.lg,
      paddingBottom: Spacing['5xl'],
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.xl,
      paddingTop: Spacing.md,
    },
    backButton: {
      padding: Spacing.sm,
      marginRight: Spacing.sm,
    },
    headerContent: {
      flex: 1,
    },
    form: {
      marginBottom: Spacing.xl,
    },
    inputGroup: {
      marginBottom: Spacing.lg,
    },
    label: {
      marginBottom: Spacing.sm,
      fontWeight: '600',
    },
    input: {
      backgroundColor: theme.backgroundTertiary,
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.md,
      fontSize: 16,
    },
    textArea: {
      minHeight: 120,
      paddingTop: Spacing.md,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      marginBottom: Spacing.lg,
    },
    analyzeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.xl,
      borderRadius: BorderRadius.lg,
      marginTop: Spacing.md,
      marginBottom: Spacing.md,
    },
    buttonContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    loadingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    tipsContainer: {
      flexDirection: 'row',
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      alignItems: 'flex-start',
    },
    result: {
      marginTop: Spacing.xl,
    },
    resultTitle: {
      marginBottom: Spacing.md,
    },
    loadingResultContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing['2xl'],
    },
    resultContent: {
      gap: Spacing.md,
    },
    resultSection: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
    },
    resultSectionTitle: {
      marginBottom: Spacing.sm,
      fontWeight: '600',
    },
    resultSectionContent: {
      marginBottom: Spacing.xs,
      lineHeight: 24,
    },
  });
};
