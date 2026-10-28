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
import { Ionicons, FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import audioService from '../../services/audio/audioService';
import progressService from '../../services/progress/progressService';

const { width } = Dimensions.get('window');

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#8A2BE2', // Blue Violet for sophistication
  secondary: '#FFD700', // Gold for highlights
  background: '#FAFAD2', // Light goldenrod yellow
  card: '#FFFFFF',
  info: '#4169E1', // Royal Blue
  danger: '#DC143C', // Crimson
  text: '#333333',
  success: '#3CB371',
  accent: '#FF69B4', // Hot Pink
};
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
const fontSizes = { body: 18, heading: 24, large: 64 };

// Core Color Data
const COLOR_DATA = [
    { name: 'Red', hex: '#F00', icon: 'heart', items: ['Apple', 'Strawberry', 'Fire Truck'] },
    { name: 'Blue', hex: '#00F', icon: 'water', items: ['Sky', 'Ocean', 'Jeans'] },
    { name: 'Yellow', hex: '#FF0', icon: 'sun', items: ['Banana', 'Lemon', 'School Bus'] },
    { name: 'Green', hex: '#0F0', icon: 'leaf', items: ['Grass', 'Tree', 'Frog'] },
    { name: 'Orange', hex: '#FFA500', icon: 'car', items: ['Orange', 'Carrot', 'Pumpkin'] },
    { name: 'Purple', hex: '#800080', icon: 'gem', items: ['Grape', 'Eggplant', 'Amethyst'] },
    { name: 'Pink', hex: '#FFC0CB', icon: 'cake', items: ['Cotton Candy', 'Pig', 'Bubble Gum'] },
    { name: 'Brown', hex: '#A52A2A', icon: 'coffee', items: ['Dirt', 'Chocolate', 'Wood'] },
];

const getColourData = (name) => COLOR_DATA.find(d => d.name === name) || COLOR_DATA[0];
const ALL_COLOUR_NAMES = COLOR_DATA.map(d => d.name);

// ------------------------------------------------------------------------------------------------
// UTILITY FUNCTIONS (Speech Simulation and Logic)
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

// Simple utility to get a lighter/darker shade for the 'Find Shade' game
export const getShades = (hex) => {
    // Simplified shading logic for presentation purposes
    // In a real app, this would use a color manipulation library
    //
    // Bug fixed: shorthand 3-digit hex (e.g. '#F00') was never expanded to
    // RGB numbers before arithmetic, so base[0]/[1]/[2] were string
    // characters, not numbers. "F" + 50 produced the string "F50", and
    // toString(16) on a string ignores its radix argument and returns the
    // string unchanged - the resulting "color" (e.g. '#F50F50F50') is
    // invalid and React Native silently renders nothing for it. That made
    // every Red/Blue/Yellow/Green shade tile invisible while only the
    // unmodified "Base" tile (which reuses the original valid hex) showed.
    const expanded = hex.length === 4
        ? hex.substring(1).split('').map((c) => c + c).join('')
        : hex.substring(1);
    const base = expanded.match(/.{2}/g).map(h => parseInt(h, 16));
    const lighter = `#${Math.min(255, (base[0] + 50))
        .toString(16).padStart(2, '0')}${Math.min(255, (base[1] + 50))
        .toString(16).padStart(2, '0')}${Math.min(255, (base[2] + 50))
        .toString(16).padStart(2, '0')}`;
    const darker = `#${Math.max(0, (base[0] - 50))
        .toString(16).padStart(2, '0')}${Math.max(0, (base[1] - 50))
        .toString(16).padStart(2, '0')}${Math.max(0, (base[2] - 50))
        .toString(16).padStart(2, '0')}`;

    return [
        { hex: darker, label: 'Darker' },
        { hex: hex, label: 'Base' },
        { hex: lighter, label: 'Lighter' },
    ].sort(() => Math.random() - 0.5);
};

// Generates unique random color names for quiz distractors
const generateDistractors = (correctColorName, count = 2) => {
    const pool = ALL_COLOUR_NAMES.filter(l => l !== correctColorName);
    const distractors = [];
    while (distractors.length < count) {
        const randomIndex = Math.floor(Math.random() * pool.length);
        const randomName = pool[randomIndex];
        if (!distractors.includes(randomName)) {
            distractors.push(randomName);
        }
    }
    return distractors;
};

