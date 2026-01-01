import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, fontSizes, spacing } from '../theme';

export default function GameDetailScreen({ route, navigation }) {
  const { game } = route.params || {};

  // Placeholder content for each game
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{game ? game.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Game'}</Text>
      <Text style={styles.text}>Fun interactive game coming soon!</Text>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  title: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  text: {
    fontSize: fontSizes.body,
    color: colors.text,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  backBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  backText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  },
});
