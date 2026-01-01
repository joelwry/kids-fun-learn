
import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSizes, spacing } from '../theme';

const badges = [
  { key: 'star', label: 'Star Collector', icon: require('../../assets/icon.png') },
  { key: 'streak', label: 'Daily Streak', icon: require('../../assets/icon.png') },
  { key: 'champion', label: 'Quiz Champion', icon: require('../../assets/icon.png') },
];

function RewardsScreen() {
  // Example progress (out of 100)
  const progress = 65;
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Your Progress</Text>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>{progress}% to next reward!</Text>
        <Text style={styles.badgeTitle}>Badges</Text>
        <View style={styles.badgeRow}>
          {badges.map(badge => (
            <View key={badge.key} style={styles.badge}>
              <Image source={badge.icon} style={styles.badgeIcon} />
              <Text style={styles.badgeLabel}>{badge.label}</Text>
            </View>
          ))}
        </View>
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
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  badgeTitle: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.accent,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  badge: {
    alignItems: 'center',
    marginHorizontal: spacing.md,
  },
  badgeIcon: {
    width: 48,
    height: 48,
    marginBottom: spacing.xs,
    borderRadius: 24,
    backgroundColor: colors.card,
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
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  animationText: {
    fontSize: fontSizes.body,
    color: colors.primary,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