// ------------------------------------------------------------------------------------------------
// Helper Components (Color Selector Modal)
// ------------------------------------------------------------------------------------------------

const ColorSelectorModal = ({ isVisible, onClose, onSelect }) => {
  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <Text style={modalStyles.modalTitle}>Choose a Color</Text>
          <ScrollView contentContainerStyle={modalStyles.colorGrid}>
            {COLOR_DATA.map((color) => (
              <TouchableOpacity
                key={color.name}
                style={[modalStyles.colorButton, { backgroundColor: color.hex }]}
                onPress={() => {
                  onSelect(color.name);
                  onClose();
                }}>
                <Text style={modalStyles.colorText}>{color.name.toUpperCase()}</Text>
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

// Step 1: Learn Color
const LearnColor = ({ colorName }) => {
  const data = getColourData(colorName);
  const textToSpeak = `The color is ${data.name}.`;

  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainColorName}>{data.name.toUpperCase()}</Text>

      <View style={[lessonStyles.colorBlock, { backgroundColor: data.hex }]} />

      <TouchableOpacity
        style={lessonStyles.speakButton}
        onPress={() => speak(textToSpeak)}
        activeOpacity={0.7}>
        <Ionicons name="volume-high-outline" size={32} color={colors.card} />
        <Text style={lessonStyles.speakButtonText}>Hear the Name</Text>
      </TouchableOpacity>
    </View>
  );
};

// Step 2: Identify Color (Quiz - Hex Recognition)
const IdentifyColorGame = ({ colorName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getColourData(colorName);

    const distractorNames = generateDistractors(colorName, 3);
    const options = [correctData, ...distractorNames.map(name => getColourData(name))].sort(() => Math.random() - 0.5);

    const handleSelection = (selectedHex) => {
        const isCorrect = selectedHex === correctData.hex;
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which color block is <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{colorName}</Text>?
            </Text>
            <View style={lessonStyles.colorQuizRow}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.colorQuizBox,
                            { backgroundColor: option.hex, borderColor: status === 'pending' ? colors.text + '55' : 'transparent' },
                            status !== 'pending' && option.name === colorName && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && option.name !== colorName && lessonStyles.quizBoxIncorrectOutline,
                        ]}
                        onPress={() => handleSelection(option.hex)}
                        disabled={status !== 'pending'}
                    />
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>You found it!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Look carefully at the blocks!</Text>}
        </View>
    );
};


// Step 3: Match Object (Contextual Association)
const MatchObjectGame = ({ colorName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getColourData(colorName);
    const correctItem = correctData.items[Math.floor(Math.random() * correctData.items.length)];

    const distractorData = generateDistractors(colorName, 2).map(name => getColourData(name));
    const distractorItems = distractorData.map(d => d.items[Math.floor(Math.random() * d.items.length)]);

    const options = [{ item: correctItem, isCorrect: true, icon: correctData.icon }, ...distractorItems.map((item, i) => ({ item, isCorrect: false, icon: distractorData[i].icon }))].sort(() => Math.random() - 0.5);

    const handleSelection = (isCorrect) => {
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which object is usually <Text style={{ color: correctData.hex, fontWeight: 'bold' }}>{colorName}</Text>?
            </Text>

            <View style={lessonStyles.objectMatchGrid}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.matchObjectCard,
                            status !== 'pending' && option.isCorrect && lessonStyles.cardCorrect,
                            status === 'incorrect' && !option.isCorrect && lessonStyles.cardIncorrect,
                        ]}
                        onPress={() => handleSelection(option.isCorrect)}
                        disabled={status !== 'pending'}
                    >
                        <FontAwesome name={option.icon} size={40} color={colors.text} />
                        <Text style={lessonStyles.objectWordText}>{option.item.toUpperCase()}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Great association!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Think about common objects!</Text>}
        </View>
    );
};

