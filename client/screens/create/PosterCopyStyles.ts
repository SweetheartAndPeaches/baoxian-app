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
      height: 48,
    },
    styleOptions: {
      gap: Spacing.md,
    },
    styleOption: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: BorderRadius.lg,
      gap: Spacing.md,
    },
    styleOptionContent: {
      flex: 1,
      gap: 4,
    },
    generateButton: {
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      marginTop: Spacing.sm,
    },
    optionsContainer: {
      gap: Spacing.md,
    },
    optionsTitle: {
      fontWeight: '600',
    },
    optionsGrid: {
      flexDirection: 'row',
      gap: Spacing.md,
      flexWrap: 'wrap',
    },
    optionCard: {
      flex: 1,
      minWidth: '45%',
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: BorderRadius.lg,
      gap: Spacing.xs,
    },
    optionCardSelected: {
      borderWidth: 2,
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
    posterPreview: {
      gap: Spacing.md,
    },
    posterImage: {
      width: '100%',
      aspectRatio: 9 / 16,
      borderRadius: BorderRadius.lg,
    },
    downloadButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.md,
      backgroundColor: theme.primary,
      borderRadius: BorderRadius.lg,
    },
    copyCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.md,
    },
    copyTitle: {
      fontWeight: 'bold',
      textAlign: 'center',
    },
    copySubtitle: {
      textAlign: 'center',
      lineHeight: 22,
    },
    copyContent: {
      gap: Spacing.sm,
    },
    copyItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: Spacing.xs,
    },
    callToAction: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: Spacing.md,
      backgroundColor: theme.primary + '10',
      borderRadius: BorderRadius.lg,
      marginTop: Spacing.sm,
    },
    backgroundImage: {
      width: '100%',
      height: 200,
      borderRadius: BorderRadius.md,
      marginBottom: Spacing.md,
    },
    copyText: {
      lineHeight: 24,
      paddingVertical: Spacing.sm,
    },
    cta: {
      fontWeight: 'bold',
    },
  });
};
