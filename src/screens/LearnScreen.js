import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSizes, spacing } from '../theme';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';


const subjects = [
  { key: 'alphabet', label: 'Alphabet', icon: <Ionicons name="enter" size={32} color={colors.primary}/>, route : 'AlphabetsLesson' },
  { key: 'numbers', label: 'Numbers', icon: <FontAwesome5 name="sort-numeric-up" size={32} color={colors.accent} />, route : 'NumbersLesson' },
  { key: 'colors', label: 'Colors', icon: <Ionicons name="color-palette" size={32} color={colors.info} />, route : 'ColorsLesson' },
  { key: 'shapes', label: 'Shapes', icon: <Ionicons name="shapes" size={32} color={colors.progress} /> , route : 'ShapesLesson' },
  { key: 'music', label: 'Music', icon: <Ionicons name="musical-notes" size={32} color={colors.success} /> },
  { key: 'science', label: 'Science', icon: <FontAwesome5 name="flask" size={32} color={colors.primary} /> },
  { key: 'animal', label: 'Animal', icon: <Ionicons name="bug" size={32} color={colors.accent} />, route : 'AnimalsLesson' },
  // Add more subjects as needed
];

function LearnScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>What do you want to learn today?</Text>
        <FlatList
          data={subjects}
          numColumns={2}
          columnWrapperStyle={styles.row}
          keyExtractor={item => item.key}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation && navigation.navigate ? navigation.navigate(item.route ? item.route : 'SubjectDetail', { subject: item.key }) : null}
            >
              {item.icon}
              <Text style={styles.cardText}>{item.label}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingBottom: spacing.lg }}
        />
      </View>
    </SafeAreaView>
  );
}

export default LearnScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  title: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: spacing.xs,
    marginBottom: spacing.sm,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardText: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
    color: colors.text,
    fontWeight: '600',
  },
});
