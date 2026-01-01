import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import LearnScreen from '../screens/LearnScreen';
import NumbersLessonScreen from '../screens/lessons/NumbersLessonScreen';
import SubjectDetailScreen from '../screens/SubjectDetailScreen';
import ColorsLessonScreen from '../screens/lessons/ColorsLesson';
import ShapesLessonScreen from '../screens/lessons/ShapesLesson';
import AlphabetLessonScreen from '../screens/lessons/AlphabetLesson';
import AnimalsLessonScreen from '../screens/lessons/AnimalsLesson';

const Stack = createStackNavigator();

export default function LearnStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LearnMain" component={LearnScreen} />
      <Stack.Screen name="NumbersLesson" component={NumbersLessonScreen} />
      <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
      <Stack.Screen name="ColorsLesson" component={ColorsLessonScreen} />
      <Stack.Screen name="ShapesLesson" component={ShapesLessonScreen} />
      <Stack.Screen name="AnimalsLesson" component={AnimalsLessonScreen} />
      <Stack.Screen name="AlphabetsLesson" component={AlphabetLessonScreen} />
    </Stack.Navigator>
  );
}

