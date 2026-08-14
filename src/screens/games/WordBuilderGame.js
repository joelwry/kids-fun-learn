import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Vibration,
  Platform,
} from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated'; // Using this just for conceptual component structure
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');
const TILE_SIZE = width * 0.15;

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA (Copied from previous context for consistency)
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#20B2AA', // Light Sea Green (Main brand color)
  secondary: '#FFD700', // Gold (Accent)
  background: '#E0FFFF', // Light Cyan
  card: '#FFFFFF',
  info: '#4169E1', // Royal Blue
  danger: '#DC143C', // Crimson
  text: '#333333',
  success: '#3CB371',
  accent: '#FF69B4', // Hot Pink
  progress: '#FFA500', // Orange
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 36, tile: 28 };

// Text-to-speech + light haptic feedback for game narration.
const speak = (text) => {
  audioService.speak(text);
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(50);
  }
};

// Word List for the game
const WORD_POOL = [
    { word: 'LION', hint: 'King of the jungle', icon: 'lion' },
    { word: 'COW', hint: 'Gives us milk', icon: 'cow' },
    { word: 'FISH', hint: 'Swims in the water', icon: 'fish' },
    { word: 'BIRD', hint: 'Builds a nest', icon: 'feather' },
    { word: 'APPLE', hint: 'A crunchy red fruit', icon: 'apple-alt' },
    { word: 'HOUSE', hint: 'Where we live', icon: 'home' },
    { word: 'TRAIN', hint: 'Travels on a track', icon: 'train' },
];

// ------------------------------------------------------------------------------------------------
// HELPER COMPONENTS
// ------------------------------------------------------------------------------------------------

// Component for the tappable letter tiles in the pool
const LetterTile = ({ letter, isSelected, onPress, color }) => (
    <TouchableOpacity
        style={[
            gameStyles.letterTile,
            { backgroundColor: color },
            isSelected && gameStyles.letterTileSelected
        ]}
        onPress={onPress}
        activeOpacity={0.7}
    >
        <Text style={gameStyles.tileText}>{letter}</Text>
    </TouchableOpacity>
);

// Component for the slots where the word is built
const WordSlot = ({ letter, index, isCorrect, onPress }) => (
    <TouchableOpacity
        style={[
            gameStyles.wordSlot,
            { borderColor: letter ? (isCorrect ? colors.success : colors.danger) : colors.info },
            letter && gameStyles.wordSlotFilled,
        ]}
        onPress={onPress}
        disabled={!letter} // Only allow tapping if the slot is filled (to remove the letter)
    >
        {letter && <Text style={[gameStyles.slotText, { color: isCorrect ? colors.success : colors.text }]}>{letter}</Text>}
    </TouchableOpacity>
);

// ------------------------------------------------------------------------------------------------
// MAIN GAME COMPONENT
// ------------------------------------------------------------------------------------------------

