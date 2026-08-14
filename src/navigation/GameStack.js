import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import GamesScreen from '../screens/GamesScreen';
import NumberPuzzleGame from '../screens/games/NumberPuzzleGame';
import ShapeSorterGame from '../screens/games/ShapeSorterGame';
import WordBuilderGame from '../screens/games/WordBuilderGame';

const Stack = createStackNavigator();

export default function GameStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GameMain" component={GamesScreen} />
      <Stack.Screen name="NumberPuzzleGame" component={NumberPuzzleGame} />
      <Stack.Screen name="ShapeSorterGame" component={ShapeSorterGame} />
      <Stack.Screen name="WordBuilderGame" component={WordBuilderGame} />
    </Stack.Navigator>
  );
}
