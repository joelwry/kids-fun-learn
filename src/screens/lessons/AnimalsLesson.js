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
import Animated from 'react-native-reanimated';
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');
const ANIMAL_ICON_SIZE = width * 0.4;

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA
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
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 64 };

// Core Animal Data
const ANIMAL_DATA = [
    {
        name: 'Lion',
        emoji: '🦁',
        color: '#FF8C00', // DarkOrange
        feature: 'Roams the Savanna',
        sound: 'Roar!',
    },
    {
        name: 'Sheep',
        emoji: '🐑',
        color: '#A9A9A9', // DarkGray
        feature: 'Provides Warm Wool',
        sound: 'Baa!',
    },
    {
        name: 'Elephant',
        emoji: '🐘',
        color: '#4682B4', // SteelBlue
        feature: 'Has a Long Trunk',
        sound: 'Trumpet!',
    },
    {
        name: 'Cow',
        emoji: '🐄',
        color: '#8B4513', // SaddleBrown
        feature: 'Gives us Milk',
        sound: 'Moo!',
    },
    {
        name: 'Bird',
        emoji: '🐦',
        color: '#3CB371', // MediumSeaGreen
        feature: 'Builds a Nest',
        sound: 'Chirp!',
    },
    {
        name: 'Fish',
        emoji: '🐟',
        color: '#1E90FF', // DodgerBlue
        feature: 'Lives in the Water',
        sound: 'Glub Glub!', // Simulated subtle sound
    },
];

const getAnimalData = (name) => ANIMAL_DATA.find(d => d.name === name) || ANIMAL_DATA[0];
const ALL_ANIMAL_NAMES = ANIMAL_DATA.map(d => d.name);

// ------------------------------------------------------------------------------------------------
// UTILITY FUNCTIONS
// ------------------------------------------------------------------------------------------------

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

// Generates unique random animal names for quiz distractors
const generateDistractors = (correctAnimalName, count = 2) => {
    const pool = ALL_ANIMAL_NAMES.filter(l => l !== correctAnimalName);
    const distractors = [];
    while (distractors.length < count && pool.length > 0) {
        const randomIndex = Math.floor(Math.random() * pool.length);
        const randomName = pool.splice(randomIndex, 1)[0]; // Remove from pool to prevent duplicates
        distractors.push(randomName);
    }
    return distractors;
};

// ------------------------------------------------------------------------------------------------
// ANIMAL RENDERER COMPONENT
// ------------------------------------------------------------------------------------------------
// Vector icon sets are missing several of these animals entirely (no "lion"
// in any bundled icon font here, and MaterialCommunityIcons/FontAwesome5
// disagree on which of the rest exist), so icon names silently render
// nothing. Emoji are universally available on-device and avoid that failure
// mode - the same approach alphabetData.js already uses for letters.
const AnimalRenderer = ({ animalName, size = ANIMAL_ICON_SIZE, color }) => {
    const data = getAnimalData(animalName);

    return (
        <View style={{ justifyContent: 'center', alignItems: 'center', width: size, height: size }}>
            <Text style={{ fontSize: size * 0.75, textAlign: 'center' }}>{data.emoji}</Text>
        </View>
    );
};

// ------------------------------------------------------------------------------------------------
// Helper Components (Animal Selector Modal)
// ------------------------------------------------------------------------------------------------

