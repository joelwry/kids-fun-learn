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
  Modal,
} from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated'; // Conceptual use for RN environment
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');
const TILE_SIZE = width * 0.25;
const BOARD_SIZE = TILE_SIZE * 3 + 4 * 2; // 3 tiles + 4 margins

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
  progress: '#FFA500', // Orange (Game icon color)
  darkBg: '#008080', // Teal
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

// Target solved state for the 3x3 grid (flattened: 1, 2, 3, 4, 5, 6, 7, 8, null)
const SOLVED_FLAT = [1, 2, 3, 4, 5, 6, 7, 8, null];

// ------------------------------------------------------------------------------------------------
// GAME LOGIC UTILITIES (Solvability and Scramble)
// ------------------------------------------------------------------------------------------------

// Helper to check if a scrambled 3x3 (8-puzzle) board is solvable (inversions must be even)
const isBoardSolvable = (tiles) => {
    let inversions = 0;
    const nonNullTiles = tiles.filter(t => t !== null);

    for (let i = 0; i < nonNullTiles.length; i++) {
        for (let j = i + 1; j < nonNullTiles.length; j++) {
            if (nonNullTiles[i] > nonNullTiles[j]) {
                inversions++;
            }
        }
    }
    // For odd-width grids (3x3), solvability depends only on even/odd inversions
    return inversions % 2 === 0;
};

// Function to generate a guaranteed solvable and scrambled initial board
const getInitialBoard = () => {
    let tiles = [...SOLVED_FLAT];
    let isSolvable = false;

    while (!isSolvable) {
        // Shuffle (Fisher-Yates)
        for (let i = tiles.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
        }
        isSolvable = isBoardSolvable(tiles);
    }

    // Convert flat array back to 3x3 grid and find empty spot
    const board = [];
    let emptyPos = { row: 0, col: 0 };
    for (let r = 0; r < 3; r++) {
        board[r] = [];
        for (let c = 0; c < 3; c++) {
            const tile = tiles[r * 3 + c];
            board[r][c] = tile;
            if (tile === null) {
                emptyPos = { row: r, col: c };
            }
        }
    }
    return { board, emptyPos };
};

// ------------------------------------------------------------------------------------------------
// HELPER COMPONENTS
// ------------------------------------------------------------------------------------------------

const PuzzleTile = ({ number, row, col, onMove, isSolved }) => {
    const isCorrectPosition = number !== null && SOLVED_FLAT[row * 3 + col] === number;
    const isMovable = number !== null && !isSolved;

    return (
        <TouchableOpacity
            style={[
                gameStyles.tile,
                {
                    backgroundColor: number === null ? 'transparent' : isCorrectPosition ? colors.success : colors.info,
                    opacity: number === null ? 0 : 1,
                    transform: [{ scale: isMovable ? 1.0 : 1.0 }], // Placeholder for potential animation
                    shadowColor: number === null ? 'transparent' : '#000',
                },
                isMovable && gameStyles.movableTile
            ]}
            onPress={() => onMove(row, col)}
            activeOpacity={number === null ? 1 : 0.7}
            disabled={number === null || isSolved}
        >
            {number !== null && (
                <Text style={gameStyles.tileText}>{number}</Text>
            )}
        </TouchableOpacity>
    );
};

const WinModal = ({ isVisible, onNewGame, moves }) => (
    <Modal visible={isVisible} animationType="fade" transparent>
        <View style={gameStyles.modalCenteredView}>
            <View style={gameStyles.modalView}>
                <Ionicons name="trophy" size={60} color={colors.secondary} style={{ marginBottom: spacing.md }} />
                <Text style={gameStyles.modalTitle}>Puzzle Solved!</Text>
                <Text style={gameStyles.modalText}>You did it in **{moves} moves**!</Text>
                <TouchableOpacity
                    style={[gameStyles.modalButton, { backgroundColor: colors.primary }]}
                    onPress={onNewGame}
                >
                    <Text style={gameStyles.modalButtonText}>Play New Puzzle</Text>
                </TouchableOpacity>
            </View>
        </View>
    </Modal>
);

// ------------------------------------------------------------------------------------------------
// MAIN GAME COMPONENT
// ------------------------------------------------------------------------------------------------

