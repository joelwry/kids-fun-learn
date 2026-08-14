import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Modal,
  Vibration,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { alphabetData } from '../utils/alphabetData';
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');
const { height } = Dimensions.get('window');

// ------------------------------------------------------------------------------------------------
// THEME & DATA
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#00BFFF',
  secondary: '#FF4500',
  background: '#F0FFFF',
  card: '#FFFFFF',
  info: '#1E90FF',
  danger: '#FF6347',
  text: '#333333',
  success: '#3CB371',
  accent: '#FFD700',
};

const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 64 };

const getLetterData = (letter) =>
  alphabetData.find((d) => d.letter === letter.toUpperCase()) || alphabetData[0];

const ALL_LETTERS = alphabetData.map((d) => d.letter);

// ------------------------------------------------------------------------------------------------
// UTILITY FUNCTIONS
// ------------------------------------------------------------------------------------------------

const speak = async (text) => {
  await audioService.speak(text);
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(50);
  }
};

const playSuccessSound = () => {
  speak('Great job!');
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(200);
  }
};

const playFailureSound = () => {
  speak('Try again!');
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate([0, 100, 50, 100]);
  }
};

const generateDistractors = (correctLetter, count = 2) => {
  const pool = ALL_LETTERS.filter((l) => l !== correctLetter);
  const distractors = [];
  while (distractors.length < count) {
    const randomIndex = Math.floor(Math.random() * pool.length);
    const randomLetter = pool[randomIndex];
    if (!distractors.includes(randomLetter)) {
      distractors.push(randomLetter);
    }
  }
  return distractors;
};

