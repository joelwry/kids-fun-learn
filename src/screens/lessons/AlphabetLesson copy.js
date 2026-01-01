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
// Note: Added MaterialCommunityIcons for better object representation
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const { height } = Dimensions.get('window');

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#00BFFF', // Sky Blue for energy and learning
  secondary: '#FF4500', // Orange-Red for highlights
  background: '#F0FFFF', // Azure Background
  card: '#FFFFFF',
  info: '#1E90FF',
  danger: '#FF6347',
  text: '#333333',
  success: '#3CB371',
  accent: '#FFD700', // Gold
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 64 };

// Alphabet Data with improved icons from FontAwesome (FA) and MaterialCommunityIcons (MCI)
const ALPHABET_DATA = [
  { letter: 'A', word: 'Apple', icon: 'apple', iconSet: 'FontAwesome' },
  { letter: 'B', word: 'Bird', icon: 'bird', iconSet: 'MaterialCommunityIcons' },
  { letter: 'C', word: 'Cat', icon: 'cat', iconSet: 'FontAwesome' },
  { letter: 'D', word: 'Dog', word: 'Dog', icon: 'dog', iconSet: 'FontAwesome' },
  { letter: 'E', word: 'Egg', icon: 'egg-easter', iconSet: 'MaterialCommunityIcons' },
  { letter: 'F', word: 'Fish', icon: 'fish', iconSet: 'MaterialCommunityIcons' },
  { letter: 'G', word: 'Grape', icon: 'grape', iconSet: 'MaterialCommunityIcons' },
  { letter: 'H', word: 'House', icon: 'home', iconSet: 'FontAwesome' },
  { letter: 'I', word: 'Ice Cream', icon: 'ice-cream', iconSet: 'FontAwesome' },
  { letter: 'J', word: 'Jet', icon: 'plane-jet', iconSet: 'MaterialCommunityIcons' },
  { letter: 'K', word: 'Kite', icon: 'kite-outline', iconSet: 'MaterialCommunityIcons' },
  { letter: 'L', word: 'Lion', icon: 'lion', iconSet: 'MaterialCommunityIcons' },
  { letter: 'M', word: 'Moon', icon: 'moon', iconSet: 'FontAwesome' },
  { letter: 'N', word: 'Nose', icon: 'nose', iconSet: 'MaterialCommunityIcons' },
  { letter: 'O', word: 'Orange', icon: 'food-apple-outline', iconSet: 'MaterialCommunityIcons' }, // closest for Orange
  { letter: 'P', word: 'Pencil', icon: 'pencil-alt', iconSet: 'FontAwesome' },
  { letter: 'Q', word: 'Queen', icon: 'crown', iconSet: 'MaterialCommunityIcons' },
  { letter: 'R', word: 'Rabbit', icon: 'carrot', iconSet: 'FontAwesome' },
  { letter: 'S', word: 'Sun', icon: 'sun', iconSet: 'FontAwesome' },
  { letter: 'T', word: 'Tree', icon: 'tree', iconSet: 'FontAwesome' },
  { letter: 'U', word: 'Umbrella', icon: 'umbrella', iconSet: 'FontAwesome' },
  { letter: 'V', word: 'Van', icon: 'van-utility', iconSet: 'MaterialCommunityIcons' },
  { letter: 'W', word: 'Water', icon: 'water', iconSet: 'MaterialCommunityIcons' },
  { letter: 'X', word: 'Xylophone', icon: 'xylophone', iconSet: 'MaterialCommunityIcons' },
  { letter: 'Y', word: 'Yacht', icon: 'yacht', iconSet: 'MaterialCommunityIcons' },
  { letter: 'Z', word: 'Zebra', icon: 'zebra', iconSet: 'MaterialCommunityIcons' },
];

const getLetterData = (letter) => ALPHABET_DATA.find(d => d.letter === letter.toUpperCase()) || ALPHABET_DATA[0];
const ALL_LETTERS = ALPHABET_DATA.map(d => d.letter);

