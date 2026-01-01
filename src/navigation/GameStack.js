import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import GamesScreen from '../screens/GamesScreen';
import NumberPuzzleGame from '../screens/games/NumberPuzzleGame';
import ShapeSorterGame from '../screens/games/ShapeSorterGame';
const Stack = createStackNavigator();

export default function LearnStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GameMain" component={GamesScreen} />
      <Stack.Screen name="NumbersLesson" component={NumbersLessonScreen} />
      <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
      <Stack.Screen name="ColorsLesson" component={ColorsLessonScreen} />
      <Stack.Screen name="ShapesLesson" component={ShapesLessonScreen} />
      <Stack.Screen name="AnimalsLesson" component={AnimalsLessonScreen} />
      <Stack.Screen name="AlphabetsLesson" component={AlphabetLessonScreen} />
    </Stack.Navigator>
  );
}

