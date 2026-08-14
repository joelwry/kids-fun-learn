import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSizes, spacing } from '../theme';

// A lightweight gate for parent-only areas: a simple arithmetic question with
// shuffled multiple-choice answers. It's not real authentication - the goal
// is just to be a beat too much friction for a young child to clear by
// accident, while staying instant and keyboard-free for a parent.

function generateChallenge() {
  const a = Math.floor(Math.random() * 8) + 2; // 2-9
  const b = Math.floor(Math.random() * 8) + 2; // 2-9
  const answer = a + b;

  const options = new Set([answer]);
  while (options.size < 4) {
    const distractor = answer + (Math.floor(Math.random() * 9) - 4);
    if (distractor > 0 && distractor !== answer) options.add(distractor);
  }

  return {
    a,
    b,
    answer,
    options: Array.from(options).sort(() => Math.random() - 0.5),
  };
}

export default function ParentGate({ children, title = 'Parent Area', subtitle = 'Quick check to make sure a grown-up is here.' }) {
  const [unlocked, setUnlocked] = useState(false);
  const [challenge, setChallenge] = useState(generateChallenge);
  const [wasWrong, setWasWrong] = useState(false);

  if (unlocked) return children;

  const handleAnswer = (value) => {
    if (value === challenge.answer) {
      setUnlocked(true);
    } else {
      setWasWrong(true);
      setChallenge(generateChallenge());
    }
  };

  return (
    <View style={styles.container}>
      <Ionicons name="lock-closed" size={40} color={colors.primary} style={{ marginBottom: spacing.md }} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <Text style={styles.question}>What is {challenge.a} + {challenge.b}?</Text>
      <View style={styles.optionsRow}>
        {challenge.options.map((option) => (
          <TouchableOpacity key={option} style={styles.optionButton} onPress={() => handleAnswer(option)}>
            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {wasWrong && <Text style={styles.wrongText}>Not quite - try the new question above.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSizes.small,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  question: {
    fontSize: fontSizes.title,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  optionButton: {
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    margin: spacing.xs,
    minWidth: 64,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  optionText: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
  },
  wrongText: {
    marginTop: spacing.md,
    color: colors.error,
    fontSize: fontSizes.small,
  },
});
