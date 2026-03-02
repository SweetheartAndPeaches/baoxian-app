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
    input: {
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      padding: Spacing.md,
      marginBottom: Spacing.lg,
      minHeight: 48,
      fontSize: 16,
    },
    textArea: {
      minHeight: 100,
      textAlignVertical: 'top',
    },
    styleOptions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
      marginBottom: Spacing.lg,
    },
    styleOption: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderWidth: 2,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.backgroundDefault,
    },
    styleOptionSelected: {
      backgroundColor: theme.primary + '15',
      borderColor: theme.primary,
    },
    styleOptionText: {
      fontSize: 14,
    },
    uploadButton: {
      borderWidth: 2,
      borderRadius: BorderRadius.lg,
      marginBottom: Spacing.md,
      overflow: 'hidden',
      minHeight: 200,
      justifyContent: 'center',
      alignItems: 'center',
    },
    uploadedImage: {
      width: '100%',
      height: 200,
      resizeMode: 'cover',
    },
    uploadPlaceholder: {
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    imageRequirements: {
      padding: Spacing.md,
      marginBottom: Spacing.md,
      borderRadius: BorderRadius.md,
    },
    requirementItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: Spacing.xs,
    },
    removeImageButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      marginBottom: Spacing.lg,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      backgroundColor: theme.error + '10',
      borderRadius: BorderRadius.md,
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
    videoPlayer: {
      width: '100%',
      aspectRatio: 16 / 9,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.backgroundTertiary,
      overflow: 'hidden',
    },
    video: {
      width: '100%',
      height: '100%',
    },
    placeholderContainer: {
      width: '100%',
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
    },
    videoActions: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: Spacing.lg,
      padding: Spacing.md,
      backgroundColor: theme.backgroundDefault,
      borderRadius: BorderRadius.md,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.md,
    },
    regenerateButton: {
      backgroundColor: theme.primary + '10',
    },
    downloadButton: {
      backgroundColor: theme.success + '10',
    },
    actionButtonIcon: {
      marginRight: Spacing.xs,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    errorModal: {
      borderRadius: BorderRadius.lg,
      padding: Spacing.xl,
      width: '100%',
      maxWidth: 400,
    },
    errorModalTitle: {
      marginBottom: Spacing.md,
      fontSize: 18,
      fontWeight: 'bold',
    },
    errorModalMessage: {
      marginBottom: Spacing.xl,
      lineHeight: 22,
    },
    errorModalButtons: {
      flexDirection: 'row',
      gap: Spacing.md,
    },
    errorModalButton: {
      flex: 1,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
    },
  });
};