const AnimalSelectorModal = ({ isVisible, onClose, onSelect }) => {
  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <Text style={modalStyles.modalTitle}>Choose an Animal</Text>
          <ScrollView contentContainerStyle={modalStyles.animalGrid}>
            {ANIMAL_DATA.map((animal) => (
              <TouchableOpacity
                key={animal.name}
                style={[modalStyles.animalButton, { borderColor: animal.color }]}
                onPress={() => {
                  onSelect(animal.name);
                  onClose();
                }}>
                <AnimalRenderer animalName={animal.name} color={animal.color} size={40} />
                <Text style={modalStyles.animalText}>{animal.name.toUpperCase()}</Text>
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

// Step 1: Learn Animal (Name and Sound)
const LearnAnimal = ({ animalName, onComplete }) => {
  const data = getAnimalData(animalName);
  const nameToSpeak = `This is a ${data.name}.`;
  const soundToSpeak = `The sound of a ${data.name} is: ${data.sound}.`;

  useEffect(() => {
    // Automatically complete this step after a few seconds of learning
    const timer = setTimeout(() => {
        onComplete(true);
    }, 4000); // 4 seconds for reading/observing
    return () => clearTimeout(timer);
  }, [animalName, onComplete]);

  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainAnimalName}>{data.name.toUpperCase()}</Text>

      <View style={lessonStyles.animalContainer}>
        <AnimalRenderer animalName={data.name} color={data.color} />
      </View>

      <View style={lessonStyles.buttonRow}>
        <TouchableOpacity
            style={[lessonStyles.speakButton, { backgroundColor: colors.info }]}
            onPress={() => speak(nameToSpeak)}
            activeOpacity={0.7}>
            <Ionicons name="text" size={32} color={colors.card} />
            <Text style={lessonStyles.speakButtonText}>Hear Name</Text>
        </TouchableOpacity>

        <TouchableOpacity
            style={[lessonStyles.speakButton, { backgroundColor: colors.accent }]}
            onPress={() => speak(soundToSpeak)}
            activeOpacity={0.7}>
            <Ionicons name="volume-high" size={32} color={colors.card} />
            <Text style={lessonStyles.speakButtonText}>Hear Sound</Text>
        </TouchableOpacity>
      </View>
      <Text style={lessonStyles.instructionTextSmall}>
        We are learning about the **{data.feature}**!
      </Text>
    </View>
  );
};

// Step 2: Identify Animal (Visual Recognition)
const IdentifyAnimalGame = ({ animalName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getAnimalData(animalName);

    const distractorNames = generateDistractors(animalName, 3);
    const options = [correctData, ...distractorNames.map(name => getAnimalData(name))].sort(() => Math.random() - 0.5);

    const handleSelection = (selectedName) => {
        const isCorrect = selectedName === correctData.name;
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which animal is the <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{animalName}</Text>?
            </Text>
            <View style={lessonStyles.animalQuizGrid}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.animalQuizBox,
                            status !== 'pending' && option.name === animalName && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && option.name !== animalName && lessonStyles.quizBoxIncorrectOutline,
                            { borderColor: option.color }
                        ]}
                        onPress={() => handleSelection(option.name)}
                        disabled={status !== 'pending'}
                    >
                        <AnimalRenderer animalName={option.name} color={option.color} size={width * 0.2} />
                        <Text style={[lessonStyles.quizWordText, {color: option.color}]}>{option.name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>That's the one! Excellent!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Try again! Look closely at the animal's shape!</Text>}
        </View>
    );
};


// Step 3: Match Feature (Contextual Association)
const MatchFeatureGame = ({ animalName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getAnimalData(animalName);

    const distractorData = generateDistractors(animalName, 2).map(name => getAnimalData(name));

    const options = [
        { name: correctData.name, feature: correctData.feature, isCorrect: true },
        ...distractorData.map(d => ({ name: d.name, feature: d.feature, isCorrect: false }))
    ].sort(() => Math.random() - 0.5);

    // Pick a random feature from the correct animal to use as the prompt text
    const promptText = correctData.feature;

    const handleSelection = (isCorrect) => {
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which animal **{promptText}**?
            </Text>

            <View style={lessonStyles.featureMatchGrid}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.matchFeatureCard,
                            status !== 'pending' && option.isCorrect && lessonStyles.cardCorrect,
                            status === 'incorrect' && !option.isCorrect && lessonStyles.cardIncorrect,
                        ]}
                        onPress={() => handleSelection(option.isCorrect)}
                        disabled={status !== 'pending'}
                    >
                        <AnimalRenderer animalName={option.name} size={40} color={option.color || colors.text} />
                        <Text style={lessonStyles.quizWordText}>{option.name.toUpperCase()}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>You know your animal facts!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Think about what makes each animal special!</Text>}
        </View>
    );
};

