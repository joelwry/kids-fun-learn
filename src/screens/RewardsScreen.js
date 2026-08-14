
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fontSizes, spacing } from '../theme';
import progressService from '../services/progress/progressService';

// Star totals needed to unlock each reward tier. Keep this in one place so
// the progress bar and the "stars to next reward" text can never disagree.
const REWARD_MILESTONES = [10, 25, 50, 100, 200];

const BADGE_ICONS = {
  'first-star': 'star',
  'streak-3': 'flame',
  'game-explorer': 'game-controller',
  'alphabet-master': 'ribbon',
};

function nextMilestone(stars) {
  return REWARD_MILESTONES.find((m) => m > stars) ?? null;
}

function RewardsScreen() {
  const [summary, setSummary] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      progressService.getSummary().then((data) => {
        if (isActive) setSummary(data);
      });
      return () => {
        isActive = false;
      };
    }, [])
  );

  if (!summary) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.container} />
      </SafeAreaView>
    );
  }

  const target = nextMilestone(summary.stars);
  const progress = target ? Math.min(100, Math.round((summary.stars / target) * 100)) : 100;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Your Progress</Text>

        <View style={styles.starsRow}>
          <Ionicons name="star" size={28} color={colors.progress} />
          <Text style={styles.starsText}>{summary.stars} stars</Text>
        </View>

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {target ? `${target - summary.stars} more stars to your next reward!` : 'All rewards unlocked!'}
        </Text>

        {summary.streak.current > 0 && (
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={20} color={colors.accent} />
            <Text style={styles.streakText}>{summary.streak.current}-day streak</Text>
          </View>
        )}

        <Text style={styles.badgeTitle}>Badges</Text>
        {summary.badges.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              Complete a lesson or play a game to earn your first badge!
            </Text>
          </View>
        ) : (
          <View style={styles.badgeRow}>
            {summary.badges.map((badge) => (
              <View key={badge.key} style={styles.badge}>
                <View style={styles.badgeIconCircle}>
                  <Ionicons name={BADGE_ICONS[badge.key] || 'trophy'} size={28} color={colors.card} />
                </View>
                <Text style={styles.badgeLabel}>{badge.label}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.animationBox}>
          <Text style={styles.animationText}>🎉 Keep learning to unlock more rewards! 🎉</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default RewardsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  title: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  starsText: {
    marginLeft: spacing.sm,
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.text,
  },
  progressBarBg: {
    width: '90%',
    height: 24,
    backgroundColor: colors.disabled,
    borderRadius: 12,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.progress,
    borderRadius: 12,
  },
  progressText: {
    fontSize: fontSizes.body,
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  streakText: {
    marginLeft: spacing.xs,
    fontSize: fontSizes.body,
    color: colors.text,
    fontWeight: '600',
  },
  badgeTitle: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.accent,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  emptyState: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  emptyStateText: {
    fontSize: fontSizes.body,
    color: colors.text,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  badge: {
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    width: 80,
  },
  badgeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  badgeLabel: {
    fontSize: fontSizes.small,
    color: colors.text,
    textAlign: 'center',
  },
  animationBox: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    padding: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  animationText: {
    fontSize: fontSizes.body,
    color: colors.primary,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
