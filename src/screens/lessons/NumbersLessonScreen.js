import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Modal,
  TextInput,
  Vibration,
  Platform,
} from 'react-native';
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#4CAF50', // Green for progress/growth
  secondary: '#FFC107', // Yellow for fun/energy
  background: '#F0F8FF', // Light blue/sky
  card: '#FFFFFF',
  info: '#2196F3',
  danger: '#F44336',
  text: '#333333',
  success: '#8BC34A',
  accent: '#FF6F00',
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 64 };

const numberSpelling = [
  'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
  'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN',
  'NINETEEN', 'TWENTY', 'TWENTY ONE', 'TWENTY TWO', 'TWENTY THREE', 'TWENTY FOUR',
  'TWENTY FIVE', 'TWENTY SIX', 'TWENTY SEVEN', 'TWENTY EIGHT', 'TWENTY NINE',
  'THIRTY', 'THIRTY ONE', 'THIRTY TWO', 'THIRTY THREE', 'THIRTY FOUR',
  'THIRTY FIVE', 'THIRTY SIX', 'THIRTY SEVEN', 'THIRTY EIGHT', 'THIRTY NINE',
  'FORTY', 'FORTY ONE', 'FORTY TWO', 'FORTY THREE', 'FORTY FOUR',
  'FORTY FIVE', 'FORTY SIX', 'FORTY SEVEN', 'FORTY EIGHT', 'FORTY NINE',
  'FIFTY', 'FIFTY ONE', 'FIFTY TWO', 'FIFTY THREE', 'FIFTY FOUR',
  'FIFTY FIVE', 'FIFTY SIX', 'FIFTY SEVEN', 'FIFTY EIGHT', 'FIFTY NINE',
  'SIXTY', 'SIXTY ONE', 'SIXTY TWO', 'SIXTY THREE', 'SIXTY FOUR',
  'SIXTY FIVE', 'SIXTY SIX', 'SIXTY SEVEN', 'SIXTY EIGHT', 'SIXTY NINE',
  'SEVENTY', 'SEVENTY ONE', 'SEVENTY TWO', 'SEVENTY THREE', 'SEVENTY FOUR',
  'SEVENTY FIVE', 'SEVENTY SIX', 'SEVENTY SEVEN', 'SEVENTY EIGHT', 'SEVENTY NINE',
  'EIGHTY', 'EIGHTY ONE', 'EIGHTY TWO', 'EIGHTY THREE', 'EIGHTY FOUR',
  'EIGHTY FIVE', 'EIGHTY SIX', 'EIGHTY SEVEN', 'EIGHTY EIGHT', 'EIGHTY NINE',
  'NINETY', 'NINETY ONE', 'NINETY TWO', 'NINETY THREE', 'NINETY FOUR',
  'NINETY FIVE', 'NINETY SIX', 'NINETY SEVEN', 'NINETY EIGHT', 'NINETY NINE',
  'ONE HUNDRED'
];

// Utility to get number data (Spelling)
const getNumberData = (num) => {
  let spelling = String(num);
  if (num >= 0 && num < numberSpelling.length) {
    spelling = numberSpelling[num];
  } else if (num > 20) {
    // Simple mock for larger numbers
    spelling = `${numberSpelling[Math.floor(num / 10) * 10] || ''} ${numberSpelling[num % 10] || ''}`;
  }
  return {
    number: num,
    spelling: spelling.trim().toUpperCase(),
  };
};

// ------------------------------------------------------------------------------------------------
// UTILITY FUNCTIONS (Speech Simulation)
// ------------------------------------------------------------------------------------------------

// Addresses Requirement #1 & #2 (Simulated Speech)
const speak = (text) => {
  audioService.speak(text);
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(50);
  }
};

// Spoken + haptic feedback for every quiz/assessment answer in this lesson.
const announceResult = (isCorrect) => {
  if (isCorrect) {
    audioService.success('Correct! Great job!');
  } else {
    audioService.failure('Not quite. Try again!');
  }
};


// ------------------------------------------------------------------------------------------------
// Helper Components
// ------------------------------------------------------------------------------------------------

// Component for showing a number of shapes/icons
const IconCounter = ({ number, icon = 'star', size = 30, color = colors.secondary }) => {
  // Dynamic sizing for large numbers
  const iconSize = number > 20 ? 18 : number > 10 ? 25 : 35;
  const icons = Array.from({ length: number }, (_, i) => (
    <FontAwesome key={i} name={icon} size={iconSize} color={color} style={{ margin: 2 }} />
  ));
  return (
    <View style={lessonStyles.iconContainer}>
      {icons}
    </View>
  );
};