// ------------------------------------------------------------------------------------------------
// UTILITY FUNCTIONS (Sound Simulation and Logic)
// ------------------------------------------------------------------------------------------------
const speak = (text) => {
  // In a real RN app, this would use a library like expo-speech for Text-to-Speech.
  console.log(`TTS Engine: Speaking "${text}"`);
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(50);
  }
};

const playSuccessSound = () => {
  // In a real RN app, this would play a short success sound clip.
  console.log('SOUND: Success! 🎉');
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate(200); // Longer vibe for success
  }
};

const playFailureSound = () => {
  // In a real RN app, this would play a short failure/buzz sound clip.
  console.log('SOUND: Failure! ❌');
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Vibration.vibrate([0, 100, 50, 100]); // Patterned vibe for failure
  }
};

// Generates unique random letters for quiz distractors
const generateDistractors = (correctLetter, count = 2) => {
  const pool = ALL_LETTERS.filter(l => l !== correctLetter);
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

// Helper function to render the correct icon set
const IconComponent = ({ name, size, color, iconSet }) => {
    if (iconSet === 'MaterialCommunityIcons') {
        return <MaterialCommunityIcons name={name} size={size} color={color} />;
    }
    return <FontAwesome name={name} size={size} color={color} />;
};

// ------------------------------------------------------------------------------------------------
// Helper Components
// ------------------------------------------------------------------------------------------------

// Letter Selector Modal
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
                onPress={() => { onSelect(letter); onClose(); }}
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
// Lesson Step Components
// ------------------------------------------------------------------------------------------------

// Step 1: Learn Letter
const LearnLetter = ({ letter }) => {
  const data = getLetterData(letter);
  const textToSpeak = `The letter is ${letter}. ${letter} is for ${data.word}.`;
  
  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainLetter}>{letter}</Text>
      <Text style={lessonStyles.mainLetterCase}>{letter.toLowerCase()}</Text>
      
      <TouchableOpacity style={lessonStyles.speakButton} onPress={() => speak(textToSpeak)} activeOpacity={0.7}>
        <Ionicons name="volume-high-outline" size={32} color={colors.card} />
        <Text style={lessonStyles.speakButtonText}>Hear Letter & Word</Text>
      </TouchableOpacity>
      
      <View style={lessonStyles.wordContainer}>
        <IconComponent name={data.icon} size={60} color={colors.secondary} iconSet={data.iconSet} />
        <Text style={lessonStyles.wordText}>{data.word.toUpperCase()}</Text>
      </View>
    </View>
  );
};

// Step 2: Trace Letter (Simulated Canvas Tracing)
const TraceLetterCanvas = ({ letter, onComplete }) => {
  const [tracingProgress, setTracingProgress] = useState(0); // 0 to 100
  const [isDone, setIsDone] = useState(false);

  // Animated width for the progress bar
  const progressWidth = useSharedValue(0);
  const animatedProgressStyle = useAnimatedStyle(() => {
    return {
      width: progressWidth.value,
    };
  });

  // Start/continue tracing simulation
  const handleTouch = useCallback(() => {
    if (isDone) return;
    
    // Increment progress on touch/drag simulation
    const newProgress = Math.min(tracingProgress + 15, 100); 
    setTracingProgress(newProgress);
    
    // Animate the progress bar fill
    progressWidth.value = withTiming(`${newProgress}%`, { duration: 150 });
    
    if (newProgress >= 100) {
      setIsDone(true);
      playSuccessSound();
      onComplete(true);
    } else {
      speak("Keep tracing!");
    }
  }, [tracingProgress, isDone, onComplete, progressWidth]);

  const reset = () => {
    setTracingProgress(0);
    progressWidth.value = withTiming('0%', { duration: 300 });
    setIsDone(false);
  };

  useEffect(() => {
    reset();
  }, [letter]); // Reset when the letter changes

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>Trace the letter **{letter}** by dragging your finger in the area below:</Text>
      
      <TouchableOpacity 
        style={lessonStyles.tracingArea} 
        onPress={handleTouch} // Use onPress for simple touch simulation
        disabled={isDone}
        activeOpacity={1}
      >
        <Text style={lessonStyles.traceNumberOverlay}>{letter}</Text>
        {isDone && (
            <Ionicons name="sparkles" size={80} color={colors.success} style={{position: 'absolute'}} />
        )}
      </TouchableOpacity>
      
      {/* Visual Progress Bar */}
      <View style={styles.progressBar}>
        <Animated.View style={[styles.progressBarFill, animatedProgressStyle]} />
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

// Step 3: Identify Letter (Recognition)
const IdentifyLetterGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const distractors = generateDistractors(letter, 2);
  const options = [letter, ...distractors].sort(() => Math.random() - 0.5);

  const handleSelection = (selectedLetter) => {
    const isCorrect = selectedLetter === letter;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    
    if (isCorrect) {
      playSuccessSound();
    } else {
      playFailureSound();
    }
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which letter is <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{letter}</Text>?
      </Text>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              status !== 'pending' && option === letter && lessonStyles.quizBoxCorrect,
              status === 'incorrect' && option !== letter && lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>That's the one!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Try again!</Text>}
    </View>
  );
};