export default function NumberPuzzleGame({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();

  const [boardState, setBoardState] = useState(null);
  const [emptyPos, setEmptyPos] = useState({ row: 0, col: 0 });
  const [moves, setMoves] = useState(0);
  const [isSolved, setIsSolved] = useState(false);

  // Initialize the game
  const startGame = useCallback(() => {
    const { board, emptyPos: newEmptyPos } = getInitialBoard();
    setBoardState(board);
    setEmptyPos(newEmptyPos);
    setMoves(0);
    setIsSolved(false);
    speak("New puzzle started! Put the numbers in order.");
  }, []);

  useEffect(() => {
    startGame();
  }, [startGame]);

  // Check if the board is solved
  const checkWin = useCallback((currentBoard) => {
    const flatBoard = currentBoard.flat();
    if (flatBoard.every((val, index) => val === SOLVED_FLAT[index])) {
      setIsSolved(true);
      speak(`Congratulations! You solved the puzzle in ${moves + 1} moves!`);
      progressService.recordGameComplete('number-puzzle');
      return true;
    }
    return false;
  }, [moves]);


  // Handle tile movement
  const moveTile = useCallback((row, col) => {
    if (isSolved || boardState === null) return;

    // Check if the tile is adjacent to the empty spot
    const isAdjacent =
      (Math.abs(row - emptyPos.row) === 1 && col === emptyPos.col) ||
      (Math.abs(col - emptyPos.col) === 1 && row === emptyPos.row);

    if (isAdjacent) {
      // Create a copy of the board to modify
      const newBoard = boardState.map(r => [...r]);

      // Swap the tile with the empty spot
      newBoard[emptyPos.row][emptyPos.col] = newBoard[row][col];
      newBoard[row][col] = null;

      // Update state
      setBoardState(newBoard);
      setEmptyPos({ row, col });
      const newMoves = moves + 1;
      setMoves(newMoves);

      // Check for a win after the move
      checkWin(newBoard);
    } else {
        // Vibrate/feedback for an invalid move
        Platform.OS === 'ios' || Platform.OS === 'android' ? Vibration.vibrate(20) : null;
    }
  }, [boardState, emptyPos, moves, isSolved, checkWin]);

  if (boardState === null) {
      return (
        <SafeAreaProvider style={styles.container}>
            <Text style={styles.headerTitle}>Loading...</Text>
        </SafeAreaProvider>
      );
  }

  return (
    <SafeAreaProvider style={styles.container}>
      <WinModal isVisible={isSolved} onNewGame={startGame} moves={moves} />
      
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Number Puzzle</Text>
        <FontAwesome5 name="puzzle-piece" size={32} color={colors.progress} style={{ paddingHorizontal: spacing.sm }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
            <Text style={gameStyles.instructionText}>
                Slide the tiles to put the numbers in order (1 to 8).
            </Text>

            {/* Game Stats */}
            <View style={gameStyles.statsContainer}>
                <View style={gameStyles.statBox}>
                    <Ionicons name="swap-horizontal" size={24} color={colors.info} />
                    <Text style={gameStyles.statText}>Moves: **{moves}**</Text>
                </View>
                {isSolved && (
                     <View style={[gameStyles.statBox, { backgroundColor: colors.success + '33' }]}>
                        <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                        <Text style={[gameStyles.statText, { color: colors.success }]}>Solved!</Text>
                     </View>
                )}
            </View>

            {/* Puzzle Board */}
            <View style={gameStyles.boardContainer}>
                {boardState.map((rowArr, rowIndex) => (
                    <View key={rowIndex} style={gameStyles.row}>
                        {rowArr.map((number, colIndex) => (
                            <PuzzleTile
                                key={colIndex}
                                number={number}
                                row={rowIndex}
                                col={colIndex}
                                onMove={moveTile}
                                isSolved={isSolved}
                            />
                        ))}
                    </View>
                ))}
            </View>
        </View>

        {/* Action Button: New Game */}
        <TouchableOpacity
            style={gameStyles.newGameButton}
            onPress={startGame}
        >
            <Ionicons name="refresh-circle" size={28} color={colors.card} />
            <Text style={gameStyles.newGameButtonText}>New Puzzle</Text>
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
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: spacing.lg,
        paddingHorizontal: spacing.md,
    },
    statBox: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        borderRadius: 10,
        backgroundColor: colors.background,
    },
    statText: {
        marginLeft: spacing.sm,
        fontSize: fontSizes.body - 2,
        fontWeight: 'bold',
        color: colors.text,
    },
    boardContainer: {
        width: BOARD_SIZE,
        height: BOARD_SIZE,
        backgroundColor: colors.darkBg,
        borderRadius: 15,
        padding: spacing.xs,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 10,
        borderWidth: 4,
        borderColor: colors.progress,
    },
    row: {
        flexDirection: 'row',
    },
    tile: {
        width: TILE_SIZE,
        height: TILE_SIZE,
        margin: spacing.xs,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: colors.card,
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 4,
    },
    movableTile: {
        opacity: 1,
    },
    tileText: {
        fontSize: fontSizes.tile,
        fontWeight: '900',
        color: colors.card,
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 3,
    },
    newGameButton: {
        flexDirection: 'row',
        alignSelf: 'center',
        alignItems: 'center',
        backgroundColor: colors.progress,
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
    // Modal Styles
    modalCenteredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)',
    },
    modalView: {
        margin: spacing.xl,
        backgroundColor: colors.card,
        borderRadius: 20,
        padding: spacing.xl,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 6,
        elevation: 8,
    },
    modalTitle: {
        fontSize: fontSizes.large,
        fontWeight: 'bold',
        color: colors.success,
        marginBottom: spacing.sm,
    },
    modalText: {
        fontSize: fontSizes.body,
        textAlign: 'center',
        color: colors.text,
        marginBottom: spacing.lg,
    },
    modalButton: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: 15,
    },
    modalButtonText: {
        color: colors.card,
        fontWeight: 'bold',
        fontSize: fontSizes.body,
    },
});