// ------------------------------------------------------------------------------------------------
// LETTER SELECTOR MODAL
// ------------------------------------------------------------------------------------------------
const LetterSelectorModal = ({ isVisible, onClose, onSelect }) => {
  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <Text style={modalStyles.modalTitle}>Choose a Letter (A-Z)</Text>
          <ScrollView contentContainerStyle={modalStyles.letterGrid}>
            {ALL_LETTERS.map((letter) => (
              <TouchableOpacity
                key={letter}
                style={modalStyles.letterButton}
                onPress={() => {
                  onSelect(letter);
                  onClose();
                }}
              >
                <Text style={modalStyles.letterText}>{letter}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={modalStyles.closeButton} onPress={onClose}>
            <Text style={modalStyles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 1: LEARN LETTER
// ------------------------------------------------------------------------------------------------
const LearnLetter = ({ letter }) => {
  const data = getLetterData(letter);

  const handleSpeak = () => {
    speak(`The letter is ${letter}. ${letter} is for ${data.word}.`);
  };

  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainLetter}>{letter}</Text>
      <Text style={lessonStyles.mainLetterCase}>{letter.toLowerCase()}</Text>
      <TouchableOpacity
        style={lessonStyles.speakButton}
        onPress={handleSpeak}
        activeOpacity={0.7}
      >
        <Ionicons name="volume-high-outline" size={32} color={colors.card} />
        <Text style={lessonStyles.speakButtonText}>Hear Letter & Word</Text>
      </TouchableOpacity>
      <View style={lessonStyles.wordContainer}>
        <Text style={lessonStyles.emojiIcon}>{data.emoji}</Text>
        <Text style={lessonStyles.wordText}>{data.word.toUpperCase()}</Text>
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 2: TRACE LETTER (WITH VISIBLE DRAWING)
// ------------------------------------------------------------------------------------------------
const TraceLetterCanvas = ({ letter, onComplete }) => {
  const [tracingProgress, setTracingProgress] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [drawnLines, setDrawnLines] = useState([]);
  const [currentLine, setCurrentLine] = useState([]);

  const progressWidth = useSharedValue(0);

  const animatedProgressStyle = useAnimatedStyle(() => {
    return { width: progressWidth.value };
  });

  const handleTouchStart = (event) => {
    if (isDone) return;
    const { locationX, locationY } = event.nativeEvent;
    setCurrentLine([{ x: locationX, y: locationY }]);
  };

  const handleTouchMove = (event) => {
    if (isDone) return;
    const { locationX, locationY } = event.nativeEvent;
    setCurrentLine((prev) => [...prev, { x: locationX, y: locationY }]);

    // Increment progress as user traces
    const newProgress = Math.min(tracingProgress + 2, 100);
    setTracingProgress(newProgress);
    progressWidth.value = withTiming(`${newProgress}%`, { duration: 50 });
  };

  const handleTouchEnd = () => {
    if (isDone) return;
    if (currentLine.length > 0) {
      setDrawnLines((prev) => [...prev, currentLine]);
      setCurrentLine([]);
    }

    // Check if tracing is complete
    if (tracingProgress >= 100) {
      setIsDone(true);
      playSuccessSound();
      onComplete(true);
    }
  };

  const reset = () => {
    setTracingProgress(0);
    progressWidth.value = withTiming('0%', { duration: 300 });
    setIsDone(false);
    setDrawnLines([]);
    setCurrentLine([]);
  };

  useEffect(() => {
    reset();
  }, [letter]);

  // Render drawn lines as SVG-like paths
  const renderLines = () => {
    return [...drawnLines, currentLine].map((line, lineIndex) => {
      if (line.length < 2) return null;
      return line.map((point, pointIndex) => {
        if (pointIndex === 0) return null;
        const prevPoint = line[pointIndex - 1];
        return (
          <View
            key={`${lineIndex}-${pointIndex}`}
            style={[
              lessonStyles.traceLine,
              {
                left: prevPoint.x,
                top: prevPoint.y,
                width: Math.sqrt(
                  Math.pow(point.x - prevPoint.x, 2) +
                    Math.pow(point.y - prevPoint.y, 2)
                ),
                transform: [
                  {
                    rotate: `${Math.atan2(
                      point.y - prevPoint.y,
                      point.x - prevPoint.x
                    )}rad`,
                  },
                ],
              },
            ]}
          />
        );
      });
    });
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Trace the letter **{letter}** by dragging your finger:
      </Text>
      <View
        style={lessonStyles.tracingArea}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouchStart}
        onResponderMove={handleTouchMove}
        onResponderRelease={handleTouchEnd}
      >
        <Text style={lessonStyles.traceNumberOverlay}>{letter}</Text>
        {renderLines()}
        {isDone && (
          <Ionicons
            name="sparkles"
            size={80}
            color={colors.success}
            style={{ position: 'absolute' }}
          />
        )}
      </View>

      <View style={styles.progressBar}>
        <Animated.View
          style={[styles.progressBarFill, animatedProgressStyle]}
        />
      </View>
      <Text style={lessonStyles.hintText}>
        Status: {isDone ? 'Tracing Complete!' : `Progress: ${tracingProgress}%`}
      </Text>
      {isDone && (
        <TouchableOpacity style={lessonStyles.resetButton} onPress={reset}>
          <Text style={lessonStyles.resetButtonText}>Redo Tracing</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 3: IDENTIFY LETTER
// ------------------------------------------------------------------------------------------------
const IdentifyLetterGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const [options, setOptions] = useState([]);

  const initializeGame = () => {
    const distractors = generateDistractors(letter, 2);
    const shuffled = [letter, ...distractors].sort(() => Math.random() - 0.5);
    setOptions(shuffled);
    setStatus('pending');
  };

  useEffect(() => {
    initializeGame();
  }, [letter]);

  const handleSelection = (selectedLetter) => {
    const isCorrect = selectedLetter === letter;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) {
      playSuccessSound();
      onComplete(true);
    } else {
      playFailureSound();
      onComplete(false);
    }
  };

  const handleRetry = () => {
    initializeGame();
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which letter is{' '}
        <Text style={{ color: colors.primary, fontWeight: 'bold' }}>
          {letter}
        </Text>
        ?
      </Text>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              status !== 'pending' &&
                option === letter &&
                lessonStyles.quizBoxCorrect,
              status === 'incorrect' &&
                option !== letter &&
                lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && (
        <Text style={lessonStyles.feedbackTextSuccess}>That's the one!</Text>
      )}
      {status === 'incorrect' && (
        <View style={lessonStyles.retryContainer}>
          <Text style={lessonStyles.feedbackTextFailure}>Try again!</Text>
          <TouchableOpacity style={lessonStyles.retryButton} onPress={handleRetry}>
            <Text style={lessonStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 4: PHONICS GAME
// ------------------------------------------------------------------------------------------------
const PhonicsGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const [options, setOptions] = useState([]);
  const correctData = getLetterData(letter);

  const initializeGame = () => {
    const distractors = generateDistractors(letter, 2).map((l) => getLetterData(l));
    const shuffled = [correctData, ...distractors].sort(() => Math.random() - 0.5);
    setOptions(shuffled);
    setStatus('pending');
  };

  useEffect(() => {
    initializeGame();
  }, [letter]);

  const handleSelection = (selectedWord) => {
    const isCorrect = selectedWord === correctData.word;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) {
      playSuccessSound();
      onComplete(true);
    } else {
      playFailureSound();
      onComplete(false);
    }
  };

  const handleRetry = () => {
    initializeGame();
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which picture starts with the sound of{' '}
        <Text style={{ color: colors.primary, fontWeight: 'bold' }}>
          {letter}
        </Text>
        ?
      </Text>
      <TouchableOpacity
        style={lessonStyles.speakButtonSmall}
        onPress={() => speak(`The letter ${letter} sounds like ${letter}`)}
      >
        <Ionicons name="volume-high-outline" size={24} color={colors.card} />
      </TouchableOpacity>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.phonicsCard,
              status !== 'pending' &&
                option.word === correctData.word &&
                lessonStyles.cardCorrect,
              status === 'incorrect' &&
                option.word !== correctData.word &&
                lessonStyles.cardIncorrect,
            ]}
            onPress={() => handleSelection(option.word)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.emojiIcon}>{option.emoji}</Text>
            <Text style={lessonStyles.phonicsWordText}>
              {option.word.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && (
        <Text style={lessonStyles.feedbackTextSuccess}>Perfect Phonics!</Text>
      )}
      {status === 'incorrect' && (
        <View style={lessonStyles.retryContainer}>
          <Text style={lessonStyles.feedbackTextFailure}>
            Listen closely and try again!
          </Text>
          <TouchableOpacity style={lessonStyles.retryButton} onPress={handleRetry}>
            <Text style={lessonStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 5: MATCH CASE GAME
// ------------------------------------------------------------------------------------------------
const MatchCaseGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const [options, setOptions] = useState([]);
  const lowerCase = letter.toLowerCase();
  const correctOption = lowerCase;

  const initializeGame = () => {
    const distractors = generateDistractors(letter, 2).map((l) => l.toLowerCase());
    const shuffled = [correctOption, ...distractors].sort(() => Math.random() - 0.5);
    setOptions(shuffled);
    setStatus('pending');
  };

  useEffect(() => {
    initializeGame();
  }, [letter]);

  const handleSelection = (selectedCase) => {
    const isCorrect = selectedCase === correctOption;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) {
      playSuccessSound();
      onComplete(true);
    } else {
      playFailureSound();
      onComplete(false);
    }
  };

  const handleRetry = () => {
    initializeGame();
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Match the Uppercase{' '}
        <Text style={{ color: colors.primary, fontWeight: 'bold' }}>
          {letter}
        </Text>{' '}
        to its Lowercase:
      </Text>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              lessonStyles.lowerCaseQuizBox,
              status !== 'pending' &&
                option === correctOption &&
                lessonStyles.quizBoxCorrect,
              status === 'incorrect' &&
                option !== correctOption &&
                lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && (
        <Text style={lessonStyles.feedbackTextSuccess}>
          Case Closed! Great match!
        </Text>
      )}
      {status === 'incorrect' && (
        <View style={lessonStyles.retryContainer}>
          <Text style={lessonStyles.feedbackTextFailure}>
            Upper and Lower case look different!
          </Text>
          <TouchableOpacity style={lessonStyles.retryButton} onPress={handleRetry}>
            <Text style={lessonStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// STEP 6: SEQUENCE GAME
// ------------------------------------------------------------------------------------------------
const SequenceGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const [options, setOptions] = useState([]);
  const currentIndex = ALL_LETTERS.indexOf(letter);
  const correctLetter = ALL_LETTERS[currentIndex + 1];

  const initializeGame = () => {
    if (!correctLetter) return;
    const distractors = generateDistractors(correctLetter, 2);
    const shuffled = [correctLetter, ...distractors].sort(() => Math.random() - 0.5);
    setOptions(shuffled);
    setStatus('pending');
  };

  useEffect(() => {
    initializeGame();
  }, [letter]);

  if (!correctLetter) {
    return (
      <View style={lessonStyles.interactiveCard}>
        <Text style={lessonStyles.instructionText}>
          You have mastered the entire alphabet!
        </Text>
        <Ionicons
          name="star"
          size={60}
          color={colors.secondary}
          style={{ marginTop: spacing.lg }}
        />
      </View>
    );
  }

  const handleSelection = (selectedLetter) => {
    const isCorrect = selectedLetter === correctLetter;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) {
      playSuccessSound();
      onComplete(true);
    } else {
      playFailureSound();
      onComplete(false);
    }
  };

  const handleRetry = () => {
    initializeGame();
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        What letter comes{' '}
        <Text style={{ color: colors.secondary, fontWeight: 'bold' }}>AFTER</Text>{' '}
        the letter **{letter}**?
      </Text>
      <View style={lessonStyles.sequenceRow}>
        <Text style={lessonStyles.sequenceLetter}>{letter}</Text>
        <Ionicons
          name="arrow-forward"
          size={32}
          color={colors.info}
          style={{ marginHorizontal: spacing.md }}
        />
        <View style={lessonStyles.sequenceEmptyBox} />
      </View>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              status !== 'pending' &&
                option === correctLetter &&
                lessonStyles.quizBoxCorrect,
              status === 'incorrect' &&
                option !== correctLetter &&
                lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && (
        <Text style={lessonStyles.feedbackTextSuccess}>Next in line!</Text>
      )}
      {status === 'incorrect' && (
        <View style={lessonStyles.retryContainer}>
          <Text style={lessonStyles.feedbackTextFailure}>
            Check the alphabet line!
          </Text>
          <TouchableOpacity style={lessonStyles.retryButton} onPress={handleRetry}>
            <Text style={lessonStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// MAIN SCREEN COMPONENT
// ------------------------------------------------------------------------------------------------
export default function AlphabetLessonScreen({
  navigation = { goBack: () => console.log('Go Back') },
}) {
  const insets = useSafeAreaInsets();
  const [currentLetter, setCurrentLetter] = useState('A');
  const [isModalVisible, setIsModalVisible] = useState(false);

  const steps = ['learn', 'trace', 'identify', 'phonics', 'match', 'sequence'];
  const [step, setStep] = useState(0);
  const [lessonProgress, setLessonProgress] = useState({});

  const currentStep = steps[step];
  const isCurrentStepAssessment = ['trace', 'identify', 'phonics', 'match', 'sequence'].includes(
    currentStep
  );
  const isCurrentStepCorrect = lessonProgress[step] === true;

  const handleNextLesson = useCallback(() => {
    progressService.recordSubjectItemComplete('alphabet', currentLetter);

    const currentIndex = ALL_LETTERS.indexOf(currentLetter);
    const nextIndex = currentIndex + 1;
    if (nextIndex < ALL_LETTERS.length) {
      const nextLetter = ALL_LETTERS[nextIndex];
      setCurrentLetter(nextLetter);
      setStep(0);
      setLessonProgress({});
      speak(`Starting lesson for letter ${nextLetter}.`);
    } else {
      progressService.recordSubjectComplete('alphabet');
      speak('Congratulations! You finished the entire alphabet lesson!');
      navigation.goBack();
    }
  }, [currentLetter, navigation]);

  const handleStepCompletion = useCallback(
    (isCorrect) => {
      setLessonProgress((prev) => ({ ...prev, [step]: isCorrect }));
      if (isCorrect) {
        setTimeout(() => {
          if (step < steps.length - 1) {
            setStep(step + 1);
          } else if (currentStep === 'sequence') {
            handleNextLesson();
          }
        }, 1500);
      }
    },
    [step, steps.length, currentStep, handleNextLesson]
  );

  const resetLesson = (newLetter) => {
    setCurrentLetter(newLetter);
    setStep(0);
    setLessonProgress({});
    setIsModalVisible(false);
  };

  const renderCurrentLesson = () => {
    switch (currentStep) {
      case 'learn':
        return <LearnLetter letter={currentLetter} />;
      case 'trace':
        return (
          <TraceLetterCanvas
            letter={currentLetter}
            onComplete={handleStepCompletion}
          />
        );
      case 'identify':
        return (
          <IdentifyLetterGame
            letter={currentLetter}
            onComplete={handleStepCompletion}
          />
        );
      case 'phonics':
        return (
          <PhonicsGame
            letter={currentLetter}
            onComplete={handleStepCompletion}
          />
        );
      case 'match':
        return (
          <MatchCaseGame
            letter={currentLetter}
            onComplete={handleStepCompletion}
          />
        );
      case 'sequence':
        return (
          <SequenceGame
            letter={currentLetter}
            onComplete={handleStepCompletion}
          />
        );
      default:
        return null;
    }
  };

  const isNextEnabled = step < steps.length - 1 && isCurrentStepCorrect;
  const isFinalStepComplete = currentStep === 'sequence' && isCurrentStepCorrect;

  return (
    <SafeAreaProvider style={styles.container}>
      <LetterSelectorModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSelect={resetLesson}
      />

      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Letter {currentLetter} Lesson</Text>
        <TouchableOpacity
          style={styles.letterSelectButton}
          onPress={() => setIsModalVisible(true)}
        >
          <Text style={styles.letterSelectText}>Change</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>
          Step {step + 1} of {steps.length}: {currentStep.toUpperCase()}
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${((step + 1) / steps.length) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View key={currentStep + currentLetter} style={styles.card}>
          {renderCurrentLesson()}
        </Animated.View>

        {isCurrentStepAssessment && lessonProgress[step] !== undefined && (
          <View
            style={[
              styles.assessmentBadge,
              lessonProgress[step] ? styles.badgeSuccess : styles.badgeFailure,
            ]}
          >
            <Ionicons
              name={
                lessonProgress[step] ? 'checkmark-circle' : 'close-circle'
              }
              size={24}
              color={colors.card}
            />
            <Text style={styles.assessmentText}>
              {lessonProgress[step] ? 'Assessment Passed!' : 'Try Again!'}
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.navRow}>
        <TouchableOpacity
          style={[
            styles.navBtn,
            {
              opacity: step > 0 ? 1 : 0.5,
              backgroundColor: colors.info,
            },
          ]}
          onPress={() => setStep(step > 0 ? step - 1 : 0)}
          disabled={step === 0}
        >
          <Text style={styles.navBtnText}>
            <Ionicons name="chevron-back-outline" size={18} color="#fff" /> Back
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navBtn,
            {
              backgroundColor: isFinalStepComplete
                ? colors.success
                : colors.secondary,
              opacity:
                isNextEnabled || isFinalStepComplete || !isCurrentStepAssessment
                  ? 1
                  : 0.5,
            },
          ]}
          onPress={
            isFinalStepComplete ? handleNextLesson : () => setStep(step + 1)
          }
          disabled={
            !isNextEnabled && !isFinalStepComplete && isCurrentStepAssessment
          }
        >
          <Text style={styles.navBtnText}>
            {isFinalStepComplete ? 'Finish Lesson' : 'Next Step'}
            <Ionicons name="chevron-forward-outline" size={18} color="#fff" />
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaProvider>
  );
}

// ------------------------------------------------------------------------------------------------
// STYLES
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
  letterSelectButton: {
    backgroundColor: colors.secondary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  letterSelectText: {
    color: colors.card,
    fontWeight: 'bold',
  },
  progressContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    marginBottom: spacing.md,
  },
  progressText: {
    textAlign: 'center',
    marginBottom: spacing.xs,
    fontSize: fontSizes.body - 2,
    color: colors.info,
    fontWeight: '600',
  },
  progressBar: {
    height: 10,
    backgroundColor: colors.card,
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.info,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.success,
  },
  scrollContent: {
    padding: spacing.md,
    minHeight: height - 250,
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
    minHeight: 350,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderTopWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: colors.card,
  },
  navBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  navBtnText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: 18,
  },
  assessmentBadge: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 15,
    marginBottom: spacing.md,
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  badgeSuccess: {
    backgroundColor: colors.success,
  },
  badgeFailure: {
    backgroundColor: colors.danger,
  },
  assessmentText: {
    marginLeft: spacing.sm,
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  },
});

const lessonStyles = StyleSheet.create({
  learnCard: {
    alignItems: 'center',
  },
  mainLetter: {
    fontSize: fontSizes.large * 2,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.sm / 2,
  },
  mainLetterCase: {
    fontSize: fontSizes.large * 1.5,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: spacing.lg,
  },
  speakButton: {
    flexDirection: 'row',
    backgroundColor: colors.info,
    padding: spacing.md,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: spacing.xl,
    shadowOpacity: 0.2,
    elevation: 3,
  },
  speakButtonSmall: {
    backgroundColor: colors.info,
    padding: spacing.sm,
    borderRadius: 50,
    marginBottom: spacing.md,
    shadowOpacity: 0.2,
    elevation: 3,
    alignSelf: 'center',
  },
  speakButtonText: {
    color: colors.card,
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  wordContainer: {
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: 15,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  emojiIcon: {
    fontSize: 60,
  },
  wordText: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.sm,
  },
  instructionText: {
    fontSize: fontSizes.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  interactiveCard: {
    alignItems: 'center',
  },
  tracingArea: {
    width: '90%',
    height: 250,
    backgroundColor: colors.background,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: colors.info,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  traceNumberOverlay: {
    fontSize: fontSizes.large * 3,
    color: colors.primary + '33',
    fontWeight: '900',
    position: 'absolute',
  },
  traceLine: {
    position: 'absolute',
    height: 4,
    backgroundColor: colors.secondary,
    borderRadius: 2,
  },
  hintText: {
    marginTop: spacing.sm,
    color: colors.text,
    fontSize: fontSizes.body - 2,
  },
  resetButton: {
    backgroundColor: colors.danger,
    padding: spacing.sm,
    borderRadius: 10,
    marginTop: spacing.md,
  },
  resetButtonText: {
    color: colors.card,
    fontWeight: 'bold',
  },
  quizRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: spacing.md,
  },
  letterQuizBox: {
    backgroundColor: colors.accent,
    padding: spacing.md,
    borderRadius: 15,
    width: width * 0.25,
    height: width * 0.25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  lowerCaseQuizBox: {
    backgroundColor: colors.info,
  },
  quizBoxCorrect: {
    backgroundColor: colors.success,
  },
  quizBoxIncorrect: {
    backgroundColor: colors.danger,
    opacity: 0.7,
  },
  letterQuizText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.card,
    textAlign: 'center',
  },
  feedbackTextSuccess: {
    marginTop: spacing.md,
    color: colors.success,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  },
  feedbackTextFailure: {
    marginTop: spacing.md,
    color: colors.danger,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
    textAlign: 'center',
  },
  retryContainer: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  retryButton: {
    backgroundColor: colors.info,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    marginTop: spacing.sm,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  retryButtonText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  },
  phonicsCard: {
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.secondary,
    width: width * 0.28,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCorrect: {
    borderColor: colors.success,
    backgroundColor: colors.success + '22',
  },
  cardIncorrect: {
    borderColor: colors.danger,
    opacity: 0.7,
  },
  phonicsWordText: {
    marginTop: spacing.sm,
    fontSize: fontSizes.body - 4,
    fontWeight: '600',
    color: colors.text,
  },
  sequenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  sequenceLetter: {
    fontSize: fontSizes.large,
    fontWeight: 'bold',
    color: colors.primary,
  },
  sequenceEmptyBox: {
    width: fontSizes.large,
    height: fontSizes.large,
    backgroundColor: colors.background,
    borderWidth: 3,
    borderColor: colors.secondary,
    borderRadius: 10,
  },
});

const modalStyles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalView: {
    margin: 20,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    maxHeight: '80%',
    width: '90%',
  },
  modalTitle: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  letterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  letterButton: {
    width: width / 7,
    height: width / 7,
    margin: spacing.sm / 2,
    backgroundColor: colors.accent + '22',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  letterText: {
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    color: colors.text,
  },
  closeButton: {
    marginTop: spacing.lg,
    backgroundColor: colors.danger,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: 15,
  },
  closeButtonText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  },
});