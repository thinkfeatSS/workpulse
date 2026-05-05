/**
 * Main app navigator — shown when user IS authenticated.
 * Includes: bottom tabs + modal/stack screens.
 */
import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import type { AppStackParamList, MainTabParamList } from './types';

// ── Screen imports ─────────────────────────────────────────────────────────────
import { DashboardScreen } from '../../screens/Dashboard/DashboardScreen';
import { JobsListScreen } from '../../screens/Jobs/JobsListScreen';
import { AddEditJobScreen } from '../../screens/Jobs/AddEditJobScreen';
import { JobRulesScreen } from '../../screens/Jobs/JobRulesScreen';
import { AnalyticsScreen } from '../../screens/Analytics/AnalyticsScreen';
import { GoalsScreen } from '../../screens/Goals/GoalsScreen';
import { SettingsScreen } from '../../screens/Settings/SettingsScreen';
import { CalendarScreen } from '../../screens/Calendar/CalendarScreen';
import { SessionTrackerScreen } from '../../screens/Sessions/SessionTrackerScreen';
import { ReportsScreen } from '../../screens/Reports/ReportsScreen';
import { CurrencySelectScreen } from '../../screens/Onboarding/CurrencySelectScreen';

// AddEntry / AddIncome (same screen, two route names for backward compat)
import { AddIncomeScreen } from '../../screens/Income/AddIncomeScreen';

// ── Navigators ────────────────────────────────────────────────────────────────
const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<AppStackParamList>();

// ── Tab bar ───────────────────────────────────────────────────────────────────
const TAB_ICONS: Record<string, [string, string]> = {
  Dashboard: ['home-variant', 'home-variant-outline'],
  Jobs: ['briefcase', 'briefcase-outline'],
  Analytics: ['chart-bar', 'chart-bar'],
  Goals: ['flag', 'flag-outline'],
};

// Stable null component to avoid creating a new function on each render
const NullComponent = () => null;

// Stable screenOptions factory — defined outside render to avoid recreation
const getTabScreenOptions = ({ route }: { route: { name: string } }) => {
  const icons = TAB_ICONS[route.name];
  return {
    headerShown: false,
    tabBarActiveTintColor: COLORS.primary,
    tabBarInactiveTintColor: '#64748B',
    tabBarStyle: styles.tabBar,
    tabBarLabelStyle: styles.tabLabel,
    tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
      if (route.name === 'AddEntryTab') return null;
      const iconName = focused ? icons?.[0] : icons?.[1];
      return <Icon name={iconName ?? 'circle'} size={size} color={color} />;
    },
    tabBarLabel: route.name === 'AddEntryTab' ? ('' as any) : undefined,
  };
};

const MainTabs = React.memo(function MainTabs({ navigation }: { navigation: any }) {
  return (
    <Tab.Navigator screenOptions={getTabScreenOptions}>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Home' }}
      />
      <Tab.Screen
        name="Jobs"
        component={JobsListScreen}
        options={{ title: 'Jobs' }}
      />
      <Tab.Screen
        name="AddEntryTab"
        component={NullComponent}
        options={{
          tabBarButton: () => (
            <TouchableOpacity
              style={styles.fabWrap}
              onPress={() => navigation.navigate('AddEntry', {})}
              activeOpacity={0.85}
            >
              <View style={styles.fab}>
                <Icon name="plus" size={28} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{ title: 'Analytics' }}
      />
      <Tab.Screen
        name="Goals"
        component={GoalsScreen}
        options={{ title: 'Goals' }}
      />
    </Tab.Navigator>
  );
}

// ── App stack ─────────────────────────────────────────────────────────────────
export const AppNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{
      headerTintColor: '#F8FAFC',
      headerStyle: { backgroundColor: '#1E293B' },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: '#0F172A' },
    }}
  >
    <Stack.Screen
      name="MainTabs"
      component={MainTabs}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="AddEntry"
      component={AddIncomeScreen as React.ComponentType<any>}
      options={{ title: 'Add Income', presentation: 'modal' }}
    />
    <Stack.Screen
      name="AddIncome"
      component={AddIncomeScreen as React.ComponentType<any>}
      options={{ title: 'Add Income', presentation: 'modal' }}
    />
    <Stack.Screen
      name="AddEditJob"
      component={AddEditJobScreen as React.ComponentType<any>}
      options={({ route }) => ({
        title: route.params?.jobId ? 'Edit Job' : 'New Job',
      })}
    />
    <Stack.Screen
      name="JobRules"
      component={JobRulesScreen}
      options={{ title: 'Income Rules' }}
    />
    <Stack.Screen
      name="SessionTracker"
      component={SessionTrackerScreen as React.ComponentType<any>}
      options={{ title: 'Session Timer', presentation: 'modal' }}
    />
    <Stack.Screen
      name="MonthlyReport"
      component={ReportsScreen as React.ComponentType<any>}
      options={{ title: 'Monthly Report' }}
    />
    <Stack.Screen
      name="Calendar"
      component={CalendarScreen as React.ComponentType<any>}
      options={{ title: 'Calendar' }}
    />
    <Stack.Screen
      name="Settings"
      component={SettingsScreen as React.ComponentType<any>}
      options={{ title: 'Settings' }}
    />
    <Stack.Screen
      name="CurrencySelect"
      component={CurrencySelectScreen as React.ComponentType<any>}
      options={{ title: 'Select Currency' }}
    />
  </Stack.Navigator>
);

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#1E293B',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    height: 72,
    paddingBottom: 12,
    paddingTop: 8,
    elevation: 0,
  },
  tabLabel: { fontSize: 11, fontWeight: '600', marginTop: -2 },
  fabWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});
