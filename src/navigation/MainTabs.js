import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import LearnStack from './LearnStack';
import GamesScreen from '../screens/GamesScreen';
import RewardsScreen from '../screens/RewardsScreen';
import ParentScreen from '../screens/ParentScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: '#888',
          tabBarStyle: { backgroundColor: colors.background, height: 64 },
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
        <Tab.Screen name="Games" component={GamesScreen} />
        <Tab.Screen name="Rewards" component={RewardsScreen} />
        <Tab.Screen name="Parent" component={ParentScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
