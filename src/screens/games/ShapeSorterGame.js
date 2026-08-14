import React, { useState, useEffect, useCallback } from 'react';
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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated'; // Conceptual use for RN environment
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');
const SHAPE_SIZE = width * 0.22;

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA (Copied for consistency across screens)
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#20B2AA', // Light Sea Green
  secondary: '#FFD700', // Gold (Accent)
  background: '#E0FFFF', // Light Cyan
  card: '#FFFFFF',
  info: '#4169E1', // Royal Blue
  danger: '#DC143C', // Crimson
  text: '#333333',
  success: '#3CB371',
  accent: '#FF69B4', // Hot Pink
  progress: '#FFA500', // Orange
  darkBg: '#008080',
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 36, tile: 48 };

// Text-to-speech + light haptic feedback for game narration.
const speak = (text) => {
  audioService.speak(text);
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(50);
  }
};

const SHAPES_POOL = [
    { key: 'circle', name: 'Circle', icon: 'circle', color: colors.accent, degrees: 0 },
    { key: 'square', name: 'Square', icon: 'square', color: colors.info, degrees: 45 },
    { key: 'triangle', name: 'Triangle', icon: 'triangle', color: colors.primary, degrees: 0 },
    { key: 'star', name: 'Star', icon: 'star', color: colors.secondary, degrees: 10 },
    { key: 'hexagon', name: 'Hexagon', icon: 'hexagon', color: colors.danger, degrees: -20 },
    { key: 'pentagon', name: 'Pentagon', icon: 'pentagon', color: colors.progress, degrees: 0 },
];

// ------------------------------------------------------------------------------------------------
// HELPER COMPONENTS
// ------------------------------------------------------------------------------------------------

// Component for the tap-to-select shape tile
const ShapeTile = ({ shape, onPress, isCorrectMatch, isCompleted }) => {
    const iconName = shape.icon;
    const tileColor = isCorrectMatch ? colors.success : shape.color;

    return (
        <TouchableOpacity
            style={[
                gameStyles.shapeTile,
                { backgroundColor: tileColor },
                isCompleted && gameStyles.shapeTileCompleted,
            ]}
            onPress={() => onPress(shape.key)}
            activeOpacity={0.7}
            disabled={isCompleted}
        >
            <MaterialCommunityIcons
                name={iconName}
                size={SHAPE_SIZE * 0.7}
                color={colors.card}
                style={{ transform: [{ rotate: `${shape.degrees}deg` }] }}
            />
            <Text style={gameStyles.shapeNameText}>{shape.name}</Text>
        </TouchableOpacity>
    );
};

// Component for the static shape slot (the target outline)
const ShapeSlot = ({ shape, isMatchPending }) => {
    const iconName = shape.icon + '-outline'; // Use outline version for the slot
    
    return (
        <View style={gameStyles.shapeSlot}>
            <MaterialCommunityIcons
                name={iconName}
                size={SHAPE_SIZE * 0.9}
                color={isMatchPending ? colors.progress : colors.text + '88'}
            />
            <Text style={gameStyles.slotNameText}>{shape.name}</Text>
        </View>
    );
};

// ------------------------------------------------------------------------------------------------
// MAIN GAME COMPONENT
// ------------------------------------------------------------------------------------------------