// Step 4: Phonics Game (Sound Recognition)
const PhonicsGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const correctData = getLetterData(letter);
  const distractors = generateDistractors(letter, 2).map(l => getLetterData(l));
  const options = [correctData, ...distractors].sort(() => Math.random() - 0.5);

  const handleSelection = (selectedWord) => {
    const isCorrect = selectedWord === correctData.word;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    
    if (isCorrect) {
      playSuccessSound();
    } else {
      playFailureSound();
    }
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Which picture starts with the sound of <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{letter}</Text>?
      </Text>
      <TouchableOpacity style={lessonStyles.speakButtonSmall} onPress={() => speak(`Say the sound for ${letter}`)}>
        <Ionicons name="volume-high-outline" size={24} color={colors.card} />
      </TouchableOpacity>
      
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.phonicsCard,
              status !== 'pending' && option.word === correctData.word && lessonStyles.cardCorrect,
              status === 'incorrect' && option.word !== correctData.word && lessonStyles.cardIncorrect,
            ]}
            onPress={() => handleSelection(option.word)}
            disabled={status !== 'pending'}
          >
            <IconComponent name={option.icon} size={40} color={colors.text} iconSet={option.iconSet} />
            <Text style={lessonStyles.phonicsWordText}>{option.word.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Perfect Phonics!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Listen closely and try again!</Text>}
    </View>
  );
};

// Step 5: Match Case Game (A to a)
const MatchCaseGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const lowerCase = letter.toLowerCase();
  const correctOption = lowerCase;
  const distractors = generateDistractors(letter, 2).map(l => l.toLowerCase());
  const options = [correctOption, ...distractors].sort(() => Math.random() - 0.5);

  const handleSelection = (selectedCase) => {
    const isCorrect = selectedCase === correctOption;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    
    if (isCorrect) {
      playSuccessSound();
    } else {
      playFailureSound();
    }
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        Match the Uppercase <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{letter}</Text> to its Lowercase:
      </Text>
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              lessonStyles.lowerCaseQuizBox,
              status !== 'pending' && option === correctOption && lessonStyles.quizBoxCorrect,
              status === 'incorrect' && option !== correctOption && lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Case Closed! Great match!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Upper and Lower case look different!</Text>}
    </View>
  );
};

