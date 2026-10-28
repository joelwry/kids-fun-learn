import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from '../screens/HomeScreen';
import LearnStack from './LearnStack';
import GameStack from './GameStack';
import RewardsScreen from '../screens/RewardsScreen';
import ParentScreen from '../screens/ParentScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

// A fixed tabBarStyle height (needed for a consistent look across devices)
// opts the bar out of react-navigation's automatic safe-area handling, so we
// have to add the device's own bottom inset back in ourselves. Without this,
// phones with a gesture bar/on-screen nav buttons render the tab bar labels
// underneath the system UI.
function TabsWithSafeArea() {
  const insets = useSafeAreaInsets();
  const barHeight = 56;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#888',
        tabBarStyle: {
          backgroundColor: colors.background,
          height: barHeight + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Learn') iconName = 'book';
          else if (route.name === 'Games') iconName = 'game-controller';
          else if (route.name === 'Rewards') iconName = 'trophy';
          else if (route.name === 'Parent') iconName = 'person';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Learn" component={LearnStack} />
      <Tab.Screen name="Games" component={GameStack} />
      <Tab.Screen name="Rewards" component={RewardsScreen} />
      <Tab.Screen name="Parent" component={ParentScreen} />
    </Tab.Navigator>
  );
}

export default function MainTabs() {
  return (
    <NavigationContainer>
      <TabsWithSafeArea />
    </NavigationContainer>
  );
}
