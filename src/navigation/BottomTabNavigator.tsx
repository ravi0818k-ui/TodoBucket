import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/HomeScreen';
import ScheduledScreen from '../screens/ScheduledScreen';
import RecurringScreen from '../screens/RecurringScreen';
import ReportScreen from '../screens/ReportScreen';
import CompletedScreen from '../screens/CompletedScreen';
import IdeaScreen from '../screens/IdeaScreen';
import { Colors, Radius, Typography } from '../constants/theme';

export type BottomTabParamList = {
  Home: undefined;
  Scheduled: undefined;
  Recurring: undefined;
  Report: undefined;
  Completed: undefined;
  Idea: undefined;
};

const Tab = createBottomTabNavigator<BottomTabParamList>();

const TAB_ITEMS = [
  { name: 'Home',      label: 'Home',      icon: 'home-variant',        iconActive: 'home-variant' },
  { name: 'Scheduled', label: 'Plan',      icon: 'calendar-blank',      iconActive: 'calendar-blank' },
  { name: 'Recurring', label: 'Recurring', icon: 'repeat',              iconActive: 'repeat' },
  { name: 'Report',    label: 'Report',    icon: 'chart-bar',           iconActive: 'chart-bar' },
  { name: 'Completed', label: 'Done',      icon: 'check-circle-outline', iconActive: 'check-circle' },
  { name: 'Idea',      label: 'Idea',      icon: 'lightbulb-outline',   iconActive: 'lightbulb' },
] as const;

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.tabBarOuter, { paddingBottom: insets.bottom + 8 }]}>
      <View style={styles.tabBarShell}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarContent}
          bounces={false}
        >
          {TAB_ITEMS.map((item, index) => {
            const focused = state.index === index;
            return (
              <TouchableOpacity
                key={item.name}
                onPress={() => navigation.navigate(item.name)}
                style={[styles.tabItem, focused && styles.tabItemActive]}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={focused ? item.iconActive : item.icon}
                  size={22}
                  color={focused ? Colors.primary : '#64748b'}
                />
                <Text
                  style={[styles.tabLabel, focused && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

export default function BottomTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Scheduled" component={ScheduledScreen} />
      <Tab.Screen name="Recurring" component={RecurringScreen} />
      <Tab.Screen name="Report" component={ReportScreen} />
      <Tab.Screen name="Completed" component={CompletedScreen} />
      <Tab.Screen name="Idea" component={IdeaScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  tabBarShell: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: Radius.xxl,
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(193,198,214,0.3)',
    overflow: 'hidden',
  },
  tabBarContent: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 2,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.xl,
    gap: 2,
    minWidth: 64,
  },
  tabItemActive: {
    backgroundColor: Colors.primaryFixed,
  },
  tabLabel: {
    fontSize: 9,
    fontFamily: Typography.fontBodyMedium,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontFamily: Typography.fontBodySemiBold,
  },
});
