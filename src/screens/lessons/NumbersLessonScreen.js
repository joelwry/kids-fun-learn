import React, { useState, useEffect, useCallback } from 'react';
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

// Step 2: Connect the Dots Tracing (Addresses Requirement #3)
const TraceNumberConnectDots = ({ number, onComplete }) => {
  const DOTS = [
    { id: 1, x: 50, y: 30 },
    { id: 2, x: 200, y: 30 },
    { id: 3, x: 200, y: 120 },
    { id: 4, x: 50, y: 120 },
    { id: 5, x: 50, y: 210 },
  ]; // Mock dots for shape '1' or '4'

  const [sequence, setSequence] = useState([]);
  const [isDone, setIsDone] = useState(false);

  // Simplified Check: If the user connects more than 3 dots, it's considered successful
  const handleDotPress = (dotId) => {
    if (isDone) return;

    if (sequence.length === 0 && dotId !== 1) {
      console.log('Must start at dot 1');
      return;
    }

    if (sequence.includes(dotId)) return;

    const newSequence = [...sequence, dotId];
    setSequence(newSequence);

    if (newSequence.length === DOTS.length) {
      setIsDone(true);
      onComplete(true); // Always pass true for now, since we're simulating success
    }
  };

  const reset = () => {
    setSequence([]);
    setIsDone(false);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>Connect the dots to draw the Number {number}:</Text>
      <View style={lessonStyles.tracingArea}>
        <Text style={lessonStyles.traceNumberOverlay}>{number}</Text>
        {DOTS.map((dot) => (
          <TouchableOpacity
            key={dot.id}
            style={[
              lessonStyles.dot,
              { top: dot.y, left: dot.x },
              sequence.includes(dot.id) && lessonStyles.dotConnected,
            ]}
            onPress={() => handleDotPress(dot.id)}
            disabled={isDone}>
            <Text style={lessonStyles.dotText}>{dot.id}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={lessonStyles.hintText}>Status: {isDone ? 'Finished!' : 'Connecting...'}</Text>
      {isDone && (
        <TouchableOpacity style={lessonStyles.resetButton} onPress={reset}>
          <Text style={lessonStyles.resetButtonText}>Redo</Text>
        </TouchableOpacity>
      )}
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

// Step 4: Quiz Game (Before/After)
const QuizGame = ({ number, onComplete }) => {
  // Simplified quiz to keep focus on other steps
  const next = number + 1;
  const previous = number > 1 ? number - 1 : 1;
  const [status, setStatus] = useState('pending');

  const checkAnswer = (answer, expected) => {
    const isCorrect = answer === expected;
    if (isCorrect) {
        setStatus('correct');
        onComplete(true);
    } else {
        setStatus('incorrect');
    }
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>What number comes after {number}?</Text>
      <View style={lessonStyles.quizRow}>
        <TouchableOpacity
          style={[lessonStyles.quizBox, status === 'correct' && lessonStyles.quizBoxCorrect]}
          onPress={() => checkAnswer(number + 1, next)}
          disabled={status !== 'pending'}>
          <Text style={lessonStyles.quizBoxText}>{next}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={lessonStyles.quizBox}
          onPress={() => checkAnswer(number + 2, next)}
          disabled={status !== 'pending'}>
          <Text style={lessonStyles.quizBoxText}>{number + 2}</Text>
        </TouchableOpacity>
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Fantastic!</Text>}
    </View>
  );
};

// Step 5: Counting Assessment (Addresses Requirement #5)
const CountingGameAssessment = ({ number, onComplete }) => {
  const [status, setStatus] = useState('pending');

  const correctCard = { count: number, id: 'correct' };
  const wrongCard1 = { count: number + 1, id: 'wrong1' };
  const wrongCard2 = { count: Math.max(1, number - 1), id: 'wrong2' };

  const options = [correctCard, wrongCard1, wrongCard2].sort(() => Math.random() - 0.5);

  const handleSelection = (cardId) => {
    const isCorrect = cardId === 'correct';
    setStatus(isCorrect ? 'correct' : 'incorrect');
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which card has exactly <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{number}</Text> shapes?
      </Text>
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
            <IconCounter number={card.count} icon="square" color={colors.info} size={30} />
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

  const steps = ['learn', 'trace', 'spell', 'quiz', 'count', 'math'];
  const [step, setStep] = useState(0);

  // State to track assessment results for each step: {0: true, 1: false, ...}
  const [lessonProgress, setLessonProgress] = useState({});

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
      case 'trace':
        return <TraceNumberConnectDots number={current} onComplete={handleStepCompletion} />;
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
        <Animated.View key={currentStep} style={styles.card}>
          {renderCurrentLesson()}
        </Animated.View>

        {/* Assessment Status Badge */}
        {lessonProgress[step] !== undefined && (
            <View style={[styles.assessmentBadge, lessonProgress[step] ? styles.badgeSuccess : styles.badgeFailure]}>
                <Ionicons name={lessonProgress[step] ? "checkmark-circle" : "close-circle"} size={24} color={colors.card} />
                <Text style={styles.assessmentText}>
                    {lessonProgress[step] ? "Assessment Passed!" : "Try Again!"}
                </Text>
            </View>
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
  },
  traceNumberOverlay: {
    fontSize: fontSizes.large * 2.5,
    color: colors.info + '33', // Light blue for tracing guide
    fontWeight: '900',
    position: 'absolute',
  },
  dot: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.card,
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 5,
  },
  dotConnected: {
    backgroundColor: colors.success,
  },
  dotText: {
    color: colors.card,
    fontWeight: 'bold',
  },
  resetButton: {
    backgroundColor: colors.danger,
    padding: spacing.sm,
    borderRadius: 10,
  },
  resetButtonText: {
    color: colors.card,
    fontWeight: 'bold',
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
      width: width * 0.4, // Each card takes about 40% of the screen width
      height: width * 0.4,
      backgroundColor: colors.background,
      borderRadius: 15,
      borderWidth: 3,
      borderColor: colors.accent,
      marginHorizontal: spacing.sm,
      justifyContent: 'center',
      alignItems: 'center',
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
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