export default function WordBuilderGame({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();

  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [gameStatus, setGameStatus] = useState('playing'); // 'playing', 'correct', 'incorrect', 'finished'
  const [wordSlots, setWordSlots] = useState([]); // Array of { letter: string | null, poolIndex: number | null }
  const [letterPool, setLetterPool] = useState([]); // Array of { letter: string, isUsed: boolean }

  const targetWordData = WORD_POOL[currentWordIndex];
  const targetWord = targetWordData.word;

  // --- Game Setup ---
  const scrambleLetters = useCallback((word) => {
    const letters = word.split('');
    // Create pool items, shuffling them
    const pool = letters.map((letter, index) => ({
      letter,
      isUsed: false,
      originalIndex: index, // Used only for internal tracking, not game logic
      poolKey: Math.random().toString(36).substring(7) + letter, // Unique key for reactivity
    })).sort(() => Math.random() - 0.5); // Shuffle

    setLetterPool(pool);
    // Initialize empty slots based on word length
    setWordSlots(Array(word.length).fill(null).map(() => ({ letter: null, poolKey: null })));
    setGameStatus('playing');
  }, []);

  useEffect(() => {
    scrambleLetters(targetWord);
  }, [targetWord, scrambleLetters]);

  // --- Game Logic ---

  const checkWord = useCallback((slots) => {
    const userAttempt = slots.map(s => s?.letter || '').join('');

    if (userAttempt.length === targetWord.length) {
      if (userAttempt === targetWord) {
        setGameStatus('correct');
        speak(`Great job! You spelled ${targetWord}!`);
        // Move to next word after delay
        setTimeout(() => {
          if (currentWordIndex < WORD_POOL.length - 1) {
            setCurrentWordIndex(currentWordIndex + 1);
          } else {
            setGameStatus('finished');
            speak("You completed all the word puzzles! Amazing!");
            progressService.recordGameComplete('word-builder');
          }
        }, 1500);
        return true;
      } else {
        setGameStatus('incorrect');
        speak("That's not right. Try again!");
        // Allow the user to keep trying by removing incorrect status after a short delay
        setTimeout(() => setGameStatus('playing'), 1000);
        return false;
      }
    }
    return false;
  }, [targetWord, currentWordIndex]);

  // Handle a user tapping a letter in the pool
  const handleLetterSelect = (poolKey) => {
    if (gameStatus !== 'playing') return;

    const availableSlotIndex = wordSlots.findIndex(s => s.letter === null);
    if (availableSlotIndex === -1) {
        // No slots left, need to clear a slot first
        return;
    }

    const newLetterPool = letterPool.map(l =>
      l.poolKey === poolKey ? { ...l, isUsed: true } : l
    );

    const letterToMove = letterPool.find(l => l.poolKey === poolKey);

    const newWordSlots = [...wordSlots];
    newWordSlots[availableSlotIndex] = {
      letter: letterToMove.letter,
      poolKey: poolKey,
    };

    setLetterPool(newLetterPool);
    setWordSlots(newWordSlots);

    // Check if the word is complete after placing the letter
    if (newWordSlots.every(s => s.letter !== null)) {
        checkWord(newWordSlots);
    }
  };

  // Handle a user tapping a letter in the word slots (to remove it)
  const handleLetterRemove = (slotIndex) => {
    if (gameStatus !== 'playing' && gameStatus !== 'incorrect') return;

    const slotToRemove = wordSlots[slotIndex];
    if (!slotToRemove || !slotToRemove.letter) return;

    // 1. Return letter to the pool
    const newLetterPool = letterPool.map(l =>
      l.poolKey === slotToRemove.poolKey ? { ...l, isUsed: false } : l
    );
    setLetterPool(newLetterPool);

    // 2. Clear the slot
    const newWordSlots = [...wordSlots];
    newWordSlots[slotIndex] = { letter: null, poolKey: null };

    setWordSlots(newWordSlots);
    setGameStatus('playing'); // Reset status if it was 'incorrect'
  };

  // --- Rendering Helpers ---

  // Determine if a slot is correctly placed (for visual feedback)
  const getSlotCorrectness = useCallback((slot, index) => {
      if (!slot || !slot.letter || gameStatus !== 'correct') return false;
      return slot.letter === targetWord[index];
  }, [targetWord, gameStatus]);


  // Determine the color of the letter tile based on its position in the alphabet (for fun visual variation)
  const getLetterColor = (letter) => {
    const charCode = letter.charCodeAt(0) - 'A'.charCodeAt(0);
    const colorIndex = charCode % 4;
    switch (colorIndex) {
        case 0: return colors.primary;
        case 1: return colors.accent;
        case 2: return colors.info;
        case 3: return colors.progress;
        default: return colors.secondary;
    }
  };


  if (gameStatus === 'finished') {
    return (
        <SafeAreaProvider style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                  <Ionicons name="arrow-back" size={28} color={colors.card} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Jungle Scramble</Text>
                <View style={{width: 44}} />
            </View>
            <View style={gameStyles.finishedContainer}>
                <Ionicons name="trophy" size={100} color={colors.secondary} />
                <Text style={gameStyles.finishedTitle}>Lesson Complete!</Text>
                <Text style={gameStyles.finishedText}>You successfully mastered all the word builders. Fantastic work!</Text>
                <TouchableOpacity
                    style={[gameStyles.finishedButton, { backgroundColor: colors.info }]}
                    onPress={() => {
                        setCurrentWordIndex(0);
                        scrambleLetters(WORD_POOL[0].word);
                    }}>
                    <Text style={gameStyles.finishedButtonText}>Play Again</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Jungle Scramble</Text>
        <Text style={styles.wordCount}>
            {currentWordIndex + 1} / {WORD_POOL.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
            <Text style={gameStyles.instructionText}>
                Spell the word by tapping the letters below.
            </Text>

            {/* Hint Area */}
            <View style={gameStyles.hintContainer}>
                <FontAwesome5 name={targetWordData.icon} size={40} color={colors.primary} />
                <View style={gameStyles.hintTextContainer}>
                    <Text style={gameStyles.hintLabel}>Target Word Hint:</Text>
                    <Text style={gameStyles.hintText}>{targetWordData.hint}</Text>
                </View>
            </View>

            {/* Word Slots (User's attempt) */}
            <View style={gameStyles.wordSlotsContainer}>
                {wordSlots.map((slot, index) => (
                    <WordSlot
                        key={index}
                        letter={slot?.letter}
                        index={index}
                        isCorrect={getSlotCorrectness(slot, index)}
                        onPress={() => handleLetterRemove(index)}
                    />
                ))}
            </View>

            {/* Status Message */}
            {gameStatus === 'correct' && (
                <View style={gameStyles.feedbackBox}>
                    <Ionicons name="sparkles" size={24} color={colors.card} />
                    <Text style={gameStyles.feedbackText}>Correct! Next word coming up!</Text>
                </View>
            )}
            {gameStatus === 'incorrect' && (
                <View style={[gameStyles.feedbackBox, { backgroundColor: colors.danger }]}>
                    <Ionicons name="close-circle" size={24} color={colors.card} />
                    <Text style={gameStyles.feedbackText}>Oops! Try taking a letter back.</Text>
                </View>
            )}

            {/* Letter Pool (Scrambled Tiles) */}
            <Text style={gameStyles.poolLabel}>Letter Pool</Text>
            <View style={gameStyles.letterPoolContainer}>
                {letterPool.map((item) => (
                    <LetterTile
                        key={item.poolKey}
                        letter={item.letter}
                        color={getLetterColor(item.letter)}
                        isSelected={item.isUsed}
                        onPress={() => item.isUsed ? null : handleLetterSelect(item.poolKey)}
                    />
                ))}
            </View>
        </View>

        {/* Action Button: Clear Word */}
        <TouchableOpacity
            style={gameStyles.clearButton}
            onPress={() => scrambleLetters(targetWord)}
            disabled={gameStatus !== 'playing' && gameStatus !== 'incorrect'}
        >
            <Ionicons name="reload-circle" size={24} color={colors.card} />
            <Text style={gameStyles.clearButtonText}>Scramble Again / Clear</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaProvider>
  );
}

// ------------------------------------------------------------------------------------------------
// Styles
// ------------------------------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.card,
  },
  wordCount: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.card,
    paddingHorizontal: spacing.sm,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
});