// Step 4: Animal Sound Game (Auditory Recognition)
const AnimalSoundGame = ({ animalName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getAnimalData(animalName);

    const distractorNames = generateDistractors(animalName, 3);
    const options = [correctData, ...distractorNames.map(name => getAnimalData(name))].sort(() => Math.random() - 0.5);

    const handleSoundPlay = () => {
        setStatus('playing');
        speak(`What animal makes this sound? ${correctData.sound}`);
        setTimeout(() => setStatus('pending'), 1000); // Allow selection after sound plays
    };

    const handleSelection = (selectedName) => {
        const isCorrect = selectedName === correctData.name;
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Listen to the sound and choose the animal!
            </Text>

            <TouchableOpacity
                style={lessonStyles.playButton}
                onPress={handleSoundPlay}
                disabled={status === 'playing'}
            >
                <Ionicons name="ear" size={48} color={colors.card} />
                <Text style={lessonStyles.playButtonText}>Play Sound</Text>
            </TouchableOpacity>

            <View style={lessonStyles.soundQuizGrid}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.soundQuizBox,
                            { borderColor: option.color },
                            status !== 'pending' && option.name === animalName && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && option.name !== animalName && lessonStyles.quizBoxIncorrectOutline,
                        ]}
                        onPress={() => handleSelection(option.name)}
                        disabled={status === 'playing' || status === 'correct' || status === 'incorrect'}
                    >
                        <Text style={[lessonStyles.quizWordText, {color: colors.text}]}>{option.name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Amazing! You have great ears!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>That's not quite right. Try listening again!</Text>}
        </View>
    );
};


// ------------------------------------------------------------------------------------------------
// Main Screen Component
// ------------------------------------------------------------------------------------------------

