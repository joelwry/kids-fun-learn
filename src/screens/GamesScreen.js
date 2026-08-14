
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { colors, fontSizes, spacing } from '../theme';

const games = [
  {
    key: 'number-puzzle',
    label: 'Number Puzzle',
    route: 'NumberPuzzleGame',
    icon: <FontAwesome5 name="puzzle-piece" size={32} color={colors.progress} />,
  },
  {
    key: 'shape-sorter',
    label: 'Shape Sorter',
    route: 'ShapeSorterGame',
    icon: <Ionicons name="shapes" size={32} color={colors.success} />,
  },
  {
    key: 'word-builder',
    label: 'Word Builder',
    route: 'WordBuilderGame',
    icon: <Ionicons name="book" size={32} color={colors.primary} />,
  },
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
              onPress={() => navigation && navigation.navigate ? navigation.navigate(item.route) : null}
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
