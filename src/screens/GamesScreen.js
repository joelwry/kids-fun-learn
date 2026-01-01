
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons,  FontAwesome5 } from '@expo/vector-icons';
import { colors, fontSizes, spacing } from '../theme';

const games = [
  { key: 'animal-sounds', label: 'Animal Sounds', icon: <Ionicons name="dog" size={32} color={colors.primary} route='AnimalGame'/> },
  { key: 'color-memory', label: 'Color Memory', icon: <Ionicons name="color-palette" size={32} color={colors.accent} /> },
  { key: 'letter-match', label: 'Letter Match', icon: <FontAwesome5 name="font" size={32} color={colors.info} /> },
  { key: 'number-puzzle', label: 'Number Puzzle', icon: <FontAwesome5 name="puzzle-piece" size={32} color={colors.progress} /> },
  { key: 'shape-sorter', label: 'Shape Sorter', icon: <Ionicons name="shape" size={32} color={colors.success} /> },
  { key: 'word-builder', label: 'Word Builder', icon: <Ionicons name="book" size={32} color={colors.primary} /> },
  // Add more games as needed
];

function GamesScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Choose a game to play!</Text>
        <FlatList
          data={games}
          numColumns={2}
          columnWrapperStyle={styles.row}
          keyExtractor={item => item.key}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation && navigation.navigate ? navigation.navigate('GameDetail', { game: item.key }) : null}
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

export default GamesScreen;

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
