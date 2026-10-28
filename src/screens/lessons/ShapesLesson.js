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
const SHAPE_SIZE = width * 0.4;

// ------------------------------------------------------------------------------------------------
// MOCK THEME & DATA
// ------------------------------------------------------------------------------------------------
const colors = {
  primary: '#8A2BE2', // Blue Violet
  secondary: '#FFD700', // Gold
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

// Core Shape Data
const SHAPE_DATA = [
    {
        name: 'Circle',
        sides: 0,
        corners: 0,
        color: '#FF4500', // OrangeRed
        items: ['Ball', 'Sun', 'Cookie'],
        icon: 'circle-outline',
    },
    {
        name: 'Square',
        sides: 4,
        corners: 4,
        color: '#4682B4', // SteelBlue
        items: ['Block', 'Window', 'Waffle'],
        icon: 'square-outline',
    },
    {
        name: 'Triangle',
        sides: 3,
        corners: 3,
        color: '#3CB371', // MediumSeaGreen
        items: ['Pizza Slice', 'Yield Sign', 'Pyramid'],
        icon: 'triangle-outline',
    },
    {
        name: 'Rectangle',
        sides: 4,
        corners: 4,
        color: '#8A2BE2', // BlueViolet
        items: ['Door', 'Book', 'TV Screen'],
        icon: 'rectangle-outline',
    },
    {
        name: 'Star',
        sides: 10,
        corners: 5,
        color: '#FFD700', // Gold
        items: ['Starfish', 'Badge', 'Night Sky'],
        icon: 'star-outline',
    },
];

const getShapeData = (name) => SHAPE_DATA.find(d => d.name === name) || SHAPE_DATA[0];
const ALL_SHAPE_NAMES = SHAPE_DATA.map(d => d.name);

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

// Generates unique random shape names for quiz distractors
const generateDistractors = (correctShapeName, count = 2) => {
    const pool = ALL_SHAPE_NAMES.filter(l => l !== correctShapeName);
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
// SHAPE RENDERER COMPONENT
// ------------------------------------------------------------------------------------------------

const ShapeRenderer = ({ shapeName, size = SHAPE_SIZE, color }) => {
    const S = { width: size, height: size };

    switch (shapeName) {
        case 'Square':
            return <View style={[S, { backgroundColor: color, borderRadius: 15 }]} />;
        case 'Rectangle':
            return <View style={[{ width: size * 1.5, height: size * 0.75, backgroundColor: color, borderRadius: 10 }]} />;
        case 'Circle':
            return <View style={[S, { backgroundColor: color, borderRadius: size / 2 }]} />;
        case 'Triangle':
            const triangleSize = size * 0.8;
            return (
                <View
                    style={{
                        width: 0,
                        height: 0,
                        backgroundColor: 'transparent',
                        borderStyle: 'solid',
                        borderLeftWidth: triangleSize / 2,
                        borderRightWidth: triangleSize / 2,
                        borderBottomWidth: triangleSize,
                        borderBottomColor: color,
                        borderTopColor: 'transparent',
                        borderLeftColor: 'transparent',
                        borderRightColor: 'transparent',
                    }}
                />
            );
        case 'Star':
             // Using MaterialCommunityIcons for complex shapes like Star
            return <MaterialCommunityIcons name="star-circle" size={size} color={color} />;
        default:
            return <View style={[S, { backgroundColor: colors.danger, borderRadius: 10 }]} />;
    }
};

// ------------------------------------------------------------------------------------------------
// Helper Components (Shape Selector Modal)
// ------------------------------------------------------------------------------------------------

const ShapeSelectorModal = ({ isVisible, onClose, onSelect }) => {
  return (
    <Modal visible={isVisible} animationType="slide" transparent>
      <View style={modalStyles.centeredView}>
        <View style={modalStyles.modalView}>
          <Text style={modalStyles.modalTitle}>Choose a Shape</Text>
          <ScrollView contentContainerStyle={modalStyles.shapeGrid}>
            {SHAPE_DATA.map((shape) => (
              <TouchableOpacity
                key={shape.name}
                style={[modalStyles.shapeButton, { borderColor: shape.color }]}
                onPress={() => {
                  onSelect(shape.name);
                  onClose();
                }}>
                <MaterialCommunityIcons name={shape.icon} size={40} color={shape.color} />
                <Text style={modalStyles.shapeText}>{shape.name.toUpperCase()}</Text>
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

// Step 1: Learn Shape
const LearnShape = ({ shapeName }) => {
  const data = getShapeData(shapeName);
  const textToSpeak = `This is a ${data.name}.`;

  return (
    <View style={lessonStyles.learnCard}>
      <Text style={lessonStyles.mainShapeName}>{data.name.toUpperCase()}</Text>

      <View style={lessonStyles.shapeContainer}>
        <ShapeRenderer shapeName={data.name} color={data.color} />
      </View>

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

// Step 2: Identify Shape (Quiz - Visual Recognition)
const IdentifyShapeGame = ({ shapeName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getShapeData(shapeName);

    const distractorNames = generateDistractors(shapeName, 3);
    const options = [correctData, ...distractorNames.map(name => getShapeData(name))].sort(() => Math.random() - 0.5);

    const handleSelection = (selectedName) => {
        const isCorrect = selectedName === correctData.name;
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which shape is the <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{shapeName}</Text>?
            </Text>
            <View style={lessonStyles.shapeQuizGrid}>
                {options.map((option, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.shapeQuizBox,
                            status !== 'pending' && option.name === shapeName && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && option.name !== shapeName && lessonStyles.quizBoxIncorrectOutline,
                            { borderColor: option.color }
                        ]}
                        onPress={() => handleSelection(option.name)}
                        disabled={status !== 'pending'}
                    >
                        <ShapeRenderer shapeName={option.name} color={option.color} size={width * 0.2} />
                        <Text style={[lessonStyles.objectWordText, {color: option.color}]}>{option.name}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>You found the correct shape!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Look carefully at the sides and corners!</Text>}
        </View>
    );
};


// Step 3: Match Object (Contextual Association)
const MatchObjectGame = ({ shapeName, onComplete }) => {
    const [status, setStatus] = useState('pending');
    const correctData = getShapeData(shapeName);
    const correctItem = correctData.items[Math.floor(Math.random() * correctData.items.length)];

    const distractorData = generateDistractors(shapeName, 2).map(name => getShapeData(name));
    const distractorItems = distractorData.map(d => d.items[Math.floor(Math.random() * d.items.length)]);

    const options = [
        { item: correctItem, isCorrect: true, icon: correctData.icon },
        ...distractorItems.map((item, i) => ({ item, isCorrect: false, icon: distractorData[i].icon }))
    ].sort(() => Math.random() - 0.5);

    const handleSelection = (isCorrect) => {
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
    };

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                Which object is shaped like a <Text style={{ color: correctData.color, fontWeight: 'bold' }}>{shapeName}</Text>?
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
                        <MaterialCommunityIcons name={option.icon} size={40} color={colors.text} />
                        <Text style={lessonStyles.objectWordText}>{option.item.toUpperCase()}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>Great association!</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Try to visualize the shape of the object!</Text>}
        </View>
    );
};

// Step 4: Count Properties (Sides and Corners)
const CountPropertiesGame = ({ shapeName, onComplete }) => {
    const data = getShapeData(shapeName);
    const [selectedProperty, setSelectedProperty] = useState('sides');
    const [options, setOptions] = useState([]);
    const [status, setStatus] = useState('pending');

    useEffect(() => {
        const correctValue = data[selectedProperty];
        const distractorValues = [correctValue + 1, Math.max(0, correctValue - 1), 4].filter(
            (v, i, self) => v !== correctValue && self.indexOf(v) === i
        ).slice(0, 2);

        const newOptions = [correctValue, ...distractorValues].slice(0, 3).sort(() => Math.random() - 0.5);
        setOptions(newOptions);
        setStatus('pending');
    }, [shapeName, selectedProperty]);

    const handleSelection = (value) => {
        const isCorrect = value === data[selectedProperty];
        setStatus(isCorrect ? 'correct' : 'incorrect');
        announceResult(isCorrect);
        onComplete(isCorrect);
        if (isCorrect && selectedProperty === 'sides') {
            // After successful sides, automatically switch to corners
            setTimeout(() => {
                setSelectedProperty('corners');
                onComplete(false); // Do not complete the entire step yet, just reset quiz status
            }, 1500);
        } else if (isCorrect && selectedProperty === 'corners') {
             // If both properties are done, finish the step
             // The main component handles the step completion
        }
    };

    const isCornersGame = selectedProperty === 'corners';

    return (
        <View style={lessonStyles.interactiveCard}>
            <Text style={lessonStyles.instructionText}>
                How many <Text style={{ color: isCornersGame ? colors.accent : colors.info, fontWeight: 'bold' }}>
                    {selectedProperty.toUpperCase()}
                </Text> does a {data.name} have?
            </Text>

            <ShapeRenderer shapeName={data.name} color={data.color} size={SHAPE_SIZE * 0.6} />

            <View style={lessonStyles.propertyButtonsRow}>
                {options.map((value, index) => (
                    <TouchableOpacity
                        key={index}
                        style={[
                            lessonStyles.propertyButton,
                            { backgroundColor: isCornersGame ? colors.accent : colors.info },
                            status !== 'pending' && value === data[selectedProperty] && lessonStyles.quizBoxCorrectOutline,
                            status === 'incorrect' && value !== data[selectedProperty] && lessonStyles.quizBoxIncorrectOutline,
                        ]}
                        onPress={() => handleSelection(value)}
                        disabled={status !== 'pending'}
                    >
                        <Text style={lessonStyles.propertyButtonText}>{value}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {status === 'correct' && <Text style={lessonStyles.feedbackTextSuccess}>{isCornersGame ? "All done! Excellent!" : "Correct! Now let's try corners."}</Text>}
            {status === 'incorrect' && <Text style={lessonStyles.feedbackTextFailure}>Count the lines or points carefully!</Text>}
        </View>
    );
};


// ------------------------------------------------------------------------------------------------
// Main Screen Component
// ------------------------------------------------------------------------------------------------

export default function ShapesLessonScreen({ navigation = { goBack: () => console.log('Go Back') } }) {
  const insets = useSafeAreaInsets();
  const [currentShape, setCurrentShape] = useState('Circle');
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Note: Count properties is split into two internal quizzes (sides then corners) but is one step
  const steps = ['learn', 'identify', 'match_objects', 'count_properties'];
  const [step, setStep] = useState(0);

  // State to track assessment results for each step: {0: true, 1: true, 2: false, 3: {sides: true, corners: false}}
  const [lessonProgress, setLessonProgress] = useState({});
  // Bumped to force the current step's assessment component to remount -
  // the only reliable way to reset its internal state when the user taps
  // "try again".
  const [retryKey, setRetryKey] = useState(0);

  const currentStep = steps[step];

  const handleStepCompletion = useCallback((isCorrect) => {
    let shouldAdvance = isCorrect;

    // Special logic for the Count Properties step (index 3)
    if (step === 3) {
        // If it's the first attempt, we assume it's "sides"
        const currentProp = lessonProgress[step]?.sides === true ? 'corners' : 'sides';

        setLessonProgress(prev => ({
            ...prev,
            [step]: { ...(prev[step] || {}), [currentProp]: isCorrect }
        }));

        const sidesComplete = lessonProgress[step]?.sides === true || (currentProp === 'sides' && isCorrect);
        const cornersComplete = lessonProgress[step]?.corners === true || (currentProp === 'corners' && isCorrect);

        // Advance only when BOTH sides and corners are correct.
        shouldAdvance = sidesComplete && cornersComplete;

    } else {
        setLessonProgress(prev => ({ ...prev, [step]: isCorrect }));
    }


    if (shouldAdvance && isCorrect) {
        // Automatically move to the next step after a short delay on success
        setTimeout(() => {
            if (step < steps.length - 1) {
                setStep(step + 1);
            }
        }, 1500);
    }
  }, [step, steps.length, lessonProgress]);

  const retryCurrentStep = useCallback(() => {
    setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    setRetryKey(k => k + 1);
  }, [step]);

  const resetLesson = (newShape) => {
      setCurrentShape(newShape);
      setStep(0);
      setLessonProgress({});
      setIsModalVisible(false);
  }

  // Effect to reset completion status when the step changes or shape changes
  useEffect(() => {
    if (lessonProgress[step] !== undefined) {
        setLessonProgress(prev => ({ ...prev, [step]: undefined }));
    }
  }, [step, currentShape]);

  // Persist progress once every step for this shape has been passed. The
  // final step tracks sides/corners separately, so both must be correct.
  useEffect(() => {
    const finalStepProgress = lessonProgress[steps.length - 1];
    const finalStepComplete = finalStepProgress?.sides === true && finalStepProgress?.corners === true;
    if (finalStepComplete) {
      progressService.recordSubjectItemComplete('shapes', currentShape);
    }
  }, [lessonProgress, currentShape]);

  // Determine if the current step is completed (handles the special case for step 3)
  const isStepCompleted = (currentStep === 'count_properties')
    ? (lessonProgress[step]?.sides === true && lessonProgress[step]?.corners === true)
    : lessonProgress[step] === true;

  const renderCurrentLesson = () => {
    switch (currentStep) {
      case 'learn':
        return <LearnShape shapeName={currentShape} />;
      case 'identify':
        return <IdentifyShapeGame shapeName={currentShape} onComplete={handleStepCompletion} />;
      case 'match_objects':
        return <MatchObjectGame shapeName={currentShape} onComplete={handleStepCompletion} />;
      case 'count_properties':
        return <CountPropertiesGame shapeName={currentShape} onComplete={handleStepCompletion} />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      {/* Shape Selector Modal */}
      <ShapeSelectorModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSelect={resetLesson}
      />

      {/* Header (Safe Area Compliant) */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={colors.card} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{currentShape} Lesson</Text>

        <TouchableOpacity style={styles.shapeSelectButton} onPress={() => setIsModalVisible(true)}>
          <Text style={styles.shapeSelectText}>Change</Text>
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
        {isStepCompleted && (
            <View style={[styles.assessmentBadge, styles.badgeSuccess]}>
                <Ionicons name="checkmark-circle" size={24} color={colors.card} />
                <Text style={styles.assessmentText}>Lesson Step Complete!</Text>
            </View>
        )}

        {!isStepCompleted && currentStep === 'count_properties' &&
          (lessonProgress[step]?.sides === false || lessonProgress[step]?.corners === false) && (
            <TouchableOpacity
              style={[styles.assessmentBadge, styles.badgeFailure]}
              onPress={retryCurrentStep}
              activeOpacity={0.7}
            >
                <Ionicons name="close-circle" size={24} color={colors.card} />
                <Text style={styles.assessmentText}>Try Again! (tap to retry)</Text>
            </TouchableOpacity>
        )}

        {!isStepCompleted && currentStep === 'count_properties' &&
          lessonProgress[step]?.sides === true && lessonProgress[step]?.corners === undefined && (
            <View style={[styles.assessmentBadge, styles.badgeSuccess]}>
                <Ionicons name="checkmark-circle" size={24} color={colors.card} />
                <Text style={styles.assessmentText}>Sides done - now count the corners!</Text>
            </View>
        )}

        {!isStepCompleted && currentStep !== 'count_properties' && lessonProgress[step] === false && (
            <TouchableOpacity
              style={[styles.assessmentBadge, styles.badgeFailure]}
              onPress={retryCurrentStep}
              activeOpacity={0.7}
            >
                <Ionicons name="close-circle" size={24} color={colors.card} />
                <Text style={styles.assessmentText}>Try Again! (tap to retry)</Text>
            </TouchableOpacity>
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
  shapeSelectButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  shapeSelectText: {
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
  assessmentTextFailure: {
    color: colors.card,
    fontWeight: 'bold',
    fontSize: fontSizes.body,
  }
});

const lessonStyles = StyleSheet.create({
  learnCard: {
    alignItems: 'center',
  },
  mainShapeName: {
    fontSize: fontSizes.large,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  shapeContainer: {
    width: SHAPE_SIZE,
    height: SHAPE_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    padding: spacing.md,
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
  shapeQuizGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: spacing.md,
  },
  shapeQuizBox: {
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
  propertyButtonsRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      width: '90%',
      marginTop: spacing.lg,
  },
  propertyButton: {
      backgroundColor: colors.info,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: 15,
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 2,
  },
  propertyButtonText: {
      color: colors.card,
      fontWeight: 'bold',
      fontSize: fontSizes.heading,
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
  shapeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  shapeButton: {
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
  shapeText: {
    fontSize: fontSizes.body - 6,
    fontWeight: 'bold',
    marginTop: spacing.xs,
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