export default function ShapeSorterGame({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  
  const [currentShapes, setCurrentShapes] = useState([]); // Array of SHAPES_POOL items
  const [targetIndex, setTargetIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState('playing'); // 'playing', 'correct', 'finished'

  const targetShape = currentShapes[targetIndex];

  // Initialize the game with a random sequence of shapes
  const startGame = useCallback(() => {
    // Shuffle the pool for a random game order
    const shuffledShapes = [...SHAPES_POOL].sort(() => Math.random() - 0.5);
    setCurrentShapes(shuffledShapes);
    setTargetIndex(0);
    setScore(0);
    setGameStatus('playing');
    speak("It's time for the Shape Explorer game! Match the shape to its outline!");
  }, []);

  useEffect(() => {
    startGame();
  }, [startGame]);

  // Handle user tap on an available shape tile
  const handleShapeSelect = useCallback((tappedKey) => {
    if (gameStatus !== 'playing') return;
    if (!targetShape) return;

    if (tappedKey === targetShape.key) {
        // Correct Match
        setGameStatus('correct');
        setScore(prev => prev + 1);
        speak(`Yes, that's the ${targetShape.name}!`);

        setTimeout(() => {
            if (targetIndex < currentShapes.length - 1) {
                setTargetIndex(targetIndex + 1);
                setGameStatus('playing');
            } else {
                setGameStatus('finished');
                speak(`Fantastic! You sorted all ${currentShapes.length} shapes!`);
                progressService.recordGameComplete('shape-sorter', { score: score + 1 });
            }
        }, 800);
        
    } else {
        // Incorrect Match
        Vibration.vibrate(200); // Stronger vibrate for incorrect
        speak("Oops, that shape doesn't match! Try another one.");
        // Optional: briefly show incorrect feedback color on the tapped tile
    }
  }, [gameStatus, targetShape, targetIndex, currentShapes]);

  if (currentShapes.length === 0 || gameStatus === 'finished') {
    return (
        <SafeAreaProvider style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                  <Ionicons name="arrow-back" size={28} color={colors.card} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Shape Explorer</Text>
                <View style={{width: 44}} />
            </View>
            <View style={gameStyles.finishedContainer}>
                <Ionicons name="sparkles" size={100} color={colors.progress} />
                <Text style={gameStyles.finishedTitle}>Shapes Mastered!</Text>
                <Text style={gameStyles.finishedText}>You successfully matched all the shapes! Score: **{score}**</Text>
                <TouchableOpacity
                    style={[gameStyles.finishedButton, { backgroundColor: colors.info }]}
                    onPress={startGame}>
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
        <Text style={styles.headerTitle}>Shape Explorer</Text>
        <Text style={styles.wordCount}>
            {score} / {currentShapes.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
            <Text style={gameStyles.instructionText}>
                Which shape matches the slot below? Tap the correct one!
            </Text>

            {/* Target Slot */}
            <View style={gameStyles.targetSlotArea}>
                {targetShape && (
                    <ShapeSlot 
                        shape={targetShape} 
                        isMatchPending={gameStatus === 'playing'}
                    />
                )}
            </View>

            {/* Feedback / Instructions */}
            {gameStatus === 'correct' ? (
                <View style={[gameStyles.feedbackBox, { backgroundColor: colors.success }]}>
                    <Ionicons name="bulb" size={24} color={colors.card} />
                    <Text style={gameStyles.feedbackText}>Perfect match!</Text>
                </View>
            ) : (
                <View style={[gameStyles.feedbackBox, { backgroundColor: colors.info }]}>
                    <Ionicons name="search" size={24} color={colors.card} />
                    <Text style={gameStyles.feedbackText}>Find the matching shape!</Text>
                </View>
            )}

            {/* Available Shapes Pool */}
            <Text style={gameStyles.poolLabel}>Available Shapes</Text>
            <View style={gameStyles.shapesPoolContainer}>
                {SHAPES_POOL.map((shape) => (
                    <ShapeTile
                        key={shape.key}
                        shape={shape}
                        onPress={handleShapeSelect}
                        isCorrectMatch={gameStatus === 'correct' && shape.key === targetShape?.key}
                        isCompleted={currentShapes.findIndex(s => s.key === shape.key) < targetIndex}
                    />
                ))}
            </View>
        </View>

        {/* Action Button: Restart Game */}
        <TouchableOpacity
            style={gameStyles.newGameButton}
            onPress={startGame}
        >
            <Ionicons name="refresh-circle" size={28} color={colors.card} />
            <Text style={gameStyles.newGameButtonText}>Restart Game</Text>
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
    alignItems: 'center',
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
    alignItems: 'center',
    width: '100%',
  },
});

const gameStyles = StyleSheet.create({
    instructionText: {
        fontSize: fontSizes.body,
        fontWeight: '600',
        color: colors.text,
        marginBottom: spacing.lg,
        textAlign: 'center',
    },
    targetSlotArea: {
        width: '100%',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    shapeSlot: {
        width: SHAPE_SIZE * 1.5,
        height: SHAPE_SIZE * 1.5,
        borderWidth: 4,
        borderColor: colors.text + '33',
        borderRadius: 20,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    slotNameText: {
        position: 'absolute',
        bottom: spacing.xs,
        fontSize: fontSizes.body - 4,
        fontWeight: 'bold',
        color: colors.text + 'aa',
    },
    poolLabel: {
        fontSize: fontSizes.heading,
        fontWeight: 'bold',
        color: colors.progress,
        marginBottom: spacing.md,
        textAlign: 'center',
        marginTop: spacing.lg,
    },
    shapesPoolContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    shapeTile: {
        width: SHAPE_SIZE,
        height: SHAPE_SIZE,
        borderRadius: 15,
        margin: spacing.sm / 2,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 6,
        paddingTop: spacing.sm,
    },
    shapeTileCompleted: {
        opacity: 0.3,
        shadowOpacity: 0,
        elevation: 0,
    },
    shapeNameText: {
        fontSize: fontSizes.body - 6,
        fontWeight: 'bold',
        color: colors.card,
        marginTop: -spacing.xs,
        marginBottom: spacing.xs,
        textShadowColor: 'rgba(0, 0, 0, 0.2)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 1,
    },
    feedbackBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.md,
        borderRadius: 15,
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
        marginTop: spacing.md,
        width: '90%',
    },
    feedbackText: {
        marginLeft: spacing.sm,
        color: colors.card,
        fontWeight: 'bold',
        fontSize: fontSizes.body,
    },
    newGameButton: {
        flexDirection: 'row',
        alignSelf: 'center',
        alignItems: 'center',
        backgroundColor: colors.primary,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: 15,
        marginTop: spacing.lg,
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    newGameButtonText: {
        color: colors.card,
        fontWeight: 'bold',
        fontSize: fontSizes.body,
        marginLeft: spacing.sm,
    },
    // Final Screen Styles (reused from NumberPuzzleGame)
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