export default function AnimalsLessonScreen({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  const [currentAnimal, setCurrentAnimal] = useState('Lion');
  const [isModalVisible, setIsModalVisible] = useState(false);

  // The steps for the Animals lesson
  const steps = ['learn', 'identify', 'match_feature', 'sound_game'];
  const [step, setStep] = useState(0);

  // State to track assessment results for each step: {0: true, 1: true, 2: false}
  const [lessonProgress, setLessonProgress] = useState({});
  // Bumped to force the current step's assessment component to remount -
  // the only reliable way to reset its internal state when the user taps
  // "try again".
  const [retryKey, setRetryKey] = useState(0);

  const currentStep = steps[step];

  const handleStepCompletion = useCallback((isCorrect) => {
    // Basic completion: any correct answer moves forward after delay
    if (isCorrect) {
        setLessonProgress(prev => ({ ...prev, [step]: true }));

        setTimeout(() => {
            if (step < steps.length - 1) {
                setStep(step + 1);
            }
        }, 1500);
    } else {
         // Mark the step as failed (for badge display) but allow retries
        setLessonProgress(prev => ({ ...prev, [step]: false }));
    }
  }, [step, steps.length]);

  const retryCurrentStep = useCallback(() => {
    setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    setRetryKey(k => k + 1);
  }, [step]);

  const resetLesson = (newAnimal) => {
      setCurrentAnimal(newAnimal);
      setStep(0);
      setLessonProgress({});
      setIsModalVisible(false);
  }

  // Effect to reset completion status when the step changes or animal changes
  useEffect(() => {
    // Clear the specific step's success/fail state when moving to it
    setLessonProgress(prev => {
        const newState = { ...prev };
        delete newState[step];
        return newState;
    });
  }, [step, currentAnimal]);

  // Persist progress once every step for this animal has been passed.
  useEffect(() => {
    if (lessonProgress[steps.length - 1] === true) {
      progressService.recordSubjectItemComplete('animal', currentAnimal);
    }
  }, [lessonProgress, currentAnimal]);

  // Determine if the current step is completed
  const isStepCompleted = lessonProgress[step] === true;

  const renderCurrentLesson = () => {
    // The LearnAnimal step automatically completes via a timer, so it doesn't need isCorrect check
    const stepCompletionHandler = currentStep === 'learn' ? (isCorrect) => setLessonProgress(prev => ({ ...prev, [step]: isCorrect })) : handleStepCompletion;

    switch (currentStep) {
      case 'learn':
        return <LearnAnimal animalName={currentAnimal} onComplete={stepCompletionHandler} />;
      case 'identify':
        return <IdentifyAnimalGame animalName={currentAnimal} onComplete={stepCompletionHandler} />;
      case 'match_feature':
        return <MatchFeatureGame animalName={currentAnimal} onComplete={stepCompletionHandler} />;
      case 'sound_game':
        return <AnimalSoundGame animalName={currentAnimal} onComplete={stepCompletionHandler} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Animal Selector Modal */}
      <AnimalSelectorModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSelect={resetLesson}
      />

      {/* Header (Safe Area Compliant) */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{currentAnimal} Lesson</Text>

        <TouchableOpacity style={styles.animalSelectButton} onPress={() => setIsModalVisible(true)}>
          <Text style={styles.animalSelectText}>Change</Text>
        </TouchableOpacity>
      </View>

      {/* Step Progress & Status */}
      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>
          Step {step + 1} of {steps.length}: {currentStep.toUpperCase().replace('_', ' ')}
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
                  <Text style={styles.assessmentText}>Lesson Step Complete!</Text>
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
  animalSelectButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  animalSelectText: {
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
    minHeight: Dimensions.get('window').height - 250,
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
  mainAnimalName: {
    fontSize: fontSizes.large,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  animalContainer: {
    width: ANIMAL_ICON_SIZE,
    height: ANIMAL_ICON_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    padding: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: spacing.md,
  },
  speakButton: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: 15,
    alignItems: 'center',
    shadowOpacity: 0.2,
    elevation: 3,
  },
  speakButtonText: {
    color: colors.card,
    fontSize: fontSizes.body - 2,
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  instructionText: {
    fontSize: fontSizes.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  instructionTextSmall: {
    fontSize: fontSizes.body - 4,
    color: colors.text,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  interactiveCard: {
    alignItems: 'center',
  },
  animalQuizGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: spacing.md,
  },
  animalQuizBox: {
    width: width * 0.4,
    height: width * 0.4,
    borderRadius: 20,
    borderWidth: 4,
    margin: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.sm,
  },
  quizBoxCorrectOutline: {
      borderColor: colors.success,
      borderWidth: 6,
  },
  quizBoxIncorrectOutline: {
      borderColor: colors.danger,
      opacity: 0.6,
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
  featureMatchGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-around',
      width: '100%',
  },
  matchFeatureCard: {
      width: width * 0.28,
      backgroundColor: colors.background,
      padding: spacing.md,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: colors.secondary,
      marginVertical: spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 120,
  },
  cardCorrect: {
      borderColor: colors.success,
      backgroundColor: colors.success + '22',
      borderWidth: 4,
  },
  cardIncorrect: {
      borderColor: colors.danger,
      opacity: 0.6,
  },
  quizWordText: {
      marginTop: spacing.sm,
      fontSize: fontSizes.body - 4,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
  },
  playButton: {
    backgroundColor: colors.info,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 15,
    marginBottom: spacing.lg,
    alignItems: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  playButtonText: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
    marginTop: spacing.xs,
  },
  soundQuizGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
  },
  soundQuizBox: {
    width: width * 0.28,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: 15,
    borderWidth: 4,
    borderColor: colors.secondary,
    marginVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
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
  animalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  animalButton: {
    width: width / 4.5,
    height: width / 4.5,
    margin: spacing.sm / 2,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  animalText: {
    fontSize: fontSizes.body - 6,
    fontWeight: 'bold',
    marginTop: spacing.xs,
    color: colors.text,
    textAlign: 'center',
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
