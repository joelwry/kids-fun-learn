
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import ParentGate from '../components/ParentGate';
import { colors, fontSizes, spacing } from '../theme';
import progressService from '../services/progress/progressService';

function formatWhen(iso) {
  if (!iso) return 'Not started yet';
  const date = new Date(iso);
  return `Last active ${date.toLocaleDateString()}`;
}

function ParentDashboard() {
  const [summary, setSummary] = useState(null);

  const refresh = useCallback(() => {
    progressService.getSummary().then(setSummary);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleReset = () => {
    Alert.alert(
      'Reset all progress?',
      "This clears your child's stars, streak, and lesson/game progress on this device. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await progressService.resetProgress();
            refresh();
          },
        },
      ]
    );
  };

  if (!summary) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.container} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <Text style={styles.title}>Parent Dashboard</Text>
        <Text style={styles.text}>A quick, private look at your child's learning - all stored on this device only.</Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Ionicons name="star" size={24} color={colors.progress} />
            <Text style={styles.statValue}>{summary.stars}</Text>
            <Text style={styles.statLabel}>Stars</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="flame" size={24} color={colors.accent} />
            <Text style={styles.statValue}>{summary.streak.current}</Text>
            <Text style={styles.statLabel}>Day streak</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="ribbon" size={24} color={colors.info} />
            <Text style={styles.statValue}>{summary.badges.length}</Text>
            <Text style={styles.statLabel}>Badges</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Lessons</Text>
        {summary.subjects.map((subject) => (
          <View key={subject.key} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{subject.label}</Text>
              <Text style={styles.rowSubtitle}>{formatWhen(subject.lastPlayedAt)}</Text>
            </View>
            <Text style={styles.rowValue}>
              {subject.target ? `${subject.percent}%` : `${subject.completedCount} done`}
            </Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Games</Text>
        {summary.games.map((game) => (
          <View key={game.key} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{game.label}</Text>
              <Text style={styles.rowSubtitle}>{formatWhen(game.lastPlayedAt)}</Text>
            </View>
            <Text style={styles.rowValue}>{game.completions} wins</Text>
          </View>
        ))}

        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Ionicons name="refresh" size={18} color={colors.card} />
          <Text style={styles.resetButtonText}>Reset progress</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function ParentScreen() {
  return (
    <ParentGate>
      <ParentDashboard />
    </ParentGate>
  );
}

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
    marginBottom: spacing.xs,
  },
  text: {
    fontSize: fontSizes.small,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginHorizontal: spacing.xs,
    elevation: 1,
  },
  statValue: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.xs,
  },
  statLabel: {
    fontSize: fontSizes.small,
    color: colors.text,
  },
  sectionTitle: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.primary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  rowTitle: {
    fontSize: fontSizes.body,
    color: colors.text,
    fontWeight: '600',
  },
  rowSubtitle: {
    fontSize: fontSizes.small,
    color: colors.text,
    opacity: 0.7,
  },
  rowValue: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.primary,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingVertical: spacing.md,
    marginTop: spacing.xl,
  },
  resetButtonText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
    marginLeft: spacing.sm,
  },
});