// Number Selector Modal (Addresses Requirement #2)
const NumberSelectorModal = ({ isVisible, onClose, onSelect }) => {
  const numbers = Array.from({ length: 100 }, (_, i) => i + 1); // 1 to 100

  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <Text style={modalStyles.modalTitle}>Choose a Number (1-100)</Text>
          <ScrollView contentContainerStyle={modalStyles.numberGrid}>
            {numbers.map((num) => (
              <TouchableOpacity
                key={num}
                style={modalStyles.numberButton}
                onPress={() => {
                  onSelect(num);
                  onClose();
                }}>
                <Text style={modalStyles.numberText}>{num}</Text>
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
// Lesson Step Components (Assessment Implementation - Addresses Requirements #3, #4, #5, #6)
// ------------------------------------------------------------------------------------------------

const LearnNumber = ({ number }) => {
  const data = getNumberData(number);
  const textToSpeak = `The number is ${number}. It is spelled ${data.spelling}.`;

  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainNumber}>{number}</Text>
      <Text style={lessonStyles.spellingText}>{data.spelling}</Text>

      <TouchableOpacity
        style={lessonStyles.speakButton}
        onPress={() => speak(textToSpeak)}
        activeOpacity={0.7}>
        <Ionicons name="volume-high-outline" size={32} color={colors.card} />
        <Text style={lessonStyles.speakButtonText}>Hear it</Text>
      </TouchableOpacity>

      <Text style={lessonStyles.instructionText}>Counting Objects:</Text>
      <ScrollView horizontal={false} contentContainerStyle={{ alignItems: 'center', width: '100%' }}>
        <IconCounter number={number} icon="star" color={colors.accent} size={40} />
      </ScrollView>
    </View>
  );
};

// Step 2: Identify the Number (replaces a broken "connect the dots" trace
// that drew the same fixed 5-point rectangle for every number regardless of
// which digit it was meant to represent - the dots never actually formed
// the number being taught, so it was removed rather than left misleading.)
const IdentifyNumberGame = ({ number, onComplete }) => {
  const [status, setStatus] = useState('pending');

  const options = useMemo(() => {
    const distractors = new Set();
    while (distractors.size < 2) {
      const delta = Math.floor(Math.random() * 10) + 1;
      const candidate = Math.random() < 0.5 ? number + delta : number - delta;
      if (candidate !== number && candidate >= 0) distractors.add(candidate);
    }
    return [number, ...distractors].sort(() => Math.random() - 0.5);
  }, [number]);

  const handleSelection = (value) => {
    const isCorrect = value === number;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    announceResult(isCorrect);
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <TouchableOpacity
        style={lessonStyles.speakButton}
        onPress={() => speak(`Find the number ${number}.`)}
        activeOpacity={0.7}>
        <Ionicons name="volume-high-outline" size={28} color={colors.card} />
        <Text style={lessonStyles.speakButtonText}>Hear the number</Text>
      </TouchableOpacity>
      <Text style={lessonStyles.instructionText}>Tap the number {number}:</Text>
      <View style={lessonStyles.quizRow}>
        {options.map((value) => (
          <TouchableOpacity
            key={value}
            style={[
              lessonStyles.quizBox,
              status !== 'pending' && value === number && lessonStyles.quizBoxCorrect,
              status === 'incorrect' && value !== number && lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(value)}
            disabled={status !== 'pending'}>
            <Text style={lessonStyles.quizBoxText}>{value}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>That's the one!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Not quite - look for {number}.</Text>}
    </View>
  );
};

// Step 3: Spelling Assessment (Addresses Requirement #4)
const SpellNumberAssessment = ({ number, onComplete }) => {
  const correctSpelling = getNumberData(number).spelling;
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('pending'); // pending, correct, incorrect

  const checkSpelling = () => {
    const isCorrect = input.trim().toUpperCase() === correctSpelling;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    announceResult(isCorrect);
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>Type the spelling for {number}:</Text>
      <TextInput
        style={[lessonStyles.spellingInput, status === 'correct' && lessonStyles.inputCorrect, status === 'incorrect' && lessonStyles.inputIncorrect]}
        placeholder="Type the spelling here..."
        autoCorrect={false}
        autoCapitalize="characters"
        value={input}
        onChangeText={setInput}
        editable={status !== 'correct'}
      />
      {status === 'pending' && (
        <TouchableOpacity style={lessonStyles.checkButton} onPress={checkSpelling}>
          <Text style={lessonStyles.checkButtonText}>Check</Text>
        </TouchableOpacity>
      )}
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Great job! {correctSpelling}!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Oops, try again!</Text>}
    </View>
  );
};

// Step 4: Before/After Quiz (Addresses the product notes' "before/after
// number recognition" request). Previously this always asked "after" and,
// worse, never called onComplete() on a wrong answer - the buttons locked
// disabled with no feedback and no way to retry.
const QuizGame = ({ number, onComplete }) => {
  const [status, setStatus] = useState('pending');

  const { direction, correctAnswer, options } = useMemo(() => {
    // Ask "after" when we can't go lower (0), "before" when we can't go
    // higher (100), otherwise pick randomly for variety.
    let direction;
    if (number <= 0) direction = 'after';
    else if (number >= 100) direction = 'before';
    else direction = Math.random() < 0.5 ? 'before' : 'after';

    const correctAnswer = direction === 'after' ? number + 1 : number - 1;
    let distractor = direction === 'after' ? number + 2 : number - 2;
    if (distractor === correctAnswer || distractor < 0 || distractor > 100) {
      distractor = correctAnswer + (Math.random() < 0.5 ? 1 : -1);
    }

    return {
      direction,
      correctAnswer,
      options: [correctAnswer, distractor].sort(() => Math.random() - 0.5),
    };
  }, [number]);

  const checkAnswer = (value) => {
    const isCorrect = value === correctAnswer;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    announceResult(isCorrect);
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>What number comes {direction} {number}?</Text>
      <View style={lessonStyles.quizRow}>
        {options.map((value) => (
          <TouchableOpacity
            key={value}
            style={[
              lessonStyles.quizBox,
              status !== 'pending' && value === correctAnswer && lessonStyles.quizBoxCorrect,
              status === 'incorrect' && value !== correctAnswer && lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => checkAnswer(value)}
            disabled={status !== 'pending'}>
            <Text style={lessonStyles.quizBoxText}>{value}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Fantastic!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Not quite - try again!</Text>}
    </View>
  );
};

// Step 5: Counting Assessment (Addresses Requirement #5)
// Each card's shapes render in a fixed-size box with no way to scroll, so
// for larger counts (e.g. near 100) most shapes were clipped/overflowing
// outside the card and impossible to actually count. Each card now has its
// own vertical scroll area nested inside the horizontal card carousel, so a
// single tap still selects the card while a drag scrolls through its shapes.
const CountCardShapes = ({ count }) => {
  const iconSize = count > 20 ? 16 : count > 10 ? 22 : 30;
  return (
    <View style={lessonStyles.countCardIconGrid}>
      {Array.from({ length: count }, (_, i) => (
        <FontAwesome key={i} name="square" size={iconSize} color={colors.info} style={{ margin: 2 }} />
      ))}
    </View>
  );
};

const CountingGameAssessment = ({ number, onComplete }) => {
  const [status, setStatus] = useState('pending');

  const correctCard = { count: number, id: 'correct' };
  const wrongCard1 = { count: number + 1, id: 'wrong1' };
  const wrongCard2 = { count: Math.max(1, number - 1), id: 'wrong2' };

  const options = [correctCard, wrongCard1, wrongCard2].sort(() => Math.random() - 0.5);

  const handleSelection = (cardId) => {
    const isCorrect = cardId === 'correct';
    setStatus(isCorrect ? 'correct' : 'incorrect');
    announceResult(isCorrect);
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which card has exactly <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{number}</Text> shapes?
      </Text>
      <Text style={lessonStyles.hintTextSmall}>Scroll inside a card to count all its shapes.</Text>
      <ScrollView contentContainerStyle={lessonStyles.countingGrid} horizontal={true}>
        {options.map((card, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.countCard,
              status === 'correct' && card.id === 'correct' && lessonStyles.cardCorrect,
              status === 'incorrect' && card.id !== 'correct' && lessonStyles.cardIncorrect,
            ]}
            onPress={() => handleSelection(card.id)}
            disabled={status !== 'pending'}
          >
            <ScrollView
              style={lessonStyles.countCardScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator
            >
              <CountCardShapes count={card.count} />
            </ScrollView>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>You counted perfectly!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Keep practicing!</Text>}
    </View>
  );
};

// Step 6: Math Assessment (Addresses Requirement #6)
const MathGameAssessment = ({ number, onComplete }) => {
  const [status, setStatus] = useState('pending');

  // Generate math options that result in 'number'
  const generateOptions = () => {
    // Correct option: Simple addition
    const num1 = Math.floor(number / 2);
    const num2 = number - num1;
    const correct = { equation: `${num1} + ${num2}`, isCorrect: true };

    // Distractor 1: Sum is off by 1
    const distractor1 = { equation: `${num1} + ${num2 + 1}`, isCorrect: false };

    // Distractor 2: Subtraction or different numbers
    const distractor2 = { equation: `${number + 2} - 2`, isCorrect: false };

    return [correct, distractor1, distractor2].sort(() => Math.random() - 0.5);
  };

  const options = generateOptions();

  const handleSelection = (isCorrect) => {
    setStatus(isCorrect ? 'correct' : 'incorrect');
    announceResult(isCorrect);
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Select the card that adds up to <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{number}</Text>:
      </Text>

      <View style={lessonStyles.mathGrid}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.mathCard,
              status === 'correct' && option.isCorrect && lessonStyles.cardCorrect,
              status === 'incorrect' && !option.isCorrect && lessonStyles.cardIncorrect,
            ]}
            onPress={() => handleSelection(option.isCorrect)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.mathCardText}>{option.equation}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Math Whiz!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Keep trying!</Text>}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// Main Screen Component
// ------------------------------------------------------------------------------------------------

export default function NumbersLessonScreen({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(4); // Start at an easier number for demonstration
  const [isModalVisible, setIsModalVisible] = useState(false);

  const steps = ['learn', 'identify', 'spell', 'quiz', 'count', 'math'];
  const [step, setStep] = useState(0);

  // State to track assessment results for each step: {0: true, 1: false, ...}
  const [lessonProgress, setLessonProgress] = useState({});
  // Bumped to force the current step's assessment component to remount -
  // the only reliable way to reset its internal state (selected options,
  // shuffled distractors, etc.) when the user taps "try again".
  const [retryKey, setRetryKey] = useState(0);

  const currentStep = steps[step];
  const isCurrentStepCorrect = lessonProgress[step] === true;

  const handleStepCompletion = useCallback((isCorrect) => {
    setLessonProgress(prev => ({ ...prev, [step]: isCorrect }));
    if (isCorrect) {
        // Automatically move to the next step after a short delay on success
        setTimeout(() => {
            if (step < steps.length - 1) {
                setStep(step + 1);
            }
        }, 1500);
    }
  }, [step, steps.length]);

  const retryCurrentStep = useCallback(() => {
    setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    setRetryKey(k => k + 1);
  }, [step]);

  const resetLesson = (newNumber) => {
      setCurrent(newNumber);
      setStep(0);
      setLessonProgress({});
      setIsModalVisible(false);
  }

  // Effect to reset completion status when the step changes or number changes
  useEffect(() => {
    // If we move back or forward, ensure the current step assessment is 'pending'
    if (lessonProgress[step] !== undefined) {
        setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    }
  }, [step, current]);

  // Persist progress once every step for this number has been passed.
  useEffect(() => {
    if (lessonProgress[steps.length - 1] === true) {
      progressService.recordSubjectItemComplete('numbers', String(current));
    }
  }, [lessonProgress, current]);

  const renderCurrentLesson = () => {
    // Components that involve assessment receive the onComplete callback
    switch (currentStep) {
      case 'learn':
        return <LearnNumber number={current} />;
      case 'identify':
        return <IdentifyNumberGame number={current} onComplete={handleStepCompletion} />;
      case 'spell':
        return <SpellNumberAssessment number={current} onComplete={handleStepCompletion} />;
      case 'quiz':
        return <QuizGame number={current} onComplete={handleStepCompletion} />;
      case 'count':
        return <CountingGameAssessment number={current} onComplete={handleStepCompletion} />;
      case 'math':
        return <MathGameAssessment number={current} onComplete={handleStepCompletion} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Number Selector Modal */}
      <NumberSelectorModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSelect={resetLesson} // Use resetLesson to set number and reset progress
      />

      {/* Header (Safe Area Compliant) */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Number {current} Lesson</Text>

        <TouchableOpacity style={styles.numberSelectButton} onPress={() => setIsModalVisible(true)}>
          <Text style={styles.numberSelectText}>Change</Text>
        </TouchableOpacity>
      </View>

      {/* Step Progress & Status */}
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
        <Animated.View key={`${currentStep}-${retryKey}`} style={styles.card}>
          {renderCurrentLesson()}
        </Animated.View>

        {/* Assessment Status Badge */}
        {lessonProgress[step] !== undefined && (
            lessonProgress[step] ? (
              <View style={[styles.assessmentBadge, styles.badgeSuccess]}>
                  <Ionicons name="checkmark-circle" size={24} color={colors.card} />
                  <Text style={styles.assessmentText}>Assessment Passed!</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.assessmentBadge, styles.badgeFailure]}
                onPress={retryCurrentStep}
                activeOpacity={0.7}
              >
                  <Ionicons name="close-circle" size={24} color={colors.card} />
                  <Text style={styles.assessmentText}>Try Again! (tap to retry)</Text>
              </TouchableOpacity>
            )
        )}
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.navRow}>
        <TouchableOpacity
            style={[styles.navBtn, { opacity: step > 0 ? 1 : 0.5, backgroundColor: colors.info }]}
            onPress={() => setStep(step > 0 ? step - 1 : 0)}
            disabled={step === 0}
        >
          <Text style={styles.navBtnText}>
            <Ionicons name="chevron-back-outline" size={18} color="#fff" /> Back
          </Text>
        </TouchableOpacity>

        {/* Next button only enabled if current step is NOT an assessment, OR if assessment is passed */}
        <TouchableOpacity
          style={[styles.navBtn, { backgroundColor: colors.secondary, opacity: step < steps.length - 1 ? 1 : 0.5 }]}
          onPress={() => setStep(step < steps.length - 1 ? step + 1 : step)}
          disabled={step === steps.length - 1}
        >
          <Text style={styles.navBtnText}>
            Next <Ionicons name="chevron-forward-outline" size={18} color="#fff" />
          </Text>
        </TouchableOpacity>
      </View>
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
  numberSelectButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  numberSelectText: {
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
    minHeight: Dimensions.get('window').height - 250, // Ensures content takes up screen space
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
  }
});

const lessonStyles = StyleSheet.create({
  learnCard: {
    alignItems: 'center',
  },
  mainNumber: {
    fontSize: fontSizes.large * 1.5,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  spellingText: {
    fontSize: fontSizes.heading * 1.2,
    fontWeight: '600',
    color: colors.accent,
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
  speakButtonText: {
    color: colors.card,
    fontSize: fontSizes.body,
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  instructionText: {
    fontSize: fontSizes.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  iconContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.sm,
    borderWidth: 2,
    borderColor: colors.secondary,
    borderRadius: 10,
    width: '100%',
    maxHeight: 200, // Scrollable constraint for many icons
  },
  interactiveCard: {
    alignItems: 'center',
  },
  spellingInput: {
    width: '90%',
    height: 60,
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.body,
    borderWidth: 3,
    borderColor: colors.secondary,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  inputCorrect: {
    borderColor: colors.success,
    backgroundColor: colors.success + '22',
  },
  inputIncorrect: {
    borderColor: colors.danger,
    backgroundColor: colors.danger + '22',
  },
  checkButton: {
    backgroundColor: colors.info,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 15,
    marginTop: spacing.md,
  },
  checkButtonText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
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
  },
  quizRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      width: '90%',
  },
  quizBox: {
      backgroundColor: colors.info,
      padding: spacing.md,
      borderRadius: 15,
      width: 100,
      height: 100,
      justifyContent: 'center',
      alignItems: 'center',
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
  },
  quizBoxCorrect: {
      backgroundColor: colors.success,
  },
  quizBoxIncorrect: {
      backgroundColor: colors.danger,
      opacity: 0.6,
  },
  quizBoxText: {
      fontSize: fontSizes.heading,
      fontWeight: 'bold',
      color: colors.card,
  },
  countingGrid: {
      flexDirection: 'row',
      paddingHorizontal: spacing.xs,
  },
  countCard: {
      width: width * 0.42, // Each card takes about 42% of the screen width
      height: width * 0.55,
      backgroundColor: colors.background,
      borderRadius: 15,
      borderWidth: 3,
      borderColor: colors.accent,
      marginHorizontal: spacing.sm,
      overflow: 'hidden',
      padding: spacing.xs,
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
  },
  countCardScroll: {
      width: '100%',
      flex: 1,
  },
  countCardIconGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      paddingVertical: spacing.xs,
  },
  hintTextSmall: {
      fontSize: fontSizes.body - 4,
      color: colors.text,
      opacity: 0.7,
      marginBottom: spacing.sm,
      textAlign: 'center',
  },
  cardCorrect: {
      borderColor: colors.success,
      backgroundColor: colors.success + '33',
  },
  cardIncorrect: {
      borderColor: colors.danger,
      backgroundColor: colors.danger + '33',
  },
  mathGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
  },
  mathCard: {
    width: '45%',
    backgroundColor: colors.secondary,
    padding: spacing.md,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: spacing.sm,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  mathCardText: {
    fontSize: fontSizes.heading,
    fontWeight: 'bold',
    color: colors.card,
  }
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
  numberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  numberButton: {
    width: width / 6,
    height: width / 6,
    margin: spacing.sm / 2,
    backgroundColor: colors.background,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.info,
  },
  numberText: {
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