// Step 4: Find Shade (Shade Recognition)
const FindShadeGame = ({ colorName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getColourData(colorName);
    const shades = getShades(correctData.hex);
    const correctShade = shades.find(s => s.label === 'Darker'); // Focus on finding the darker shade

    const handleSelection = (selectedHex) => {
        const isCorrect = selectedHex === correctShade.hex;
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which block is the <Text style={{ color: colors.secondary, fontWeight: 'bold' }}>Darker Shade</Text> of {colorName}?
            </Text>

            <View style={lessonStyles.colorQuizRow}>
                {shades.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.colorQuizBox,
                            { backgroundColor: option.hex, borderColor: status === 'pending' ? colors.text + '55' : 'transparent' },
                            status !== 'pending' && option.hex === correctShade.hex && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && option.hex !== correctShade.hex && lessonStyles.quizBoxIncorrectOutline,
                        ]}
                        onPress={() => handleSelection(option.hex)}
                        disabled={status !== 'pending'}
                    />
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Excellent perception!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Notice the subtle difference!</Text>}
        </View>
    );
};


// ------------------------------------------------------------------------------------------------
// Main Screen Component
// ------------------------------------------------------------------------------------------------

export default function ColorsLessonScreen({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  const [currentColor, setCurrentColor] = useState('Red');
  const [isModalVisible, setIsModalVisible] = useState(false);

  const steps = ['learn', 'identify', 'match_objects', 'find_shades'];
  const [step, setStep] = useState(0);

  // State to track assessment results for each step: {0: true, 1: false, ...}
  const [lessonProgress, setLessonProgress] = useState({});
  // Bumped to force the current step's assessment component to remount -
  // the only reliable way to reset its internal state when the user taps
  // "try again".
  const [retryKey, setRetryKey] = useState(0);

  const currentStep = steps[step];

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

  const resetLesson = (newColor) => {
      setCurrentColor(newColor);
      setStep(0);
      setLessonProgress({});
      setIsModalVisible(false);
  }

  // Effect to reset completion status when the step changes or color changes
  useEffect(() => {
    if (lessonProgress[step] !== undefined) {
        setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    }
  }, [step, currentColor]);

  // Persist progress once every step for this color has been passed.
  useEffect(() => {
    if (lessonProgress[steps.length - 1] === true) {
      progressService.recordSubjectItemComplete('colors', currentColor);
    }
  }, [lessonProgress, currentColor]);


  const renderCurrentLesson = () => {
    switch (currentStep) {
      case 'learn':
        return <LearnColor colorName={currentColor} />;
      case 'identify':
        return <IdentifyColorGame colorName={currentColor} onComplete={handleStepCompletion} />;
      case 'match_objects':
        return <MatchObjectGame colorName={currentColor} onComplete={handleStepCompletion} />;
      case 'find_shades':
        return <FindShadeGame colorName={currentColor} onComplete={handleStepCompletion} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Color Selector Modal */}
      <ColorSelectorModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSelect={resetLesson}
      />

      {/* Header (Safe Area Compliant) */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{currentColor} Lesson</Text>

        <TouchableOpacity style={styles.colorSelectButton} onPress={() => setIsModalVisible(true)}>
          <Text style={styles.colorSelectText}>Change</Text>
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
  colorSelectButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  colorSelectText: {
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
  }
});

const lessonStyles = StyleSheet.create({
  learnCard: {
    alignItems: 'center',
  },
  mainColorName: {
    fontSize: fontSizes.large * 1.5,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  colorBlock: {
    width: 200,
    height: 200,
    borderRadius: 25,
    borderWidth: 5,
    borderColor: colors.text + '22',
    marginBottom: spacing.xl,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  speakButton: {
    flexDirection: 'row',
    backgroundColor: colors.info,
    padding: spacing.md,
    borderRadius: 15,
    alignItems: 'center',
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
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  interactiveCard: {
    alignItems: 'center',
  },
  colorQuizRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '90%',
    marginBottom: spacing.md,
  },
  colorQuizBox: {
    width: width * 0.2,
    height: width * 0.2,
    borderRadius: 15,
    borderWidth: 4,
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
  objectMatchGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-around',
      width: '100%',
  },
  matchObjectCard: {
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
  objectWordText: {
      marginTop: spacing.sm,
      fontSize: fontSizes.body - 4,
      fontWeight: '600',
      color: colors.text,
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
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  colorButton: {
    width: width / 5,
    height: width / 5,
    margin: spacing.sm / 2,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.text + '33',
  },
  colorText: {
    fontSize: fontSizes.body - 4,
    fontWeight: 'bold',
    // Logic to make text readable on dark colors
    color: 'white',
    textShadowColor: 'black',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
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
