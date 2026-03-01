import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.xl,
      paddingBottom: Spacing.xl,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.xl,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
    },
    backButton: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: Spacing.md,
    },
    headerContent: {
      flex: 1,
    },
    form: {
      marginBottom: Spacing.xl,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
    },
    label: {
      marginBottom: Spacing.md,
      fontWeight: '600',
    },
    copyTypes: {
      gap: Spacing.md,
      marginBottom: Spacing.xl,
    },
    copyTypeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.lg,
      borderWidth: 2,
      borderColor: theme.border,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.backgroundDefault,
    },
    copyTypeContent: {
      marginLeft: Spacing.md,
      flex: 1,
    },
    input: {
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      padding: Spacing.md,
      marginBottom: Spacing.lg,
      minHeight: 48,
      fontSize: 16,
    },
    generateButton: {
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.xl,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      marginTop: Spacing.md,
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
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
    },
    resultTitle: {
      marginBottom: Spacing.lg,
    },
    copyCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.lg,
    },
    typeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      backgroundColor: theme.primary + '15',
      borderRadius: BorderRadius.md,
    },
    copyTitle: {
      marginBottom: Spacing.md,
      lineHeight: 24,
    },
    section: {
      gap: Spacing.sm,
    },
    sectionContent: {
      lineHeight: 22,
    },
    highlights: {
      gap: Spacing.sm,
      marginTop: Spacing.sm,
    },
    highlightItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    callToAction: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.md,
      backgroundColor: theme.primary + '10',
      borderRadius: BorderRadius.md,
      marginTop: Spacing.sm,
    },
    tipsSection: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      padding: Spacing.md,
      backgroundColor: theme.accent + '10',
      borderRadius: BorderRadius.md,
      marginTop: Spacing.sm,
    },
  });
};