const gameStyles = StyleSheet.create({
    instructionText: {
        fontSize: fontSizes.body,
        fontWeight: '600',
        color: colors.text,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    hintContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: 15,
        padding: spacing.md,
        marginBottom: spacing.lg,
        borderWidth: 2,
        borderColor: colors.secondary,
    },
    hintTextContainer: {
        marginLeft: spacing.md,
        flex: 1,
    },
    hintLabel: {
        fontSize: fontSizes.body - 4,
        color: colors.text,
        fontWeight: 'bold',
    },
    hintText: {
        fontSize: fontSizes.body,
        color: colors.text,
    },
    wordSlotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: spacing.lg * 1.5,
    },
    wordSlot: {
        width: TILE_SIZE,
        height: TILE_SIZE,
        borderWidth: 3,
        borderColor: colors.info,
        borderRadius: 12,
        marginHorizontal: spacing.xs / 2,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.card,
    },
    wordSlotFilled: {
        backgroundColor: colors.background,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 3,
        elevation: 4,
    },
    slotText: {
        fontSize: fontSizes.large,
        fontWeight: 'bold',
    },
    poolLabel: {
        fontSize: fontSizes.heading,
        fontWeight: 'bold',
        color: colors.primary,
        marginBottom: spacing.md,
        textAlign: 'center',
        marginTop: spacing.lg,
    },
    letterPoolContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    letterTile: {
        width: TILE_SIZE,
        height: TILE_SIZE,
        borderRadius: 12,
        margin: spacing.sm / 2,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: 1,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 6,
    },
    letterTileSelected: {
        opacity: 0.3, // Visually dim the tile when used
        shadowOpacity: 0,
        elevation: 0,
        transform: [{ translateY: 2 }],
    },
    tileText: {
        fontSize: fontSizes.tile,
        fontWeight: '900',
        color: colors.card,
        textShadowColor: 'rgba(0, 0, 0, 0.2)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 2,
    },
    feedbackBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.success,
        padding: spacing.md,
        borderRadius: 15,
        marginBottom: spacing.md,
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
        marginTop: spacing.md,
    },
    feedbackText: {
        marginLeft: spacing.sm,
        color: colors.card,
        fontWeight: 'bold',
        fontSize: fontSizes.body,
    },
    clearButton: {
        flexDirection: 'row',
        alignSelf: 'center',
        alignItems: 'center',
        backgroundColor: colors.danger,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: 15,
        marginTop: spacing.md,
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    clearButtonText: {
        color: colors.card,
        fontWeight: 'bold',
        fontSize: fontSizes.body - 2,
        marginLeft: spacing.sm,
    },
    // Final Screen Styles
    finishedContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: colors.card,
        margin: spacing.lg,
        borderRadius: 20,
    },
    finishedTitle: {
        fontSize: fontSizes.large,
        fontWeight: 'bold',
        color: colors.success,
        marginTop: spacing.lg,
        marginBottom: spacing.md,
    },
    finishedText: {
        fontSize: fontSizes.body,
        textAlign: 'center',
        color: colors.text,
        marginBottom: spacing.xl,
    },
    finishedButton: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: 15,
    },
    finishedButtonText: {
        color: colors.card,
        fontSize: fontSizes.body,
        fontWeight: 'bold',
    }
});
