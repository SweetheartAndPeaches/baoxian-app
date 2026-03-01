import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius, Theme } from '@/constants/theme';

export const createStyles = (theme: Theme) => {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      paddingTop: Spacing.xl,
      paddingBottom: Spacing["3xl"],
    },
    header: {
      paddingHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
    },
    section: {
      marginHorizontal: Spacing.lg,
      marginBottom: Spacing.xl,
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    faqItem: {
      paddingVertical: Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.borderLight,
    },
    faqQuestion: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    feedbackContainer: {
      gap: Spacing.md,
    },
    feedbackInput: {
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      padding: Spacing.md,
      minHeight: 120,
      fontSize: 14,
    },
    submitButton: {
      paddingVertical: Spacing.lg,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
    },
    contactButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.md,
    },
    contactText: {
      flex: 1,
    },
    guideButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.md,
    },
    guideText: {
      flex: 1,
    },
  });
};