// Step 6: Sequence Game (A, _, C)
const SequenceGame = ({ letter, onComplete }) => {
  const [status, setStatus] = useState('pending');
  const currentIndex = ALL_LETTERS.indexOf(letter);
  const correctLetter = ALL_LETTERS[currentIndex + 1];
  
  // If 'Z', the game is different (what comes BEFORE Z). Let's keep it simple: if it's Z, we're done.
  if (!correctLetter) {
     return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>You have mastered the entire alphabet!</Text>
            <Ionicons name="star" size={60} color={colors.secondary} style={{marginTop: spacing.lg}} />
        </View>
     );
  }

  // Generate options: Correct, and two distractors
  const distractors = generateDistractors(correctLetter, 2);
  const options = [correctLetter, ...distractors].sort(() => Math.random() - 0.5);

  const handleSelection = (selectedLetter) => {
    const isCorrect = selectedLetter === correctLetter;
    setStatus(isCorrect ? 'correct' : 'incorrect');
    
    if (isCorrect) {
      playSuccessSound();
    } else {
      playFailureSound();
    }
    onComplete(isCorrect);
  };

  return (
    <View style={lessonStyles.interactiveCard}>
      <Text style={lessonStyles.instructionText}>
        What letter comes <Text style={{ color: colors.secondary, fontWeight: 'bold' }}>AFTER</Text> the letter **{letter}**?
      </Text>
      <View style={lessonStyles.sequenceRow}>
        <Text style={lessonStyles.sequenceLetter}>{letter}</Text>
        <Ionicons name="arrow-forward" size={32} color={colors.info} style={{ marginHorizontal: spacing.md }} />
        <View style={lessonStyles.sequenceEmptyBox} />
      </View>
      
      <View style={lessonStyles.quizRow}>
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[
              lessonStyles.letterQuizBox,
              status !== 'pending' && option === correctLetter && lessonStyles.quizBoxCorrect,
              status === 'incorrect' && option !== correctLetter && lessonStyles.quizBoxIncorrect,
            ]}
            onPress={() => handleSelection(option)}
            disabled={status !== 'pending'}
          >
            <Text style={lessonStyles.letterQuizText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Next in line!</Text>}
      {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Check the alphabet line!</Text>}
    </View>
  );
};

