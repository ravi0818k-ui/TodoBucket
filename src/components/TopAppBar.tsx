import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Spacing, Typography } from '../constants/theme';
import { AppColors } from '../constants/themes';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../navigation/RootNavigator';

interface Props {
  showBack?: boolean;
  showSettings?: boolean;
  showMenu?: boolean;
  rightElement?: React.ReactNode;
}

export default function TopAppBar({ showBack, showSettings = true, showMenu, rightElement }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 4 }]}>
      <View style={styles.inner}>
        <View style={styles.left}>
          {showBack && (
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          )}
          {showMenu && (
            <Image source={require('../../assets/icon.png')} style={styles.appIcon} resizeMode="contain" />
          )}
          <Text style={styles.logo}>Todo Bucket</Text>
        </View>
        <View style={styles.right}>
          {rightElement}
          {showSettings && (
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Settings')} activeOpacity={0.7}>
              <MaterialCommunityIcons name="cog-outline" size={24} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    container: { backgroundColor: c.surface, zIndex: 10 },
    inner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.sm,
    },
    left: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    iconBtn: { padding: 8, borderRadius: 20 },
    appIcon: { width: 32, height: 32, borderRadius: 8 },
    logo: { fontSize: 20, fontFamily: Typography.fontHeadline, color: c.primaryContainer, letterSpacing: -0.5 },
  });
}
