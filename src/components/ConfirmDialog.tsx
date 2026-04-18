import React, { useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { Radius, Spacing, Typography } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible, title, message,
  confirmLabel = 'Yes', cancelLabel = 'No',
  destructive = false, onConfirm, onCancel,
}: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} activeOpacity={0.7}>
              <Text style={styles.cancelLabel}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, destructive && styles.confirmBtnDestructive]}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={[styles.confirmLabel, destructive && styles.confirmLabelDestructive]}>
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(25,28,29,0.45)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: Spacing.lg,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: c.surfaceContainerLowest,
      borderRadius: Radius.xxl,
      padding: Spacing.lg,
      shadowColor: '#191c1d',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 32,
      elevation: 12,
    },
    title: { fontSize: 18, fontFamily: Typography.fontHeadline, color: c.onSurface, marginBottom: Spacing.xs },
    message: { fontSize: 14, fontFamily: Typography.fontBody, color: c.onSurfaceVariant, lineHeight: 20, marginBottom: Spacing.lg },
    actions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end' },
    cancelBtn: { paddingHorizontal: Spacing.lg, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: c.surfaceContainerHigh },
    cancelLabel: { fontSize: 14, fontFamily: Typography.fontBodySemiBold, color: c.onSurfaceVariant },
    confirmBtn: {
      paddingHorizontal: Spacing.lg, paddingVertical: 10, borderRadius: Radius.full,
      backgroundColor: c.primary,
      shadowColor: c.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
    },
    confirmBtnDestructive: { backgroundColor: c.tertiaryContainer },
    confirmLabel: { fontSize: 14, fontFamily: Typography.fontBodySemiBold, color: c.onPrimary },
    confirmLabelDestructive: { color: c.onTertiary },
  });
}
