import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MascotCharacter from '../components/MascotCharacter';
import { colors, fontSizes, spacing } from '../theme';

function HomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView style={styles.container}>
        <MascotCharacter speech="Welcome! Ready to learn and play?" />
        <Text style={styles.title}>Let's Start Learning!</Text>
        <View style={styles.cardRow}>
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Learn')}>
            <Ionicons name="book" size={36} color={colors.primary} />
            <Text style={styles.cardText}>Learn</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Games')}>
            <Ionicons name="game-controller" size={36} color={colors.accent} />
            <Text style={styles.cardText}>Games</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.cardRow}>
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Rewards')}>
            <Ionicons name="trophy" size={36} color={colors.progress} />
            <Text style={styles.cardText}>Rewards</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Parent')}>
            <Ionicons name="person" size={36} color={colors.info} />
            <Text style={styles.cardText}>Parent</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.dailyChallenge}>
          <Text style={styles.challengeTitle}>🎯 Daily Challenge</Text>
          <Text style={styles.challengeText}>Complete today's fun activity to earn stars!</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  title: {
    fontSize: fontSizes.title,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    width: 140,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    marginHorizontal: spacing.xs,
  },
  cardText: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body,
    color: colors.text,
    fontWeight: '600',
  },
  dailyChallenge: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    padding: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  challengeTitle: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
  },
  challengeText: {
    fontSize: fontSizes.body,
    color: colors.text,
    marginTop: spacing.xs,
  },
});
