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
      alignItems: 'center',
    },
  });
};