// ------------------------------------------------------------------------------------------------
// Main Screen Component
// ------------------------------------------------------------------------------------------------
export default function AlphabetLessonScreen({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  const [currentLetter, setCurrentLetter] = useState('A');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const steps = ['learn', 'trace', 'identify', 'phonics', 'match', 'sequence'];
  const [step, setStep] = useState(0);
  const [lessonProgress, setLessonProgress] = useState({}); // {0: true, 1: false, ...}
  
  const currentStep = steps[step];
  const isCurrentStepAssessment = ['trace', 'identify', 'phonics', 'match', 'sequence'].includes(currentStep);
  const isCurrentStepCorrect = lessonProgress[step] === true;

  const handleNextLesson = useCallback(() => {
    const currentIndex = ALL_LETTERS.indexOf(currentLetter);
    const nextIndex = currentIndex + 1;
    
    if (nextIndex < ALL_LETTERS.length) {
      // 1) Go to the next letter, start from step 1
      const nextLetter = ALL_LETTERS[nextIndex];
      setCurrentLetter(nextLetter);
      setStep(0);
      setLessonProgress({});
      speak(`Starting lesson for letter ${nextLetter}.`);
    } else {
      // 2) Last letter complete: navigate back to the main lesson screen
      speak("Congratulations! You finished the entire alphabet lesson!");
      navigation.goBack(); // Simulates returning to the main menu
    }
  }, [currentLetter, navigation]);

  const handleStepCompletion = useCallback((isCorrect) => {
    setLessonProgress(prev => ({ ...prev, [step]: isCorrect }));
    
    if (isCorrect) {
      // Logic for automatic progression after success
      setTimeout(() => {
        if (step < steps.length - 1) {
          // Move to the next step
          setStep(step + 1);
        } else if (currentStep === 'sequence') {
          // Last step of the lesson completed
          handleNextLesson();
        }
      }, 1500);
    }
  }, [step, steps.length, currentStep, handleNextLesson]);

  const resetLesson = (newLetter) => {
    setCurrentLetter(newLetter);
    setStep(0);
    setLessonProgress({});
    setIsModalVisible(false);
  }

  // Ensure assessment status is reset when the letter or step manually changes
  useEffect(() => {
    setLessonProgress({});
    // No need to reset step 0 on letter change if step is > 0, but resetting everything is simpler/safer
  }, [currentLetter, step]);

  const renderCurrentLesson = () => {
    switch (currentStep) {
      case 'learn': return <LearnLetter letter={currentLetter} />;
      case 'trace': return <TraceLetterCanvas letter={currentLetter} onComplete={handleStepCompletion} />;
      case 'identify': return <IdentifyLetterGame letter={currentLetter} onComplete={handleStepCompletion} />;
      case 'phonics': return <PhonicsGame letter={currentLetter} onComplete={handleStepCompletion} />;
      case 'match': return <MatchCaseGame letter={currentLetter} onComplete={handleStepCompletion} />;
      case 'sequence': return <SequenceGame letter={currentLetter} onComplete={handleStepCompletion} />;
      default: return null;
    }
  };
  
  // Custom navigation logic for the buttons
  const isNextEnabled = step < steps.length - 1 && isCurrentStepCorrect;
  const isFinalStepComplete = currentStep === 'sequence' && isCurrentStepCorrect;

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Letter Selector Modal */}
      <LetterSelectorModal isVisible={isModalVisible} onClose={() => setIsModalVisible(false)} onSelect={resetLesson} />
      
      {/* Header (Safe Area Compliant) */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Letter {currentLetter} Lesson</Text>
        <TouchableOpacity style={styles.letterSelectButton} onPress={() => setIsModalVisible(true)}>
          <Text style={styles.letterSelectText}>Change</Text>
        </TouchableOpacity>
      </View>
      
      {/* Step Progress & Status */}
      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>
          Step {step + 1} of {steps.length}: {currentStep.toUpperCase()}
        </Text>
        <View style={styles.progressBar}>
          <View style={[
            styles.progressBarFill,
            { width: `${((step + 1) / steps.length) * 100}%` },
          ]} />
        </View>
      </View>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View key={currentStep + currentLetter} style={styles.card}> 
          {/* Key changed to force re-render on letter change */}
          {renderCurrentLesson()}
        </Animated.View>
        
        {/* Assessment Status Badge */}
        {isCurrentStepAssessment && lessonProgress[step] !== undefined && (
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
        
        {/* Next/Finish Button */}
        <TouchableOpacity
          style={[
            styles.navBtn,
            { 
              backgroundColor: isFinalStepComplete ? colors.success : colors.secondary,
              opacity: isNextEnabled || isFinalStepComplete || !isCurrentStepAssessment ? 1 : 0.5
            }
          ]}
          // If sequence step is complete, handle next lesson logic, otherwise go to next step
          onPress={isFinalStepComplete ? handleNextLesson : () => setStep(step + 1)}
          disabled={!isNextEnabled && !isFinalStepComplete && isCurrentStepAssessment}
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
  }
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
    alignSelf: 'center', // Added to center small button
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
  },
  traceNumberOverlay: {
    fontSize: fontSizes.large * 3, // Made much larger to act as a tracing guide
    color: colors.primary + '33', // Light blue for tracing guide
    fontWeight: '900',
    position: 'absolute',
  },
  dot: { // Removed dot logic, but keeping style placeholders just in case
    position: 'absolute',
    width: 35,
    height: 35,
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
  hintText: { // Added hint text style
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
    justifyContent: 'space-around', // Use space-around for even spacing
    width: '100%',
    marginTop: spacing.md,
  },
  letterQuizBox: {
    backgroundColor: colors.accent,
    padding: spacing.md,
    borderRadius: 15,
    width: width * 0.25, // Adjusted for responsiveness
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
    opacity: 0.7, // Reduced opacity instead of 0.5 for better visibility
  },
  letterQuizText: {
    fontSize: 48, // Increased size for better visual presence
    fontWeight: 'bold',
    color: colors.card,
    textAlign: "center",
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
